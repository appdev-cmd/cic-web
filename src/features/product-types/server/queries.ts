import 'server-only';
import { unstable_cache } from 'next/cache';

import { getPostgresClient } from '@/server/db/postgres';
import type { ProductTypeItem, ProductTypeLocale, ProductTypeModuleData, PublishedProductType } from '../types';

const TABLE = 'cic_products_types';
const PRODUCTS_TABLE = 'cic_products';

const mapItem = (row: Record<string, unknown>): ProductTypeItem => ({
  id: String(row.id), name: String(row.name ?? ''), alias: String(row.alias ?? ''),
  ordering: Number(row.ordering ?? 0), published: row.published === true,
  usageCount: Number(row.usage_count ?? 0),
  createdTime: row.created_time == null ? null : new Date(String(row.created_time)).toISOString(),
  updatedTime: row.updated_time == null ? null : new Date(String(row.updated_time)).toISOString(),
});

export async function getCmsProductTypes(locale: ProductTypeLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const cols = isEn
    ? `t.id, COALESCE(NULLIF(btrim(t.name_en), ''), t.name) AS name, COALESCE(NULLIF(btrim(t.alias_en), ''), t.alias) AS alias`
    : `t.id, t.name, t.alias`;
  const rows = await sql.unsafe(`SELECT ${cols}, t.ordering, t.published, t.created_time, t.updated_time,
    (SELECT count(*)::int FROM ${PRODUCTS_TABLE} p WHERE p.types_id=t.id AND p.name NOT ILIKE '[Du lieu da bi xoa%') usage_count
    FROM ${TABLE} t WHERE nullif(btrim(t.alias),'') IS NOT NULL AND t.name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY t.ordering,t.id`);
  return rows.map((row) => mapItem(row as Record<string, unknown>));
}

export async function getProductTypeModuleData(): Promise<ProductTypeModuleData> {
  const [vi, en] = await Promise.all([getCmsProductTypes('vi'), getCmsProductTypes('en')]);
  return { vi, en };
}

const getCachedPublishedProductTypes = unstable_cache(
  async (locale: ProductTypeLocale): Promise<PublishedProductType[]> => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const cols = isEn
      ? `id, COALESCE(NULLIF(btrim(name_en), ''), name) AS name, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias`
      : `id, name, alias`;
    const rows = await sql.unsafe(`SELECT ${cols}, ordering FROM ${TABLE}
      WHERE published=true AND nullif(btrim(alias),'') IS NOT NULL ORDER BY ordering,id`);
    return rows.map((row) => ({ id: String(row.id), name: String(row.name ?? ''), alias: String(row.alias ?? ''),
      ordering: Number(row.ordering ?? 0) }));
  },
  ['public-product-types-v1'],
  { revalidate: 60, tags: ['public-products'] }
);

export async function listPublishedProductTypes(locale: ProductTypeLocale): Promise<readonly PublishedProductType[]> {
  return getCachedPublishedProductTypes(locale);
}
