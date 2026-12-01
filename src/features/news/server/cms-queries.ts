import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { NewsModuleData } from '@/cms/data/EditorialContentDataSource';
import type { NewsArticle, NewsCategory, RelatedProductItem } from '@/cms/modules/news/types';
import type { NewsLocale } from './placement';

const ids = (value: unknown) => String(value ?? '').split(',').map((item) => item.trim()).filter((item) => /^\d+$/.test(item));
const tags = (value: unknown) => String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
const iso = (value: unknown) => value == null ? '' : new Date(String(value)).toISOString();
const media = (value: unknown) => value == null ? '' : normalizeMediaUrl(String(value)) ?? '';

const CMS_NEWS_CACHE_TAG = 'cms-news';
const newsCache = new Map<string, { data: NewsModuleData; expiresAt: number }>();
const NEWS_CACHE_TTL_MS = 30_000;

export function invalidateCmsNewsCache(): void {
  newsCache.clear();
  try {
    revalidateTag(CMS_NEWS_CACHE_TAG, 'max');
    revalidateTag('cms-dashboard', 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

export async function getCmsNewsContent(locale: NewsLocale, id: string): Promise<string> {
  const sql = getPostgresClient();
  const rows = await sql.unsafe<Array<{ content: string | null; content_en: string | null }>>(
    `SELECT content, content_en FROM cic_news WHERE id = $1 LIMIT 1`,
    [Number(id)]
  );
  if (locale === 'en') {
    return rows[0]?.content_en?.trim() ?? '';
  }
  return rows[0]?.content ?? '';
}

export async function getCmsNewsDetailFields(id: string): Promise<Partial<NewsArticle> | null> {
  const sql = getPostgresClient();
  const rows = await sql.unsafe<Array<Record<string, unknown>>>(
    `SELECT other_languages1, summary, content, video, file_upload, tags, news_related, products_related,
            seo_title, seo_keyword, seo_description, tawk_to,
            title_en, alias_en, summary_en, content_en, seo_title_en, seo_keyword_en, seo_description_en
     FROM cic_news
     WHERE id = $1
     LIMIT 1`,
    [Number(id)]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    other_languages1: String(row.other_languages1 ?? ''),
    summary: String(row.summary ?? ''),
    content: String(row.content ?? ''),
    video: String(row.video ?? ''),
    file_upload: String(row.file_upload ?? ''),
    tags: tags(row.tags),
    news_related: ids(row.news_related),
    products_related: ids(row.products_related),
    seo_title: String(row.seo_title ?? ''),
    seo_keyword: String(row.seo_keyword ?? ''),
    seo_description: String(row.seo_description ?? ''),
    tawk_to: String(row.tawk_to ?? ''),
    title_en: String(row.title_en ?? ''),
    alias_en: String(row.alias_en ?? ''),
    summary_en: String(row.summary_en ?? ''),
    content_en: String(row.content_en ?? ''),
    seo_title_en: String(row.seo_title_en ?? ''),
    seo_keyword_en: String(row.seo_keyword_en ?? ''),
    seo_description_en: String(row.seo_description_en ?? ''),
  };
}

async function loadCmsNews(locale: NewsLocale): Promise<NewsModuleData> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  // Use PK-indexed ORDER BY id DESC without JOIN/filesort to avoid Supabase 8s statement timeout (57014) on 1,600+ rows.
  // Author names and start_time sorting are resolved in JS (<1ms). Full summary/SEO/content load on demand via getCmsNewsDetailFields.
  const [rows, users, categories, products, activity] = await Promise.all([
    sql.unsafe(`SELECT id,title,alias,category_id,image,file_upload,tags,start_time,end_time,published,is_hot,is_new,show_in_homepage,ordering,title_en,alias_en,created_time,updated_time,author,author_last,author_id,author_last_id FROM cic_news ORDER BY id DESC`),
    sql`SELECT id, full_name FROM cic_users`,
    sql.unsafe(`SELECT id,name,title,alias,summary,name_en,alias_en,summary_en,seo_title_en,seo_keyword_en,seo_description_en,parent_id,ordering,image,published,show_in_homepage,seo_title,seo_keyword,seo_description,created_time,updated_time FROM cic_news_categories WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY ordering,id`),
    sql.unsafe(`SELECT id,name,name_en,image,code FROM cic_products WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY name,id`),
    sql`SELECT id,entity_id,actor_label,action_code,occurred_at FROM cic_activity_logs WHERE entity_type='news' AND workspace=${locale} ORDER BY occurred_at DESC LIMIT 100`,
  ]);

  const userNameById = new Map<string, string>();
  for (const u of users) {
    if (u.id != null && u.full_name) {
      userNameById.set(String(u.id), String(u.full_name));
    }
  }

  const activityByEntity = new Map<string, Array<{ id: string; timestamp: string; user: string; action: string; details: string }>>();
  for (const event of activity) {
    const entityId = String(event.entity_id);
    let list = activityByEntity.get(entityId);
    if (!list) {
      list = [];
      activityByEntity.set(entityId, list);
    }
    list.push({
      id: String(event.id),
      timestamp: iso(event.occurred_at),
      user: String(event.actor_label ?? 'Hệ thống'),
      action: String(event.action_code),
      details: String(event.action_code),
    });
  }

  const pick = (enVal: unknown, viVal: unknown) => {
    const enStr = String(enVal ?? '').trim();
    const viStr = String(viVal ?? '').trim();
    if (isEn) {
      return enStr || viStr;
    }
    return viStr || enStr;
  };

  const articles: NewsArticle[] = rows.map((row: Record<string, unknown>) => {
    const rowId = String(row.id);
    return {
      id: rowId,
      title: pick(row.title_en, row.title),
      alias: pick(row.alias_en, row.alias),
      other_languages1: String(row.other_languages1 ?? ''),
      category_id: String(row.category_id ?? ''),
      summary: pick(row.summary_en, row.summary),
      content: '', // Loaded lazily on demand when editing or previewing
      image: media(row.image),
      video: String(row.video ?? ''),
      file_upload: String(row.file_upload ?? ''),
      tags: tags(row.tags),
      news_related: ids(row.news_related),
      products_related: ids(row.products_related),
      start_time: iso(row.start_time),
      end_time: iso(row.end_time),
      published: row.published === true,
      is_hot: row.is_hot === true,
      is_new: row.is_new === true,
      show_in_homepage: row.show_in_homepage === true,
      ordering: Number(row.ordering ?? 0),
      seo_title: pick(row.seo_title_en, row.seo_title),
      seo_keyword: pick(row.seo_keyword_en, row.seo_keyword),
      seo_description: pick(row.seo_description_en, row.seo_description),
      title_en: String(row.title_en ?? ''),
      alias_en: String(row.alias_en ?? ''),
      summary_en: String(row.summary_en ?? ''),
      content_en: String(row.content_en ?? ''),
      seo_title_en: String(row.seo_title_en ?? ''),
      seo_keyword_en: String(row.seo_keyword_en ?? ''),
      seo_description_en: String(row.seo_description_en ?? ''),
      tawk_to: String(row.tawk_to ?? ''),
      created_time: iso(row.created_time),
      updated_time: iso(row.updated_time),
      author: {
        name: String(
          (row.author_last_id != null ? userNameById.get(String(row.author_last_id)) : undefined) ??
            (row.author_id != null ? userNameById.get(String(row.author_id)) : undefined) ??
            row.author_last ??
            row.author ??
            'Hệ thống'
        ),
      },
      activity_logs: activityByEntity.get(rowId) ?? [],
    };
  });
  articles.sort((a, b) => {
    const tA = a.start_time || a.created_time || '';
    const tB = b.start_time || b.created_time || '';
    if (tA !== tB) return tB > tA ? 1 : -1;
    return Number(b.id) - Number(a.id);
  });
  const mappedCategories: NewsCategory[] = categories.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    name: pick(row.name_en, row.name),
    title: pick(row.name_en, row.title),
    alias: pick(row.alias_en, row.alias),
    summary: pick(row.summary_en, row.summary),
    parent_id: row.parent_id == null ? null : String(row.parent_id),
    ordering: Number(row.ordering ?? 0),
    image: media(row.image),
    published: row.published === true,
    show_in_homepage: row.show_in_homepage === true,
    seo_title: pick(row.seo_title_en, row.seo_title),
    seo_keyword: pick(row.seo_keyword_en, row.seo_keyword),
    seo_description: pick(row.seo_description_en, row.seo_description),
    name_en: String(row.name_en ?? ''),
    alias_en: String(row.alias_en ?? ''),
    summary_en: String(row.summary_en ?? ''),
    seo_title_en: String(row.seo_title_en ?? ''),
    seo_keyword_en: String(row.seo_keyword_en ?? ''),
    seo_description_en: String(row.seo_description_en ?? ''),
    created_time: iso(row.created_time),
    updated_time: iso(row.updated_time),
  }));
  const relatedProducts: RelatedProductItem[] = products.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    name: pick(row.name_en, row.name),
    image: media(row.image),
    code: String(row.code ?? ''),
  }));
  const result: NewsModuleData = { articles, categories: mappedCategories, relatedProducts, mediaImages: [] };
  return result;
}

const getCachedCmsNews = unstable_cache(
  async (locale: NewsLocale) => loadCmsNews(locale),
  ['cms-news-list-v2'],
  { revalidate: 30, tags: [CMS_NEWS_CACHE_TAG] }
);

export async function getCmsNews(locale: NewsLocale): Promise<NewsModuleData> {
  const cached = newsCache.get(locale);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }
  const data = await getCachedCmsNews(locale);
  newsCache.set(locale, { data, expiresAt: Date.now() + NEWS_CACHE_TTL_MS });
  return data;
}
