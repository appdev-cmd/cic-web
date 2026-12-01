import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import type { ProductLocale } from '../types';
import { normalizeProductMediaUrl } from '../mappers';
import type { ProductsModuleData } from '@/cms/data/CatalogDataSource';
import type { CmsProductListItem, ProductItem } from '@/cms/modules/products/types';

const CMS_PRODUCTS_CACHE_TAG = 'cms-products';

export function invalidateCmsProductsCache(): void {
  try {
    revalidateTag(CMS_PRODUCTS_CACHE_TAG, 'max');
    revalidateTag('cms-dashboard', 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

const TABLES = {
  p: 'cic_products',
  c: 'cic_products_categories',
  cr: 'cic_products_categories_rel',
  b: 'cic_manufactories',
  a: 'cic_application',
  ar: 'cic_products_applications_rel',
  t: 'cic_products_types',
  rr: 'cic_products_related_rel',
  im: 'cic_products_images',
} as const;

const ids = (value: unknown) => Array.isArray(value) ? value.map(String) : [];
const tags = (value: unknown) => String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
const date = (value: unknown) => value ? new Date(String(value)).toISOString() : '';
const numericRelation = (value: unknown) => value && /^\d+$/.test(String(value)) ? String(value) : '';

function mapListRow(row: Record<string, unknown>): CmsProductListItem {
  return {
    id: String(row.id), name: String(row.name ?? ''), name_en: String(row.name_en ?? ''), title: String(row.name ?? ''),
    sku: String(row.code ?? ''), code: String(row.code ?? ''), alias: String(row.alias ?? ''),
    summary: String(row.summary ?? ''), short_description: String(row.summary ?? ''),
    image: normalizeProductMediaUrl(row.image), icon: normalizeProductMediaUrl(row.icon),
    price_old: String(row.price_old ?? ''), price: String(row.price ?? ''), tags: tags(row.tags),
    is_hot: Boolean(row.is_hot), teamview: Boolean(row.teamview), ordering: Number(row.ordering ?? 0),
    published: Boolean(row.published), editorial_status: row.published ? 'published' as const : 'draft' as const,
    updated_time: date(row.edited_time), created_time: date(row.created_time),
    category_ids: ids(row.category_ids), category_id: '',
    application: ids(row.application_ids), application_areas: ids(row.application_ids),
    manufactory: numericRelation(row.manufactory), brand_id: numericRelation(row.manufactory),
    types: row.types_id ? String(row.types_id) : '', product_type: row.types_id ? String(row.types_id) : '',
  };
}

function mapDetailRow(row: Record<string, unknown>): ProductItem {
  return {
    ...mapListRow(row),
    other_languages1: String(row.other_languages1 ?? ''),
    description: String(row.description ?? ''), content_html: String(row.description ?? ''),
    feature_details: String(row.feature_details ?? ''),
    video: String(row.video ?? ''), video_url: String(row.video ?? ''), tawk_to: String(row.tawk_to ?? ''),
    gallery: ids(row.gallery).map(normalizeProductMediaUrl).filter(Boolean),
    landing_page: String(row.landing_page ?? ''), seo_title: String(row.seo_title ?? ''),
    seo_keyword: String(row.seo_keyword ?? ''), seo_description: String(row.seo_description ?? ''),
    name_en: String(row.name_en ?? ''),
    alias_en: String(row.alias_en ?? ''),
    summary_en: String(row.summary_en ?? ''),
    description_en: String(row.description_en ?? ''),
    feature_details_en: String(row.feature_details_en ?? ''),
    seo_title_en: String(row.seo_title_en ?? ''),
    seo_keyword_en: String(row.seo_keyword_en ?? ''),
    seo_description_en: String(row.seo_description_en ?? ''),
    file_catalogue: String(row.file_catalogue ?? ''), file_price: String(row.file_price ?? ''),
    link_catalogue: String(row.link_catalogue ?? ''), file_driver_name: String(row.file_driver_name ?? ''),
    file_driver: String(row.file_driver ?? ''), link_driver: String(row.link_driver ?? ''),
    products_relates: ids(row.related_ids),
    ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => {
      const position = index + 1;
      return [[`file_name${position}`, String(row[`file_name${position}`] ?? '')], [`file_download${position}`, String(row[`file_download${position}`] ?? '')], [`link_download${position}`, String(row[`link_download${position}`] ?? '')]];
    }).flat()),
  } as ProductItem;
}

const detailColumns = (locale: ProductLocale) => {
  const isEn = locale === 'en';
  const textCols = isEn
    ? `COALESCE(NULLIF(btrim(p.name_en), ''), p.name) AS name, COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) AS alias, COALESCE(NULLIF(btrim(p.summary_en), ''), p.summary) AS summary, COALESCE(NULLIF(btrim(p.description_en), ''), p.description) AS description, COALESCE(NULLIF(btrim(p.feature_details_en), ''), p.feature_details) AS feature_details, COALESCE(NULLIF(btrim(p.seo_title_en), ''), p.seo_title) AS seo_title, COALESCE(NULLIF(btrim(p.seo_keyword_en), ''), p.seo_keyword) AS seo_keyword, COALESCE(NULLIF(btrim(p.seo_description_en), ''), p.seo_description) AS seo_description`
    : `p.name, p.alias, p.summary, p.description, p.feature_details, p.seo_title, p.seo_keyword, p.seo_description`;
  const downloadCols = Array.from({ length: 6 }, (_, index) => `p.file_name${index + 1},p.file_download${index + 1},p.link_download${index + 1}`).join(',');
  return `p.id, ${textCols}, p.name_en, p.alias_en, p.summary_en, p.description_en, p.feature_details_en, p.seo_title_en, p.seo_keyword_en, p.seo_description_en, p.code, p.other_languages1, p.video, p.tawk_to, p.image, p.icon, p.price, p.price_old, p.tags, p.is_hot, p.teamview, p.ordering, p.landing_page, p.file_catalogue, p.file_price, p.link_catalogue, p.file_driver_name, p.file_driver, p.link_driver, p.published, p.created_time, p.edited_time, p.manufactory, p.types_id, ${downloadCols}, (SELECT array_agg(category_id ORDER BY category_id) FROM ${TABLES.cr} WHERE product_id=p.id) category_ids, (SELECT array_agg(application_id ORDER BY ordering,application_id) FROM ${TABLES.ar} WHERE product_id=p.id) application_ids, (SELECT array_agg(related_product_id ORDER BY ordering,related_product_id) FROM ${TABLES.rr} WHERE product_id=p.id) related_ids, (SELECT array_agg(image ORDER BY ordering,id) FROM ${TABLES.im} WHERE record_id=p.id AND image IS NOT NULL AND btrim(image)<>'') gallery`;
};

export async function getCmsProductDetail(locale: ProductLocale, productId: number): Promise<ProductItem | null> {
  const sql = getPostgresClient();
  const rows = await sql.unsafe(`SELECT ${detailColumns(locale)} FROM ${TABLES.p} p WHERE p.id=$1`, [productId]);
  return rows[0] ? mapDetailRow(rows[0] as Record<string, unknown>) : null;
}

export async function getCmsProductActivity(locale: ProductLocale, productId: number) {
  const sql = getPostgresClient();
  const activity = await sql`SELECT id,entity_id,entity_title,actor_label,action_code,occurred_at FROM cic_activity_logs WHERE entity_type='product' AND workspace=${locale} AND entity_id=${String(productId)} ORDER BY occurred_at DESC LIMIT 200`;
  return activity.map((row: Record<string, unknown>) => ({ id: String(row.id), product_id: String(row.entity_id), product_title: String(row.entity_title ?? ''), user_name: String(row.actor_label ?? 'Hệ thống'), user_role: '', action: String(row.action_code).endsWith('.created') ? 'create' as const : String(row.action_code).endsWith('.status_changed') ? 'publish' as const : 'update' as const, details: String(row.action_code), timestamp: date(row.occurred_at) }));
}

async function loadCmsProducts(locale: ProductLocale): Promise<ProductsModuleData> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const pCols = isEn
    ? `p.id, COALESCE(NULLIF(btrim(p.name_en), ''), p.name) AS name, p.name_en, COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) AS alias, p.code, left(COALESCE(NULLIF(btrim(p.summary_en), ''), p.summary), 300) AS summary`
    : `p.id, COALESCE(NULLIF(btrim(p.name), ''), p.name_en) AS name, p.name_en, COALESCE(NULLIF(btrim(p.alias), ''), p.alias_en) AS alias, p.code, left(COALESCE(NULLIF(btrim(p.summary), ''), p.summary_en), 300) AS summary`;
  const cCols = isEn
    ? `id, COALESCE(NULLIF(btrim(name_en), ''), name) AS name, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias`
    : `id, name, alias`;
  const nameCol = isEn ? `COALESCE(NULLIF(btrim(name_en), ''), name) AS name` : `name`;

  const [rows, categories, brands, applications, productTypes] = await Promise.all([
    sql.unsafe(`SELECT ${pCols},p.image,p.icon,p.price,p.price_old,p.tags,p.is_hot,p.teamview,p.ordering,p.published,p.created_time,p.edited_time,p.manufactory,p.types_id,(SELECT array_agg(category_id ORDER BY category_id) FROM ${TABLES.cr} WHERE product_id=p.id) category_ids,(SELECT array_agg(application_id ORDER BY ordering,application_id) FROM ${TABLES.ar} WHERE product_id=p.id) application_ids FROM ${TABLES.p} p WHERE COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%' ORDER BY coalesce(p.edited_time, p.created_time) DESC NULLS LAST, p.id DESC`),
    sql.unsafe(`SELECT ${cCols} FROM ${TABLES.c} WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY ordering,id`),
    sql.unsafe(`SELECT id,${nameCol},image FROM ${TABLES.b} WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY ordering,id`),
    sql.unsafe(`SELECT id,${nameCol},published FROM ${TABLES.a} WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY coalesce(updated_time, created_time) DESC NULLS LAST, ordering, id`),
    sql.unsafe(`SELECT id,${nameCol},published FROM ${TABLES.t} WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY ordering,id`),
  ]);
  return {
    products: rows.map((row) => mapListRow(row as Record<string, unknown>)),
    categories: categories.map((row: Record<string, unknown>) => ({ id: String(row.id), name: String(row.name), slug: String(row.alias ?? '') })),
    brands: brands.map((row: Record<string, unknown>) => ({ id: String(row.id), name: String(row.name), logo: String(row.image ?? '') })),
    applications: applications.map((row: Record<string, unknown>) => ({ id: String(row.id), name: String(row.name), type: 'applications' as const, sector_group: '', code: '', alias: '', status: row.published ? 'active' as const : 'inactive' as const, ordering: 0, usage_count: 0, created_time: '', updated_time: '' })),
    productTypes: productTypes.map((row: Record<string, unknown>) => ({ id: String(row.id), name: String(row.name), type: 'product_types' as const, type_code: '', requires_license_key: false, pricing_model_default: 'quote' as const, code: '', alias: '', status: row.published ? 'active' as const : 'inactive' as const, ordering: 0, usage_count: 0, created_time: '', updated_time: '' })),
    owners: [],
    activityLogs: [],
  };
}

const getCachedCmsProducts = unstable_cache(
  async (locale: ProductLocale) => loadCmsProducts(locale),
  ['cms-products-list-v1'],
  { revalidate: 30, tags: [CMS_PRODUCTS_CACHE_TAG] }
);

export async function getCmsProducts(locale: ProductLocale): Promise<ProductsModuleData> {
  return getCachedCmsProducts(locale);
}
