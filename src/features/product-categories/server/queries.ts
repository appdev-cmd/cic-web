import 'server-only';
import { unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import type { ProductCategoryItem, ProductCategoryLocale, ProductCategoryModuleData } from '../types';

const mapRow = (r: Record<string, unknown>): ProductCategoryItem => ({
  id: String(r.id),
  name: String(r.name ?? ''),
  alias: String(r.alias ?? ''),
  code: r.code == null ? null : String(r.code),
  description: r.description == null ? null : String(r.description),
  parentId: r.parent_id == null ? null : String(r.parent_id),
  parentName: r.parent_name == null ? null : String(r.parent_name),
  level: Number(r.level ?? 1),
  ordering: Number(r.ordering ?? 0),
  published: r.published === true,
  usageCount: Number(r.usage_count ?? 0),
  childCount: Number(r.child_count ?? 0),
  createdTime: r.created_time == null ? null : new Date(String(r.created_time)).toISOString(),
  updatedTime: r.updated_time == null ? null : new Date(String(r.updated_time)).toISOString(),
});

export async function getCmsProductCategories(locale: ProductCategoryLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const cols = isEn
    ? `c.id, COALESCE(NULLIF(btrim(c.name_en), ''), c.name) AS name, COALESCE(NULLIF(btrim(c.alias_en), ''), c.alias) AS alias, c.code, COALESCE(NULLIF(btrim(c.description_en), ''), c.description) AS description, c.parent_id, COALESCE(NULLIF(btrim(p.name_en), ''), p.name) AS parent_name`
    : `c.id, c.name, c.alias, c.code, c.description, c.parent_id, p.name AS parent_name`;
  const rows = await sql.unsafe(
    `SELECT ${cols}, c.level, c.ordering, c.published, c.created_time, c.updated_time,
       (SELECT count(*)::int FROM cic_products_categories_rel r WHERE r.category_id=c.id) usage_count,
       (SELECT count(*)::int FROM cic_products_categories child WHERE child.parent_id=c.id) child_count
     FROM cic_products_categories c
     LEFT JOIN cic_products_categories p ON p.id=c.parent_id
     ORDER BY c.ordering, c.id`
  );
  return rows.map((r) => mapRow(r as Record<string, unknown>));
}

export async function getProductCategoryModuleData(): Promise<ProductCategoryModuleData> {
  const [vi, en] = await Promise.all([getCmsProductCategories('vi'), getCmsProductCategories('en')]);
  return { vi, en };
}

const getCachedPublishedProductCategories = unstable_cache(
  async (locale: ProductCategoryLocale) => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const cols = isEn
      ? `c.id, COALESCE(NULLIF(btrim(c.name_en), ''), c.name) AS name, COALESCE(NULLIF(btrim(c.alias_en), ''), c.alias) AS alias`
      : `c.id, c.name, c.alias`;
    const prodFilter = isEn
      ? `AND NULLIF(btrim(p.name_en), '') IS NOT NULL AND (NULLIF(btrim(p.summary_en), '') IS NOT NULL OR NULLIF(btrim(p.description_en), '') IS NOT NULL)`
      : `AND NULLIF(btrim(p.name), '') IS NOT NULL`;
    const rows = await sql.unsafe(
      `SELECT ${cols}, c.parent_id, c.ordering,
         (SELECT count(*)::int FROM cic_products_categories_rel r
          JOIN cic_products p ON p.id=r.product_id AND p.published=true AND COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%' ${prodFilter}
          WHERE r.category_id=c.id) usage_count
       FROM cic_products_categories c
       WHERE c.published=true AND c.name NOT ILIKE '[Du lieu da bi xoa%'
       ORDER BY c.ordering, c.id`
    );
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ''),
      alias: String(r.alias ?? ''),
      parentId: r.parent_id == null ? null : String(r.parent_id),
      ordering: Number(r.ordering ?? 0),
      usageCount: Number(r.usage_count ?? 0),
    }));
  },
  ['public-product-categories-v1'],
  { revalidate: 60, tags: ['public-products'] }
);

export async function listPublishedProductCategories(locale: ProductCategoryLocale) {
  return getCachedPublishedProductCategories(locale);
}
