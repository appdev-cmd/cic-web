import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { EventLocale } from '../types';
import type { EventItem } from '@/cms/modules/events/types';

const CMS_EVENTS_CACHE_TAG = 'cms-events';

export function invalidateCmsEventsCache(): void {
  try {
    revalidateTag(CMS_EVENTS_CACHE_TAG, 'max');
    revalidateTag('cms-dashboard', 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

const parseCsv = (val: unknown): string[] =>
  String(val ?? '')
    .split(/[,|]/)
    .map((s) => s.trim())
    .filter(Boolean);

export async function getCmsEventContentFields(
  id: string
): Promise<{ content: string; content_en: string } | null> {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;
  const sql = getPostgresClient();
  const rows = await sql.unsafe<Array<{ content: string | null; content_en: string | null }>>(
    `SELECT content, content_en FROM cic_event WHERE id = $1 LIMIT 1`,
    [numId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    content: String(row.content ?? ''),
    content_en: String(row.content_en ?? ''),
  };
}

async function loadCmsEvents(locale: EventLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [rows, products, newsArticles, activity] = await Promise.all([
    sql.unsafe(`
      SELECT e.id, e.title, e.alias, e.summary, e.tags, e.image,
             e.time_event, e.end_time, e.specific_time, e.place, e.chu_de,
             e.link_dangky, e.published, e.is_hot, e.show_in_homepage,
             e.ordering, e.seo_title, e.seo_keyword, e.seo_description,
             e.title_en, e.alias_en, e.chu_de_en, e.place_en, e.summary_en,
             e.seo_title_en, e.seo_keyword_en, e.seo_description_en,
             e.tawk_to, e.products_related, e.news_related, e.event_related,
             e.created_time, e.updated_time,
             (
               SELECT count(*)::int
               FROM cic_contact c
               WHERE c.parts_email IS NOT NULL
                 AND c.parts_email LIKE '%"sourceType":"event_registration"%'
                 AND (
                   c.parts_email LIKE '%"eventId":"' || e.id::text || '"%'
                   OR c.parts_email LIKE '%"eventId":' || e.id::text || ',%'
                   OR c.parts_email LIKE '%"eventId":' || e.id::text || '}%'
                 )
             ) AS registrations_count
      FROM cic_event e
      ORDER BY e.ordering ASC, e.time_event DESC, e.id DESC
    `),
    sql.unsafe(`SELECT id, name, name_en, code, image, published FROM cic_products WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY name, id`),
    sql.unsafe(`SELECT id, title, title_en, alias, alias_en, image, published FROM cic_news ORDER BY id DESC LIMIT 50`),
    sql`
      SELECT id, entity_id, entity_title, actor_label, action_code, occurred_at
      FROM cic_activity_logs
      WHERE entity_type = 'event' AND workspace = ${locale}
      ORDER BY occurred_at DESC
      LIMIT 200
    `,
  ]);

  const pick = (enVal: unknown, viVal: unknown) => {
    if (isEn) {
      const enStr = String(enVal ?? '').trim();
      if (enStr) return enStr;
    }
    return String(viVal ?? '');
  };

  const events: EventItem[] = rows.map((r: Record<string, unknown>) => {
    const timeEvent = r.time_event ? new Date(String(r.time_event)).toISOString() : '';
    const endTime = r.end_time ? new Date(String(r.end_time)).toISOString() : '';

    return {
      id: String(r.id),
      title: pick(r.title_en, r.title),
      alias: pick(r.alias_en, r.alias ?? r.id),
      summary: pick(r.summary_en, r.summary),
      content: '', // Loaded lazily on demand when editing or previewing
      tags: parseCsv(r.tags),
      tawk_to: String(r.tawk_to ?? ''),
      image: normalizeMediaUrl(r.image ? String(r.image) : ''),
      time_event: timeEvent,
      end_time: endTime,
      place: pick(r.place_en, r.place),
      specific_time: String(r.specific_time ?? ''),
      chu_de: pick(r.chu_de_en, r.chu_de),
      link_dangky: String(r.link_dangky ?? ''),
      editorial_status: r.published === true ? ('published' as const) : ('draft' as const),
      published: r.published === true,
      is_hot: r.is_hot === true,
      show_in_home: r.show_in_homepage === true || r.is_hot === true,
      ordering: Number(r.ordering ?? 1),
      event_related: parseCsv(r.event_related),
      news_related: parseCsv(r.news_related),
      products_related: parseCsv(r.products_related),
      seo_title: pick(r.seo_title_en, r.seo_title),
      seo_keyword: pick(r.seo_keyword_en, r.seo_keyword),
      seo_description: pick(r.seo_description_en, r.seo_description),
      title_en: String(r.title_en ?? ''),
      alias_en: String(r.alias_en ?? ''),
      chu_de_en: String(r.chu_de_en ?? ''),
      place_en: String(r.place_en ?? ''),
      summary_en: String(r.summary_en ?? ''),
      content_en: '', // Loaded lazily on demand when editing or previewing
      seo_title_en: String(r.seo_title_en ?? ''),
      seo_keyword_en: String(r.seo_keyword_en ?? ''),
      seo_description_en: String(r.seo_description_en ?? ''),
      registrations_count: Number(r.registrations_count ?? 0),
      created_time: r.created_time ? new Date(String(r.created_time)).toISOString() : '',
      updated_time: r.updated_time ? new Date(String(r.updated_time)).toISOString() : undefined,
    };
  });

  const relatedProducts = products.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    name: pick(r.name_en, r.name),
    code: String(r.code ?? r.id),
    image: normalizeMediaUrl(r.image ? String(r.image) : ''),
  }));

  const relatedArticles = newsArticles.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    title: pick(r.title_en, r.title),
    alias: pick(r.alias_en, r.alias ?? r.id),
    category_id: '',
    summary: '',
    content: '',
    image: normalizeMediaUrl(r.image ? String(r.image) : ''),
    image_alt: '',
    image_caption: '',
    video: '',
    tags: [],
    news_related: [],
    products_related: [],
    start_time: '',
    end_time: '',
    timezone: '',
    is_hot: false,
    is_new: false,
    show_in_homepage: false,
    published: r.published === true,
    ordering: 1,
    views_count: 0,
    created_time: '',
    author: {
      name: 'Ban biên tập',
    },
    seo_title: '',
    seo_keyword: '',
    seo_description: '',
  }));

  return {
    events,
    relatedProducts,
    relatedArticles,
    activityLogs: activity.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      user: String(r.actor_label ?? 'Hệ thống'),
      role: 'Staff',
      action: String(r.action_code),
      timestamp: r.occurred_at ? new Date(String(r.occurred_at)).toISOString() : '',
    })),
  };
}

const getCachedCmsEvents = unstable_cache(
  async (locale: EventLocale) => loadCmsEvents(locale),
  ['cms-events-list-v3'],
  { revalidate: 30, tags: [CMS_EVENTS_CACHE_TAG] }
);

export async function getCmsEvents(locale: EventLocale) {
  return getCachedCmsEvents(locale);
}
