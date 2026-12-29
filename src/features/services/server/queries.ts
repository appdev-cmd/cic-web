import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { normalizeExternalProductUrl } from '@/shared/lib/productExternalLink';
import type { Product } from '@/shared/types';
import type { ServiceLocale, ServiceViewModel } from '../types';
import { resolveServiceDomainKey } from '../domain/serviceCatalogContract';
import {
  parseServiceLandingConfig,
  serviceLayoutModeSchema,
  serviceThemeAccentSchema,
  serviceVisualPresetSchema,
} from '../domain/serviceLandingContract';

const projection = (locale: ServiceLocale) =>
  locale === 'en'
    ? `s.id,s.title_en AS title,COALESCE(NULLIF(btrim(s.alias_en),''),s.alias) AS alias,s.alias AS alias_vi,COALESCE(NULLIF(btrim(s.alias_en),''),s.alias) AS alias_en,COALESCE(NULLIF(btrim(s.summary_en),''),NULLIF(btrim(s.summary),''),'') AS summary,COALESCE(NULLIF(btrim(s.content_en),''),NULLIF(btrim(s.content),''),'') AS content,s.tags,s.category_name,s.image,COALESCE(NULLIF(btrim(s.author),''),'') AS author,s.published,s.ordering,COALESCE(NULLIF(btrim(s.seo_title_en),''),s.title_en) AS seo_title,NULLIF(btrim(s.seo_keyword_en),'') AS seo_keyword,NULLIF(btrim(s.seo_description_en),'') AS seo_description,s.layout_mode,s.theme_accent,s.card_visual_preset,COALESCE(NULLIF(btrim(s.landing_config_en),''),NULLIF(btrim(s.landing_config),''),'') AS landing_config_resolved,(SELECT array_agg(product_id ORDER BY ordering,product_id) FROM cic_services_products_rel WHERE service_id=s.id) related_product_ids`
    : `s.id,s.title,s.alias,s.alias AS alias_vi,COALESCE(NULLIF(btrim(s.alias_en),''),s.alias) AS alias_en,s.summary,s.content,s.tags,s.category_name,s.image,COALESCE(NULLIF(btrim(s.author),''),'') AS author,s.published,s.ordering,s.seo_title,s.seo_keyword,s.seo_description,s.layout_mode,s.theme_accent,s.card_visual_preset,COALESCE(NULLIF(btrim(s.landing_config),''),'') AS landing_config_resolved,(SELECT array_agg(product_id ORDER BY ordering,product_id) FROM cic_services_products_rel WHERE service_id=s.id) related_product_ids`;

const mapService = (row: Record<string, unknown>): ServiceViewModel => {
  const title = String(row.title ?? '');
  const slug = String(row.alias ?? '');
  const slugVi = String(row.alias_vi ?? row.alias ?? '');
  const slugEn = String(row.alias_en ?? row.alias ?? '');
  const tags = String(row.tags ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  const layoutModeParsed = serviceLayoutModeSchema.safeParse(String(row.layout_mode ?? 'article').trim());
  const themeAccentParsed = serviceThemeAccentSchema.safeParse(String(row.theme_accent ?? 'orange').trim());
  const visualPresetParsed = serviceVisualPresetSchema.safeParse(String(row.card_visual_preset ?? 'image').trim());
  return {
    id: String(row.id),
    title,
    slug,
    slugVi,
    slugEn,
    summary: String(row.summary ?? ''),
    content: String(row.content ?? ''),
    tags,
    domain: resolveServiceDomainKey({
      categoryKey: String(row.category_name ?? ''),
      slug,
      title,
      tags,
    }),
    image: normalizeMediaUrl(String(row.image ?? '')),
    published: row.published === true || Number(row.published) === 1,
    ordering: Number(row.ordering ?? 0),
    seoTitle: String(row.seo_title ?? ''),
    seoKeywords: String(row.seo_keyword ?? ''),
    seoDescription: String(row.seo_description ?? ''),
    relatedProductIds: Array.isArray(row.related_product_ids) ? row.related_product_ids.map(Number) : [],
    layoutMode: layoutModeParsed.success ? layoutModeParsed.data : 'article',
    themeAccent: themeAccentParsed.success ? themeAccentParsed.data : 'orange',
    cardVisualPreset: visualPresetParsed.success ? visualPresetParsed.data : 'image',
    author: String(row.author ?? ''),
    landingConfig: parseServiceLandingConfig(String(row.landing_config_resolved ?? '')),
  };
};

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

export async function getPublishedServiceBySlug(slug: string, locale: ServiceLocale = 'vi') {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const localeFilter = isEn
    ? `AND NULLIF(btrim(s.title_en), '') IS NOT NULL`
    : `AND NULLIF(btrim(s.title), '') IS NOT NULL`;
  const rows = await sql.unsafe(
    `SELECT ${projection(locale)} FROM cic_services s WHERE s.published=1 ${localeFilter} AND (lower(btrim(s.alias_en))=lower(btrim($1)) OR lower(btrim(s.alias))=lower(btrim($1))) LIMIT 1`,
    [slug]
  );
  return rows[0] ? mapService(rows[0]) : null;
}

export async function getPublishedServiceProducts(locale: ServiceLocale, ids: number[]): Promise<Product[]> {
  if (!ids.length) return [];
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const prodProj = isEn
    ? `id,name_en AS name,COALESCE(NULLIF(btrim(alias_en),''),alias) AS alias,COALESCE(NULLIF(btrim(summary_en),''),'') AS summary,COALESCE(NULLIF(btrim(description_en),''),'') AS description,tags,image,icon,price,manufactory,landing_page`
    : `id,name,alias,summary,description,tags,image,icon,price,manufactory,landing_page`;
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
    landingPage: normalizeExternalProductUrl(row.landing_page) ?? undefined,
  }));
}
