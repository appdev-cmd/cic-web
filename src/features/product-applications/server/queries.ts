import 'server-only';
import { unstable_cache } from 'next/cache';

import { getPostgresClient } from '@/server/db/postgres';
import type {
  ProductApplicationItem,
  ProductApplicationLocale,
  ProductApplicationModuleData,
  PublishedProductApplication,
} from '../types';

const APPLICATION_TABLE = 'cic_application';
const RELATION_TABLE = 'cic_products_applications_rel';

const mapCmsApplication = (row: Record<string, unknown>): ProductApplicationItem => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  alias: String(row.alias ?? ''),
  ordering: Number(row.ordering ?? 0),
  published: row.published === true,
  usageCount: Number(row.usage_count ?? 0),
  createdTime: row.created_time == null ? null : new Date(String(row.created_time)).toISOString(),
  updatedTime: row.updated_time == null ? null : new Date(String(row.updated_time)).toISOString(),
});

export async function getCmsProductApplications(locale: ProductApplicationLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const cols = isEn
    ? `a.id, COALESCE(NULLIF(btrim(a.name_en), ''), a.name) AS name, COALESCE(NULLIF(btrim(a.alias_en), ''), a.alias) AS alias`
    : `a.id, a.name, a.alias`;
  const rows = await sql.unsafe(
    `SELECT ${cols}, a.ordering, a.published, a.created_time, a.updated_time,
       (SELECT count(*)::int FROM ${RELATION_TABLE} r WHERE r.application_id=a.id) usage_count
     FROM ${APPLICATION_TABLE} a
     WHERE nullif(btrim(a.alias),'') IS NOT NULL AND a.name NOT ILIKE '[Du lieu da bi xoa%'
     ORDER BY coalesce(a.updated_time, a.created_time) DESC NULLS LAST, a.id DESC`,
  );
  return rows.map((row) => mapCmsApplication(row as Record<string, unknown>));
}

export async function getProductApplicationModuleData(): Promise<ProductApplicationModuleData> {
  const [vi, en] = await Promise.all([
    getCmsProductApplications('vi'),
    getCmsProductApplications('en'),
  ]);
  return { vi, en };
}

const getCachedPublishedProductApplications = unstable_cache(
  async (locale: ProductApplicationLocale): Promise<PublishedProductApplication[]> => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const cols = isEn
      ? `id, COALESCE(NULLIF(btrim(name_en), ''), name) AS name, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias`
      : `id, name, alias`;
    const rows = await sql.unsafe(
      `SELECT ${cols}, ordering
       FROM ${APPLICATION_TABLE}
       WHERE published=true AND nullif(btrim(alias),'') IS NOT NULL AND name NOT ILIKE '[Du lieu da bi xoa%'
       ORDER BY coalesce(updated_time, created_time) DESC NULLS LAST, ordering, id`,
    );
    return rows.map((row) => ({
      id: String(row.id),
      name: String(row.name ?? ''),
      alias: String(row.alias ?? ''),
      ordering: Number(row.ordering ?? 0),
    }));
  },
  ['public-product-applications-v1'],
  { revalidate: 60, tags: ['public-products'] }
);

export async function listPublishedProductApplications(
  locale: ProductApplicationLocale,
): Promise<readonly PublishedProductApplication[]> {
  return getCachedPublishedProductApplications(locale);
}
