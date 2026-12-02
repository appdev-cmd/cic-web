import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { Product } from '@/shared/types';
import type { ServiceLocale, ServiceViewModel } from '../types';

const projection = (locale: ServiceLocale) =>
  locale === 'en'
    ? `s.id,s.title_en AS title,COALESCE(NULLIF(btrim(s.alias_en),''),s.alias) AS alias,NULLIF(btrim(s.summary_en),'') AS summary,COALESCE(NULLIF(btrim(s.content_en),''),'') AS content,s.tags,s.image,s.published,s.ordering,COALESCE(NULLIF(btrim(s.seo_title_en),''),s.title_en) AS seo_title,NULLIF(btrim(s.seo_keyword_en),'') AS seo_keyword,NULLIF(btrim(s.seo_description_en),'') AS seo_description,(SELECT array_agg(product_id ORDER BY ordering,product_id) FROM cic_services_products_rel WHERE service_id=s.id) related_product_ids`
    : `s.id,s.title,s.alias,s.summary,s.content,s.tags,s.image,s.published,s.ordering,s.seo_title,s.seo_keyword,s.seo_description,(SELECT array_agg(product_id ORDER BY ordering,product_id) FROM cic_services_products_rel WHERE service_id=s.id) related_product_ids`;

const mapService = (row: Record<string, unknown>): ServiceViewModel => ({
  id: String(row.id),
  title: String(row.title ?? ''),
  slug: String(row.alias ?? ''),
  summary: String(row.summary ?? ''),
  content: String(row.content ?? ''),
  tags: String(row.tags ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean),
  image: normalizeMediaUrl(String(row.image ?? '')),
  published: row.published === true || Number(row.published) === 1,
  ordering: Number(row.ordering ?? 0),
  seoTitle: String(row.seo_title ?? ''),
  seoKeywords: String(row.seo_keyword ?? ''),
  seoDescription: String(row.seo_description ?? ''),
  relatedProductIds: Array.isArray(row.related_product_ids) ? row.related_product_ids.map(Number) : [],
});

export async function listPublishedServices(locale: ServiceLocale = 'vi') {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const localeFilter = isEn
    ? `AND NULLIF(btrim(s.title_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(s.title), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${projection(locale)} FROM cic_services s WHERE s.published=1 ${localeFilter} ORDER BY CASE WHEN coalesce(s.ordering, 0) >= 1 AND coalesce(s.ordering, 0) <= 4 THEN 0 ELSE 1 END ASC, CASE WHEN coalesce(s.ordering, 0) >= 1 AND coalesce(s.ordering, 0) <= 4 THEN s.ordering WHEN coalesce(s.ordering, 0) >= 100 THEN s.ordering ELSE 999999 END ASC, coalesce(s.updated_time, s.created_time) DESC NULLS LAST, s.id DESC`
  );
  return rows.map(mapService);
}

const SERVICE_LEGACY_SLUG_ALIASES: Record<string, string> = {
  'danh-gia-san-luong-dien-gio': 'danh-gia-san-luong-nang-luong-dien-gio-dat-chuan-bankable',
  'web-360-tuong-tac-thong-minh': 'dung-showroom-ao-web-360',
  'bim-consultancy': 'tu-van-bim',
  'construction-consultancy': 'tu-van-xay-dung',
  'project-consultancy': 'tu-van-du-an',
  'steel-industry-solutions': 'tu-van-giai-phap-nganh-thep',
  'unit-price-and-price-index-consulting': 'tu-van-lap-don-gia-chi-so-gia',
};

export async function getPublishedServiceBySlug(slug: string, locale: ServiceLocale = 'vi') {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const normalizedSlug = slug.trim().toLowerCase();
  const mappedSlug = SERVICE_LEGACY_SLUG_ALIASES[normalizedSlug] ?? normalizedSlug;
  const localeFilter = isEn
    ? `AND NULLIF(btrim(s.title_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(s.title), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${projection(locale)} FROM cic_services s WHERE s.published=1 ${localeFilter} AND (lower(btrim(s.alias_en))=lower(btrim($1)) OR lower(btrim(s.alias))=lower(btrim($1)) OR lower(btrim(s.alias_en))=lower(btrim($2)) OR lower(btrim(s.alias))=lower(btrim($2))) LIMIT 1`,
    [normalizedSlug, mappedSlug]
  );
  return rows[0] ? mapService(rows[0]) : null;
}

export async function getPublishedServiceProducts(locale: ServiceLocale, ids: number[]): Promise<Product[]> {
  if (!ids.length) return [];
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const prodProj = isEn
    ? `id,name_en AS name,COALESCE(NULLIF(btrim(summary_en),''),'') AS summary,COALESCE(NULLIF(btrim(description_en),''),'') AS description,tags,image,icon,price,manufactory`
    : `id,name,summary,description,tags,image,icon,price,manufactory`;
  const localeFilter = isEn
    ? `AND NULLIF(btrim(name_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(name), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${prodProj} FROM cic_products WHERE id=ANY($1::int[]) AND published=true AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%' ${localeFilter} ORDER BY array_position($1::int[],id)`,
    [ids]
  );
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? ''),
    price: String(row.price ?? ''),
    description: String(row.description ?? ''),
    desc: String(row.summary ?? ''),
    field: '',
    brand: String(row.manufactory ?? ''),
    app: '',
    tags: String(row.tags ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    img: normalizeMediaUrl(String(row.image ?? '')),
    icon: normalizeMediaUrl(String(row.icon ?? '')),
  }));
}
