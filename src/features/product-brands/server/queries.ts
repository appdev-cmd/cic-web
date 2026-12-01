import 'server-only';

import { getPostgresClient } from '@/server/db/postgres';
import type {
  ProductBrandItem,
  ProductBrandLocale,
  ProductBrandModuleData,
} from '../types';

const TABLE = 'cic_manufactories';
const PRODUCTS_TABLE = 'cic_products';

const mapCmsBrand = (row: Record<string, unknown>): ProductBrandItem => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  alias: String(row.alias ?? ''),
  ordering: Number(row.ordering ?? 0),
  published: row.published === true,
  usageCount: Number(row.usage_count ?? 0),
  createdTime: row.created_time == null ? null : new Date(String(row.created_time)).toISOString(),
  updatedTime: row.updated_time == null ? null : new Date(String(row.updated_time)).toISOString(),
});

export async function getCmsProductBrands(locale: ProductBrandLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const cols = isEn
    ? `b.id, COALESCE(NULLIF(btrim(b.name_en), ''), b.name) AS name, COALESCE(NULLIF(btrim(b.alias_en), ''), b.alias) AS alias`
    : `b.id, b.name, b.alias`;
  const rows = await sql.unsafe(
    `SELECT ${cols}, b.ordering, b.published, b.created_time, b.updated_time,
       (SELECT count(*)::int FROM ${PRODUCTS_TABLE} p
        WHERE CASE WHEN p.manufactory ~ '^[0-9]+$' THEN p.manufactory::int END=b.id AND p.name NOT ILIKE '[Du lieu da bi xoa%') usage_count
     FROM ${TABLE} b
     WHERE b.name NOT ILIKE '[Du lieu da bi xoa%'
     ORDER BY b.ordering, b.id`,
  );
  return rows.map((row) => mapCmsBrand(row as Record<string, unknown>));
}

export async function getProductBrandModuleData(): Promise<ProductBrandModuleData> {
  const [vi, en] = await Promise.all([getCmsProductBrands('vi'), getCmsProductBrands('en')]);
  return { vi, en };
}

export async function listPublishedProductBrands(locale: ProductBrandLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const cols = isEn
    ? `id, COALESCE(NULLIF(btrim(name_en), ''), name) AS name, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias`
    : `id, name, alias`;
  const rows = await sql.unsafe(
    `SELECT ${cols}, ordering FROM ${TABLE} WHERE published=true ORDER BY ordering, id`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name ?? ''),
    alias: String(row.alias ?? ''),
    ordering: Number(row.ordering ?? 0),
  }));
}
