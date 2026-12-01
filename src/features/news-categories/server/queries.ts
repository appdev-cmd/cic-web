import 'server-only';
import { unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { NewsCategoryItem, NewsCategoryLocale, NewsCategoryModuleData, PublicNewsCategory } from '../types';

const iso = (value: unknown) => (value == null ? null : new Date(String(value)).toISOString());
const media = (value: unknown) => (value == null ? null : normalizeMediaUrl(String(value)));
const rawMedia = (value: unknown) => (value == null ? null : String(value));
const mapCms = (row: Record<string, unknown>): NewsCategoryItem => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  title: row.title == null ? null : String(row.title),
  alias: String(row.alias ?? ''),
  summary: row.summary == null ? null : String(row.summary),
  parentId: row.parent_id == null ? null : String(row.parent_id),
  parentName: row.parent_name == null ? null : String(row.parent_name),
  level: Number(row.level ?? 0),
  ordering: Number(row.ordering ?? 0),
  image: rawMedia(row.image),
  published: row.published === true,
  showInHomepage: row.show_in_homepage === true,
  seoTitle: row.seo_title == null ? null : String(row.seo_title),
  seoKeyword: row.seo_keyword == null ? null : String(row.seo_keyword),
  seoDescription: row.seo_description == null ? null : String(row.seo_description),
  usageCount: Number(row.usage_count ?? 0),
  childCount: Number(row.child_count ?? 0),
  createdTime: iso(row.created_time),
  updatedTime: iso(row.updated_time),
});

export async function getCmsNewsCategories(locale: NewsCategoryLocale): Promise<NewsCategoryItem[]> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const projection = isEn
    ? `c.id,COALESCE(NULLIF(btrim(c.name_en),''),c.name) AS name,COALESCE(NULLIF(btrim(c.name_en),''),c.title) AS title,COALESCE(NULLIF(btrim(c.alias_en),''),c.alias) AS alias,COALESCE(NULLIF(btrim(c.summary_en),''),c.summary) AS summary,c.parent_id,COALESCE(NULLIF(btrim(p.name_en),''),p.name) AS parent_name,c.level,c.ordering,c.image,c.published,c.show_in_homepage,COALESCE(NULLIF(btrim(c.seo_title_en),''),c.seo_title) AS seo_title,COALESCE(NULLIF(btrim(c.seo_keyword_en),''),c.seo_keyword) AS seo_keyword,COALESCE(NULLIF(btrim(c.seo_description_en),''),c.seo_description) AS seo_description,c.created_time,c.updated_time`
    : `c.id,c.name,c.title,c.alias,c.summary,c.parent_id,p.name AS parent_name,c.level,c.ordering,c.image,c.published,c.show_in_homepage,c.seo_title,c.seo_keyword,c.seo_description,c.created_time,c.updated_time`;
  const rows = await sql.unsafe(
    `SELECT ${projection},(SELECT count(*)::int FROM cic_news n WHERE n.category_id=c.id) usage_count,(SELECT count(*)::int FROM cic_news_categories ch WHERE ch.parent_id=c.id) child_count FROM cic_news_categories c LEFT JOIN cic_news_categories p ON p.id=c.parent_id WHERE c.name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY coalesce(c.updated_time, c.created_time) DESC NULLS LAST, c.ordering, c.id`
  );
  return rows.map((row) => mapCms(row as Record<string, unknown>));
}

export async function getNewsCategoryModuleData(): Promise<NewsCategoryModuleData> {
  const [vi, en] = await Promise.all([getCmsNewsCategories('vi'), getCmsNewsCategories('en')]);
  return { vi, en };
}

const getCachedPublishedNewsCategories = unstable_cache(
  async (locale: NewsCategoryLocale): Promise<PublicNewsCategory[]> => {
    const sql = getPostgresClient();
    const isEn = locale === 'en';
    const projection = isEn
      ? `id,COALESCE(NULLIF(btrim(name_en),''),name) AS name,COALESCE(NULLIF(btrim(name_en),''),title) AS title,COALESCE(NULLIF(btrim(alias_en),''),alias) AS alias,parent_id,ordering,image,COALESCE(NULLIF(btrim(summary_en),''),summary) AS summary,COALESCE(NULLIF(btrim(seo_title_en),''),seo_title) AS seo_title,COALESCE(NULLIF(btrim(seo_description_en),''),seo_description) AS seo_description`
      : `id,name,title,alias,parent_id,ordering,image,summary,seo_title,seo_description`;
    const rows = await sql.unsafe(
      `SELECT ${projection} FROM cic_news_categories WHERE published=true AND nullif(btrim(alias),'') IS NOT NULL ORDER BY ordering,id`
    );
    return rows.map((row) => ({
      id: String(row.id),
      name: String(row.name ?? ''),
      title: row.title == null ? null : String(row.title),
      alias: String(row.alias),
      parentId: row.parent_id == null ? null : String(row.parent_id),
      ordering: Number(row.ordering ?? 0),
      image: media(row.image),
      summary: row.summary == null ? null : String(row.summary),
      seoTitle: row.seo_title == null ? null : String(row.seo_title),
      seoDescription: row.seo_description == null ? null : String(row.seo_description),
    }));
  },
  ['public-news-categories-v1'],
  { revalidate: 60, tags: ['public-news'] }
);

export async function listPublishedNewsCategories(locale: NewsCategoryLocale = 'vi'): Promise<PublicNewsCategory[]> {
  return getCachedPublishedNewsCategories(locale);
}
