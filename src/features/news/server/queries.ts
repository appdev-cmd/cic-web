import 'server-only';
import { cache } from 'react';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeHtmlContent, normalizeMediaUrl } from '@/shared/lib/content';
import type { NewsLocale } from './placement';

type Row = Record<string, unknown>;

const parseRelated = (value: unknown) =>
  String(value ?? '')
    .split(/[,|]/)
    .map((item) => item.trim())
    .filter((item) => /^\d+$/.test(item));

const media = (value: unknown) => {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  if (/^https?:\/\/(?:www\.)?cic\.com\.vn\/images\//i.test(raw))
    return raw.replace(/^https?:\/\/(?:www\.)?cic\.com\.vn/i, '');
  if (/^\/?images\//i.test(raw)) return `/${raw.replace(/^\/+/, '')}`;
  return normalizeMediaUrl(raw);
};

const map = (row: Row) => ({
  id: String(row.id),
  title: String(row.title ?? ''),
  slug: String(row.alias ?? row.id),
  summary: row.summary == null ? null : String(row.summary),
  content: row.content == null ? '' : normalizeHtmlContent(String(row.content)),
  image: media(row.image),
  video: row.video == null ? null : String(row.video),
  fileUpload: media(row.file_upload),
  date: String(row.start_time ?? row.created_time ?? ''),
  updatedTime: row.updated_time ? String(row.updated_time) : null,
  authorName: String(row.author_last ?? row.author ?? 'CIC Technology'),
  views: Number(row.hits ?? 0),
  categoryId: row.category_id == null ? null : String(row.category_id),
  category: String(row.category_alias ?? ''),
  categoryName: String(row.category_name ?? ''),
  tags: String(row.tags ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean),
  productsRelated: parseRelated(row.products_related),
  newsRelated: parseRelated(row.news_related),
  seoTitle: row.seo_title == null ? null : String(row.seo_title),
  seoDescription: row.seo_description == null ? null : String(row.seo_description),
  seoKeyword: row.seo_keyword == null ? null : String(row.seo_keyword),
  isHot: row.is_hot === true,
  showInHomepage: row.show_in_homepage === true,
  ordering: Number(row.ordering ?? 50),
});

const getListProjection = (locale: NewsLocale) =>
  locale === 'en'
    ? `n.id,n.title_en AS title,COALESCE(NULLIF(btrim(n.alias_en),''),n.alias) AS alias,left(NULLIF(btrim(n.summary_en),''), 360) AS summary,n.image,n.video,n.file_upload,n.start_time,n.created_time,n.updated_time,n.author,n.hits,n.category_id,n.tags,n.products_related,n.news_related,COALESCE(NULLIF(btrim(n.seo_title_en),''),n.title_en) AS seo_title,NULLIF(btrim(n.seo_description_en),'') AS seo_description,NULLIF(btrim(n.seo_keyword_en),'') AS seo_keyword,n.is_hot,n.show_in_homepage,n.ordering,COALESCE(NULLIF(btrim(c.name_en),''),c.name) AS category_name,COALESCE(NULLIF(btrim(c.alias_en),''),c.alias) AS category_alias`
    : `n.id,n.title,n.alias,left(n.summary, 360) AS summary,n.image,n.video,n.file_upload,n.start_time,n.created_time,n.updated_time,n.author,n.hits,n.category_id,n.tags,n.products_related,n.news_related,n.seo_title,n.seo_description,n.seo_keyword,n.is_hot,n.show_in_homepage,n.ordering,c.name AS category_name,c.alias AS category_alias`;

const getDetailProjection = (locale: NewsLocale) =>
  locale === 'en'
    ? `n.id,n.title_en AS title,COALESCE(NULLIF(btrim(n.alias_en),''),n.alias) AS alias,NULLIF(btrim(n.summary_en),'') AS summary,COALESCE(NULLIF(btrim(n.content_en),''),'') AS content,n.image,n.video,n.file_upload,n.start_time,n.created_time,n.updated_time,n.author,n.author_last,n.hits,n.category_id,n.tags,n.products_related,n.news_related,COALESCE(NULLIF(btrim(n.seo_title_en),''),n.title_en) AS seo_title,NULLIF(btrim(n.seo_description_en),'') AS seo_description,NULLIF(btrim(n.seo_keyword_en),'') AS seo_keyword,n.is_hot,n.show_in_homepage,n.ordering,COALESCE(NULLIF(btrim(c.name_en),''),c.name) AS category_name,COALESCE(NULLIF(btrim(c.alias_en),''),c.alias) AS category_alias`
    : `n.id,n.title,n.alias,n.summary,n.content,n.image,n.video,n.file_upload,n.start_time,n.created_time,n.updated_time,n.author,n.author_last,n.hits,n.category_id,n.tags,n.products_related,n.news_related,n.seo_title,n.seo_description,n.seo_keyword,n.is_hot,n.show_in_homepage,n.ordering,c.name AS category_name,c.alias AS category_alias`;

const getLocaleTitleFilter = (isEn: boolean) =>
  isEn ? ` AND NULLIF(btrim(n.title_en), '') IS NOT NULL` : ` AND NULLIF(btrim(n.title), '') IS NOT NULL`;

const NEWS_UNIFIED_ORDER_BY = `CASE WHEN n.is_hot = true THEN 0 ELSE 1 END ASC, CASE WHEN n.is_hot = true AND coalesce(n.ordering, 0) > 0 THEN n.ordering WHEN coalesce(n.ordering, 0) >= 100 THEN n.ordering ELSE 999999 END ASC, coalesce(n.start_time, n.created_time) DESC, n.id DESC`;
const NEWS_PUBLIC_LIVE_CONDITION = `(n.start_time IS NULL OR n.start_time <= NOW())`;

export async function listPublishedNews(
  options: {
    locale?: NewsLocale;
    categoryAlias?: string;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {}
) {
  const locale = options.locale ?? 'vi',
    isEn = locale === 'en',
    page = Math.max(1, options.page ?? 1),
    pageSize = Math.min(30, Math.max(1, options.pageSize ?? 6)),
    offset = (page - 1) * pageSize,
    sql = getPostgresClient();
  const category = options.categoryAlias?.trim() || null,
    query = options.query?.trim() || null;
  const localeFilter = getLocaleTitleFilter(isEn);
  const catCondition = isEn
    ? `($1::text IS NULL OR lower(btrim(c.alias_en))=lower(btrim($1)) OR lower(btrim(c.alias))=lower(btrim($1)))`
    : `($1::text IS NULL OR lower(btrim(c.alias))=lower(btrim($1)))`;
  const searchCondition = isEn
    ? `($2::text IS NULL OR n.title_en ILIKE '%'||$2||'%' OR coalesce(n.summary_en,'') ILIKE '%'||$2||'%')`
    : `($2::text IS NULL OR n.title ILIKE '%'||$2||'%' OR coalesce(n.summary,'') ILIKE '%'||$2||'%')`;
  const where = `n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION} AND c.published=true${localeFilter} AND ${catCondition} AND ${searchCondition}`;
  const projection = getListProjection(locale);
  const [rows, count] = await Promise.all([
    sql.unsafe(
      `SELECT ${projection} FROM cic_news n JOIN cic_news_categories c ON c.id=n.category_id WHERE ${where} ORDER BY ${NEWS_UNIFIED_ORDER_BY} LIMIT $3 OFFSET $4`,
      [category, query, pageSize, offset]
    ),
    sql.unsafe(
      `SELECT count(*)::int total FROM cic_news n JOIN cic_news_categories c ON c.id=n.category_id WHERE ${where}`,
      [category, query]
    ),
  ]);
  return {
    items: rows.map((row) => map(row as Row)),
    total: Number(count[0]?.total ?? 0),
    page,
    pageSize,
  };
}

const PUBLIC_NEWS_CACHE_TAG = 'public-news';

export function invalidatePublicNewsCache(): void {
  try {
    revalidateTag(PUBLIC_NEWS_CACHE_TAG, 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

const getCachedAllPublishedNews = unstable_cache(
  async (locale: NewsLocale, limit: number) => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const localeFilter = getLocaleTitleFilter(isEn);
    const projection = getListProjection(locale);
    const rows = await sql.unsafe(
      `SELECT ${projection} FROM cic_news n LEFT JOIN cic_news_categories c ON c.id=n.category_id WHERE n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION}${localeFilter} ORDER BY ${NEWS_UNIFIED_ORDER_BY} LIMIT $1`,
      [limit]
    );
    return rows.map((row) => map(row as Row));
  },
  ['public-news-all-v1'],
  { revalidate: 60, tags: [PUBLIC_NEWS_CACHE_TAG] }
);

export async function listAllPublishedNews(locale: NewsLocale = 'vi', limit = 500) {
  return getCachedAllPublishedNews(locale, limit);
}

export async function listPublishedNewsPlacement(locale: NewsLocale, placement: 'hot' | 'home') {
  const column = placement === 'hot' ? 'is_hot' : 'show_in_homepage',
    sql = getPostgresClient(),
    isEn = locale === 'en',
    localeFilter = getLocaleTitleFilter(isEn),
    projection = getListProjection(locale);
  const rows = await sql.unsafe(
    `SELECT ${projection} FROM cic_news n JOIN cic_news_categories c ON c.id=n.category_id WHERE n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION} AND c.published=true${localeFilter} AND n.${column}=true ORDER BY CASE WHEN coalesce(n.ordering, 0) > 0 THEN n.ordering ELSE 999 END ASC, coalesce(n.start_time, n.created_time) DESC, n.id DESC LIMIT 6`
  );
  return rows.map((row) => map(row as Row));
}

export const getPublishedNewsBySlug = cache(async function (slug: string, locale: NewsLocale = 'vi') {
  const normalized = decodeURIComponent(slug).trim(),
    sql = getPostgresClient(),
    isEn = locale === 'en',
    localeFilter = getLocaleTitleFilter(isEn),
    projection = getDetailProjection(locale);
  const rows = await sql.unsafe(
    `SELECT ${projection} FROM cic_news n LEFT JOIN cic_news_categories c ON c.id=n.category_id WHERE n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION}${localeFilter} AND (c.id IS NULL OR c.published=true) AND (lower(btrim(n.alias_en))=lower(btrim($1)) OR lower(btrim(n.alias))=lower(btrim($1)) OR n.id::text=$1) ORDER BY coalesce(n.start_time, n.created_time) DESC, n.id DESC LIMIT 1`,
    [normalized]
  );
  return rows[0] ? map(rows[0] as Row) : null;
});

export async function listLatestPublishedNews(locale: NewsLocale, excludeId: string, limit = 6) {
  const sql = getPostgresClient(),
    isEn = locale === 'en',
    localeFilter = getLocaleTitleFilter(isEn),
    projection = getListProjection(locale);
  const rows = await sql.unsafe(
    `SELECT ${projection} FROM cic_news n JOIN cic_news_categories c ON c.id=n.category_id WHERE n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION} AND c.published=true${localeFilter} AND n.id<>$1 ORDER BY coalesce(n.start_time, n.created_time) DESC, n.id DESC LIMIT $2`,
    [Number(excludeId), limit]
  );
  return rows.map((row) => map(row as Row));
}

export async function listPublishedNewsByIds(locale: NewsLocale, ids: string[]) {
  const normalized = ids.map(Number).filter(Number.isSafeInteger);
  if (normalized.length === 0) return [];
  const sql = getPostgresClient(),
    isEn = locale === 'en',
    localeFilter = getLocaleTitleFilter(isEn),
    projection = getListProjection(locale);
  const rows = await sql.unsafe(
    `SELECT ${projection} FROM cic_news n JOIN cic_news_categories c ON c.id=n.category_id WHERE n.published=true AND ${NEWS_PUBLIC_LIVE_CONDITION} AND c.published=true${localeFilter} AND n.id=ANY($1::bigint[]) ORDER BY coalesce(n.start_time, n.created_time) DESC, n.id DESC`,
    [normalized]
  );
  return rows.map((row) => map(row as Row));
}
