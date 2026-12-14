import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { EventLocale, EventItemViewModel, EventStatus } from '../types';

const PUBLIC_EVENTS_CACHE_TAG = 'public-events';

export function invalidatePublicEventsCache(): void {
  try {
    revalidateTag(PUBLIC_EVENTS_CACHE_TAG, 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

export function deriveEventStatus(
  startTime?: string | null,
  endTime?: string | null
): EventStatus {
  const now = Date.now();
  const start = startTime ? new Date(startTime).getTime() : NaN;
  const end = endTime ? new Date(endTime).getTime() : NaN;

  if (Number.isFinite(start) && now < start) return 'upcoming';
  if (Number.isFinite(end) && now < end) return 'ongoing';
  return 'past';
}

const parseCsv = (val: unknown): string[] =>
  String(val ?? '')
    .split(/[,|]/)
    .map((s) => s.trim())
    .filter(Boolean);

const mapRowToViewModel = (
  row: Record<string, unknown>,
  locale: EventLocale = 'vi',
  allowCrossLocaleFallback = false
): EventItemViewModel => {
  const timeEvent = row.time_event ? new Date(String(row.time_event)).toISOString() : '';
  const endTime = row.end_time ? new Date(String(row.end_time)).toISOString() : '';
  const status = deriveEventStatus(timeEvent, endTime);
  const isEn = locale === 'en';
  const pick = (enVal: unknown, viVal: unknown) => {
    const enStr = String(enVal ?? '').trim();
    const viStr = String(viVal ?? '').trim();
    if (isEn) {
      return allowCrossLocaleFallback ? (enStr || viStr) : enStr;
    }
    return allowCrossLocaleFallback ? (viStr || enStr) : viStr;
  };
  const pickSlug = (enVal: unknown, viVal: unknown) => {
    const enStr = String(enVal ?? '').trim();
    const viStr = String(viVal ?? '').trim();
    return isEn ? (enStr || viStr || String(row.id)) : (viStr || enStr || String(row.id));
  };

  return {
    id: String(row.id),
    title: pick(row.title_en, row.title),
    slug: pickSlug(row.alias_en, row.alias),
    chuDe: pick(row.chu_de_en, row.chu_de),
    place: pick(row.place_en, row.place),
    timeEvent,
    endTime,
    specificTime: String(row.specific_time ?? ''),
    linkDangky: String(row.link_dangky ?? ''),
    summary: pick(row.summary_en, row.summary),
    content: pick(row.content_en, row.content),
    image: normalizeMediaUrl(row.image ? String(row.image) : ''),
    tags: parseCsv(row.tags),
    published: row.published === true,
    isHot: row.is_hot === true,
    showInHomepage: row.show_in_homepage === true,
    ordering: Number(row.ordering ?? 1),
    seoTitle: pick(row.seo_title_en, row.seo_title),
    seoKeyword: pick(row.seo_keyword_en, row.seo_keyword),
    seoDescription: pick(row.seo_description_en, row.seo_description),
    tawkTo: String(row.tawk_to ?? ''),
    status,
    isOpenRegistration: status === 'upcoming' || status === 'ongoing',
    productsRelated: parseCsv(row.products_related),
    newsRelated: parseCsv(row.news_related),
    eventRelated: parseCsv(row.event_related),
    title_en: String(row.title_en ?? ''),
    alias_en: String(row.alias_en ?? ''),
    chu_de_en: String(row.chu_de_en ?? ''),
    place_en: String(row.place_en ?? ''),
    summary_en: String(row.summary_en ?? ''),
    content_en: String(row.content_en ?? ''),
    seo_title_en: String(row.seo_title_en ?? ''),
    seo_keyword_en: String(row.seo_keyword_en ?? ''),
    seo_description_en: String(row.seo_description_en ?? ''),
    createdTime: row.created_time ? new Date(String(row.created_time)).toISOString() : undefined,
    updatedTime: row.updated_time ? new Date(String(row.updated_time)).toISOString() : undefined,
  };
};

const PUBLIC_PROJECTION = `
  id, title, alias, chu_de, place, time_event, end_time, specific_time,
  link_dangky, summary, content, image, tags, published, is_hot, show_in_homepage,
  ordering, seo_title, seo_keyword, seo_description, tawk_to,
  title_en, alias_en, chu_de_en, place_en, summary_en, content_en,
  seo_title_en, seo_keyword_en, seo_description_en,
  products_related, news_related, event_related, created_time, updated_time
`;

const PUBLIC_LIST_PROJECTION = `
  id, title, alias, chu_de, place, time_event, end_time, specific_time,
  link_dangky, summary, image, tags, published, is_hot, show_in_homepage,
  ordering, seo_title, seo_keyword, seo_description, tawk_to,
  title_en, alias_en, chu_de_en, place_en, summary_en,
  seo_title_en, seo_keyword_en, seo_description_en,
  products_related, news_related, event_related, created_time, updated_time
`;

const getCachedPublishedEvents = unstable_cache(
  async (locale: EventLocale): Promise<EventItemViewModel[]> => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const localeWhere = isEn
      ? `AND NULLIF(btrim(title_en), '') IS NOT NULL AND COALESCE(NULLIF(btrim(alias_en), ''), NULLIF(btrim(alias), '')) IS NOT NULL`
      : `AND NULLIF(btrim(title), '') IS NOT NULL AND NULLIF(btrim(alias), '') IS NOT NULL`;

    const rows = await sql.unsafe(
      `SELECT ${PUBLIC_LIST_PROJECTION}
       FROM cic_event
       WHERE published = true
         ${localeWhere}
       ORDER BY CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
                CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering WHEN coalesce(ordering, 0) >= 100 THEN ordering ELSE 999999 END ASC,
                time_event DESC, id DESC`
    );

    return rows.map((r) => mapRowToViewModel(r as Record<string, unknown>, locale, false));
  },
  ['public-events-list-v1'],
  { revalidate: 60, tags: [PUBLIC_EVENTS_CACHE_TAG] }
);

export async function listPublishedEvents(
  locale: EventLocale = 'vi'
): Promise<EventItemViewModel[]> {
  return getCachedPublishedEvents(locale);
}

export async function getPublishedEventBySlug(
  slug: string,
  locale: EventLocale = 'vi'
): Promise<EventItemViewModel | null> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // Keep raw slug if decoding fails
  }
  const localeFilter = isEn
    ? `AND NULLIF(btrim(title_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(title), '') IS NOT NULL`;

  const rows = await sql.unsafe(
    `SELECT ${PUBLIC_PROJECTION}
     FROM cic_event
     WHERE published = true
       ${localeFilter}
       AND (
         lower(btrim(alias_en)) = lower(btrim($1)) OR
         lower(btrim(alias_en)) = lower(btrim($2)) OR
         lower(btrim(alias)) = lower(btrim($1)) OR
         lower(btrim(alias)) = lower(btrim($2)) OR
         id::text = $1
       )
     LIMIT 1`,
    [slug, decoded]
  );

  if (!rows.length) return null;
  return mapRowToViewModel(rows[0] as Record<string, unknown>, locale, false);
}

export async function getCmsEventsData(
  locale: EventLocale = 'vi'
): Promise<EventItemViewModel[]> {
  const sql = getPostgresClient();

  const rows = await sql.unsafe(
    `SELECT ${PUBLIC_PROJECTION}
     FROM cic_event
     ORDER BY ordering ASC, time_event DESC, id DESC`
  );

  return rows.map((r) => mapRowToViewModel(r as Record<string, unknown>, locale, true));
}

export async function getPublishedEventProducts(
  locale: EventLocale,
  ids: number[]
) {
  if (!ids.length) return [];
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const projection = isEn
    ? `id, name_en AS name, COALESCE(NULLIF(btrim(summary_en), ''), '') AS summary, COALESCE(NULLIF(btrim(description_en), ''), '') AS description, tags, image, icon, price, manufactory`
    : `id, name, summary, description, tags, image, icon, price, manufactory`;
  const localeFilter = isEn
    ? `AND NULLIF(btrim(name_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(name), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${projection}
     FROM cic_products
     WHERE id = ANY($1::int[]) AND published = true AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%' ${localeFilter}
     ORDER BY array_position($1::int[], id)`,
    [ids]
  );
  return rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    name: String(row.name ?? ''),
    price: String(row.price ?? ''),
    description: String(row.description ?? ''),
    desc: String(row.summary ?? ''),
    field: '',
    brand: String(row.manufactory ?? ''),
    app: '',
    tags: String(row.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
    img: normalizeMediaUrl(String(row.image ?? '')),
    icon: normalizeMediaUrl(String(row.icon ?? '')),
  }));
}

export async function getPublishedEventNews(
  locale: EventLocale,
  ids: number[]
) {
  if (!ids.length) return [];
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const projection = isEn
    ? `n.id, n.title_en AS title, COALESCE(NULLIF(btrim(n.alias_en), ''), n.alias) AS alias, COALESCE(NULLIF(btrim(n.summary_en), ''), '') AS summary, n.image, n.start_time, n.created_time, COALESCE(NULLIF(btrim(c.name_en), ''), c.name) AS category_name`
    : `n.id, n.title, n.alias, COALESCE(n.summary, '') AS summary, n.image, n.start_time, n.created_time, c.name AS category_name`;
  const localeFilter = isEn
    ? `AND NULLIF(btrim(n.title_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(n.title), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${projection}
     FROM cic_news n
     LEFT JOIN cic_news_categories c ON c.id = n.category_id
     WHERE n.id = ANY($1::int[])
       AND n.published = true
       AND (n.start_time IS NULL OR n.start_time <= NOW())
       ${localeFilter}
     ORDER BY array_position($1::int[], n.id)`,
    [ids]
  );
  return rows.map((row: Record<string, unknown>) => {
    const rawDate = row.start_time ?? row.created_time;
    const parsedDate = rawDate instanceof Date ? rawDate : rawDate ? new Date(String(rawDate)) : null;
    const dateIso = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : '';
    return {
      id: String(row.id ?? ''),
      slug: String(row.alias ?? row.id ?? ''),
      title: String(row.title ?? ''),
      summary: String(row.summary ?? ''),
      image: normalizeMediaUrl(String(row.image ?? '')),
      date: dateIso,
      categoryName: String(row.category_name ?? ''),
    };
  });
}
