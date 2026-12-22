import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { invalidateProtectedProductDownloadCache } from '@/server/media/protectedProductDownloads';
import type { ProductViewModel } from '../types';
import type { Product } from '@/shared/types';
import {
  extractProductDownloadDocuments,
  toPublicProductDocumentRefs,
  type ProductDownloadDocument,
} from '@/shared/lib/productDownloads';
import { normalizeProductPrice } from '@/shared/lib/productPrice';
import { normalizeExternalProductUrl } from '@/shared/lib/productExternalLink';
import { extractProductVideoUrl, normalizeProductHtml, normalizeProductMediaUrl } from '../mappers';
type ProductReference = Product & { slug: string };
type Row={id:unknown;name:unknown;alias:unknown;summary:unknown;description:unknown;image:unknown;published:unknown;ordering:unknown;category_name?:unknown;landing_page?:unknown};
const map=(r:Row):ProductViewModel=>({id:String(r.id),title:String(r.name??''),slug:String(r.alias??r.id),summary:r.summary==null?(r.description==null?null:String(r.description)):String(r.summary),image:r.image==null?null:String(r.image),category:r.category_name==null?null:String(r.category_name),published:r.published===true,ordering:Number(r.ordering??0),landingPage:normalizeExternalProductUrl(r.landing_page)});
export async function listPublishedProducts(
  options: { categoryAlias?: string; search?: string; locale?: 'vi' | 'en' } | 'vi' | 'en' = {}
) {
  const opts = typeof options === 'string' ? { locale: options } : options;
  const locale = opts.locale === 'en' ? 'en' : 'vi';
  const sql = getPostgresClient();
  const category = opts.categoryAlias?.trim() || null;
  const search = opts.search?.trim() || null;
  const rows =
    locale === 'en'
      ? await sql`
          SELECT p.id,
                 p.name_en AS name,
                 COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) AS alias,
                 NULLIF(btrim(p.summary_en), '') AS summary,
                 NULLIF(btrim(p.description_en), '') AS description,
                 p.image, p.published, p.ordering, p.landing_page,
                 (SELECT string_agg(COALESCE(NULLIF(btrim(c.name_en), ''), c.name), ', ' ORDER BY c.ordering, c.id)
                  FROM cic_products_categories_rel r
                  JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
                  WHERE r.product_id = p.id) AS category_name
          FROM cic_products p
          WHERE p.published = true
            AND COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%'
            AND NULLIF(btrim(p.name_en), '') IS NOT NULL
            AND (NULLIF(btrim(p.summary_en), '') IS NOT NULL OR NULLIF(btrim(p.description_en), '') IS NOT NULL)
            AND (${category}::text IS NULL OR EXISTS(
              SELECT 1 FROM cic_products_categories_rel r
              JOIN cic_products_categories c ON c.id = r.category_id
              WHERE r.product_id = p.id AND c.published = true AND (c.alias_en = ${category} OR c.alias = ${category})
            ))
            AND (${search}::text IS NULL
              OR p.name_en ILIKE '%' || ${search} || '%'
              OR coalesce(p.summary_en, '') ILIKE '%' || ${search} || '%')
          ORDER BY CASE WHEN p.is_hot = true THEN 0 ELSE 1 END ASC,
                   CASE WHEN p.is_hot = true AND coalesce(p.ordering, 0) > 0 THEN p.ordering WHEN coalesce(p.ordering, 0) >= 100 THEN p.ordering ELSE 999999 END ASC,
                   coalesce(p.edited_time, p.created_time) DESC NULLS LAST, p.id DESC
        `
      : await sql`
          SELECT p.id, p.name, p.alias, p.summary, p.description, p.image, p.published, p.ordering, p.landing_page,
                 (SELECT string_agg(c.name, ', ' ORDER BY c.ordering, c.id)
                  FROM cic_products_categories_rel r
                  JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
                  WHERE r.product_id = p.id) AS category_name
          FROM cic_products p
          WHERE p.published = true
            AND NULLIF(btrim(p.name), '') IS NOT NULL
            AND p.name NOT ILIKE '[Du lieu da bi xoa%'
            AND (${category}::text IS NULL OR EXISTS(
              SELECT 1 FROM cic_products_categories_rel r
              JOIN cic_products_categories c ON c.id = r.category_id
              WHERE r.product_id = p.id AND c.published = true AND c.alias = ${category}
            ))
            AND (${search}::text IS NULL OR p.name ILIKE '%' || ${search} || '%' OR coalesce(p.summary, '') ILIKE '%' || ${search} || '%')
          ORDER BY CASE WHEN p.is_hot = true THEN 0 ELSE 1 END ASC,
                   CASE WHEN p.is_hot = true AND coalesce(p.ordering, 0) > 0 THEN p.ordering WHEN coalesce(p.ordering, 0) >= 100 THEN p.ordering ELSE 999999 END ASC,
                   coalesce(p.edited_time, p.created_time) DESC NULLS LAST, p.id DESC
        `;
  return rows.map((r) => map(r as Row));
}
export async function getPublishedProductBySlug(slug:string){const sql=getPostgresClient();const[row]=await sql`SELECT p.id,p.name,p.alias,p.summary,p.description,p.image,p.published,p.ordering,p.landing_page,(SELECT string_agg(c.name,', ' ORDER BY c.ordering,c.id) FROM cic_products_categories_rel r JOIN cic_products_categories c ON c.id=r.category_id AND c.published=true WHERE r.product_id=p.id) category_name FROM cic_products p WHERE p.published=true AND p.name NOT ILIKE '[Du lieu da bi xoa%' AND p.alias=${slug} LIMIT 1`;return row?map(row as Row):null;}

export async function getPublishedProductById(id: number): Promise<{ id: number; alias: string; name: string; landing_page: string | null } | null> {
  const sql = getPostgresClient();
  const [row] = await sql<{ id: number; alias: string; name: string; landing_page: string | null }[]>`
    SELECT id, alias, name, landing_page 
    FROM cic_products 
    WHERE published = true AND id = ${id} 
    LIMIT 1
  `;
  return row ?? null;
}

type ReferenceRow = {
  id: unknown; name: unknown; alias: unknown; price: unknown; summary: unknown; description: unknown;
  image: unknown; icon: unknown; manufactory_name: unknown; application_names: unknown;
  product_type_id?: unknown; product_type_name: unknown; video: unknown; link_video: unknown; feature_details: unknown;
  category_names: unknown;
  tags: unknown;
  landing_page?: unknown;
  seo_title: unknown; seo_description: unknown;
  slides: unknown; related_ids: unknown;
  file_name1: unknown; file_download1: unknown; link_download1: unknown;
  file_name2: unknown; file_download2: unknown; link_download2: unknown;
  file_name3: unknown; file_download3: unknown; link_download3: unknown;
  file_name4: unknown; file_download4: unknown; link_download4: unknown;
  file_name5: unknown; file_download5: unknown; link_download5: unknown;
  file_name6: unknown; file_download6: unknown; link_download6: unknown;
  file_catalogue?: unknown; file_price?: unknown; link_catalogue?: unknown;
  file_driver_name?: unknown; file_driver?: unknown; link_driver?: unknown;
};

function mapReferenceRow(row: ReferenceRow, locale: 'vi' | 'en' = 'vi'): ProductReference {
  const applications = Array.isArray(row.application_names)
    ? row.application_names.map((name) => String(name)).filter(Boolean)
    : [];
  const categories = Array.isArray(row.category_names)
    ? row.category_names.map((name) => String(name)).filter(Boolean)
    : [];

  const documents = toPublicProductDocumentRefs(
    extractProductDownloadDocuments(row as unknown as Record<string, unknown>, locale),
  );

  const fallbackField = locale === 'en' ? 'General' : 'Khác';
  const fallbackUpdating = locale === 'en' ? 'Updating' : 'Đang cập nhật';

  return {
    id: Number(row.id),
    slug: String(row.alias ?? row.id),
    name: String(row.name ?? ''),
    price: normalizeProductPrice(row.price, locale),
    description: String(row.summary ?? row.description ?? ''),
    desc: row.description == null ? undefined : String(row.description),
    field: categories.join(', ') || fallbackField,
    categories,
    brand: String(row.manufactory_name ?? fallbackUpdating),
    app: applications.join(', ') || fallbackUpdating,
    applications,
    tags: String(row.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
    img: normalizeProductMediaUrl(row.image ?? row.icon),
    icon: row.icon == null ? undefined : normalizeProductMediaUrl(row.icon),
    productTypeId: row.product_type_id == null ? undefined : Number(row.product_type_id),
    productType: row.product_type_name == null ? undefined : String(row.product_type_name),
    overviewHtml: row.description == null ? undefined : normalizeProductHtml(row.description),
    featuresHtml: row.feature_details == null ? undefined : normalizeProductHtml(row.feature_details),
    videoUrl: extractProductVideoUrl(row.link_video ?? row.video),
    slides: Array.isArray(row.slides) ? row.slides.map(normalizeProductMediaUrl).filter(Boolean) : undefined,
    relatedProductIds: Array.isArray(row.related_ids) ? row.related_ids.map(Number).filter(Number.isFinite) : [],
    documents,
    landingPage: normalizeExternalProductUrl(row.landing_page) ?? undefined,
    seoTitle: row.seo_title == null ? undefined : String(row.seo_title),
    seoDescription: row.seo_description == null ? undefined : String(row.seo_description),
  };
}

const PRODUCT_CACHE_TTL_MS = 180_000;
const productReferenceCache = new Map<'vi' | 'en', { data: ProductReference[]; expiresAt: number }>();
const singleProductCache = new Map<string, { data: ProductReference | null; expiresAt: number }>();

const PUBLIC_PRODUCTS_CACHE_TAG = 'public-products';

export function invalidateProductCache() {
  productReferenceCache.clear();
  singleProductCache.clear();
  invalidateProtectedProductDownloadCache();
  try {
    revalidateTag(PUBLIC_PRODUCTS_CACHE_TAG, 'max');
    revalidateTag('cms-products', 'max');
    revalidateTag('cms-dashboard', 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

function mapCatalogReferenceRow(row: Partial<ReferenceRow>, locale: 'vi' | 'en' = 'vi'): ProductReference {
  const applications = Array.isArray(row.application_names)
    ? row.application_names.map((name) => String(name)).filter(Boolean)
    : [];
  const categories = Array.isArray(row.category_names)
    ? row.category_names.map((name) => String(name)).filter(Boolean)
    : [];

  const fallbackField = locale === 'en' ? 'General' : 'Khác';
  const fallbackUpdating = locale === 'en' ? 'Updating' : 'Đang cập nhật';
  const rawSummary = String(row.summary ?? row.description ?? '');

  const documents = toPublicProductDocumentRefs(
    extractProductDownloadDocuments(row as unknown as Record<string, unknown>, locale),
  );

  return {
    id: Number(row.id),
    slug: String(row.alias ?? row.id),
    name: String(row.name ?? ''),
    price: normalizeProductPrice(row.price, locale),
    description: rawSummary.length > 300 ? `${rawSummary.slice(0, 300).trim()}...` : rawSummary,
    desc: undefined,
    field: categories.join(', ') || fallbackField,
    categories,
    brand: String(row.manufactory_name ?? fallbackUpdating),
    app: applications.join(', ') || fallbackUpdating,
    applications,
    tags: String(row.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
    img: normalizeProductMediaUrl(row.image ?? row.icon),
    icon: row.icon == null ? undefined : normalizeProductMediaUrl(row.icon),
    productTypeId: row.product_type_id == null ? undefined : Number(row.product_type_id),
    productType: row.product_type_name == null ? undefined : String(row.product_type_name),
    overviewHtml: undefined,
    featuresHtml: undefined,
    videoUrl: extractProductVideoUrl(row.link_video ?? row.video),
    slides: undefined,
    relatedProductIds: Array.isArray(row.related_ids) ? row.related_ids.map(Number).filter(Number.isFinite) : [],
    documents,
    landingPage: normalizeExternalProductUrl(row.landing_page) ?? undefined,
    seoTitle: row.seo_title == null ? undefined : String(row.seo_title),
    seoDescription: row.seo_description == null ? undefined : String(row.seo_description),
  };
}

/** Public DTO shaped for the established React product presentation. Optimized for fast catalog listing with memory caching. */
async function fetchPublishedProductsForReference(locale: 'vi' | 'en' = 'vi'): Promise<ProductReference[]> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const rows = isEn
    ? await sql<ReferenceRow[]>`
        SELECT p.id,
          p.name_en AS name,
          COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) AS alias,
          p.price,
          COALESCE(NULLIF(btrim(p.summary_en), ''), NULLIF(btrim(left(regexp_replace(coalesce(p.description_en, ''), '<[^>]+>', ' ', 'g'), 300)), '')) AS summary,
          p.image, p.icon, p.tags, p.landing_page,
          COALESCE(NULLIF(btrim(p.seo_title_en), ''), p.name_en) AS seo_title,
          NULLIF(btrim(p.seo_description_en), '') AS seo_description,
          COALESCE(NULLIF(btrim(b.name_en), ''), b.name, p.manufactory_name) AS manufactory_name,
          (SELECT array_agg(COALESCE(NULLIF(btrim(a.name_en), ''), a.name) ORDER BY r.ordering, a.ordering, a.id)
           FROM cic_products_applications_rel r
           JOIN cic_application a ON a.id = r.application_id AND a.published = true AND COALESCE(a.name, '') NOT ILIKE '[Du lieu da bi xoa%'
           WHERE r.product_id = p.id) AS application_names,
          COALESCE(NULLIF(btrim(t.name_en), ''), t.name) AS product_type_name, p.types_id AS product_type_id,
          p.video, p.link_video,
          p.file_name1, p.file_download1, p.link_download1, p.file_name2, p.file_download2, p.link_download2,
          p.file_name3, p.file_download3, p.link_download3, p.file_name4, p.file_download4, p.link_download4,
          p.file_name5, p.file_download5, p.link_download5, p.file_name6, p.file_download6, p.link_download6,
          p.file_catalogue, p.file_price, p.link_catalogue, p.file_driver_name, p.file_driver, p.link_driver,
          (SELECT array_agg(r.related_product_id ORDER BY r.ordering, r.related_product_id)
           FROM cic_products_related_rel r
           JOIN cic_products rp ON rp.id = r.related_product_id AND rp.published = true AND COALESCE(rp.name, '') NOT ILIKE '[Du lieu da bi xoa%' AND NULLIF(btrim(rp.name_en), '') IS NOT NULL
           WHERE r.product_id = p.id) AS related_ids,
          (SELECT array_agg(COALESCE(NULLIF(btrim(c.name_en), ''), c.name) ORDER BY c.ordering, c.id)
           FROM cic_products_categories_rel r
           JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
           WHERE r.product_id = p.id) AS category_names
        FROM cic_products p
        LEFT JOIN cic_manufactories b
          ON b.id = CASE WHEN p.manufactory ~ '^[0-9]+$' THEN p.manufactory::int END
          AND b.published = true
        LEFT JOIN cic_products_types t ON t.id = p.types_id AND t.published = true
        WHERE p.published = true
          AND COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%'
          AND NULLIF(btrim(p.name_en), '') IS NOT NULL
          AND (NULLIF(btrim(p.summary_en), '') IS NOT NULL OR NULLIF(btrim(p.description_en), '') IS NOT NULL)
        ORDER BY CASE WHEN p.is_hot = true THEN 0 ELSE 1 END ASC,
                 CASE WHEN p.is_hot = true AND coalesce(p.ordering, 0) > 0 THEN p.ordering WHEN coalesce(p.ordering, 0) >= 100 THEN p.ordering ELSE 999999 END ASC,
                 coalesce(p.edited_time, p.created_time) DESC NULLS LAST, p.id DESC
      `
    : await sql<ReferenceRow[]>`
        SELECT p.id, p.name, p.alias, p.price,
          coalesce(p.summary, left(p.description, 300)) as summary,
          p.image, p.icon, p.tags, p.landing_page, p.seo_title, p.seo_description,
          coalesce(b.name, p.manufactory_name) manufactory_name,
          (SELECT array_agg(a.name ORDER BY r.ordering, a.ordering, a.id)
           FROM cic_products_applications_rel r
           JOIN cic_application a ON a.id = r.application_id AND a.published = true AND COALESCE(a.name, '') NOT ILIKE '[Du lieu da bi xoa%'
           WHERE r.product_id = p.id) application_names,
          t.name product_type_name, p.types_id AS product_type_id, p.video, p.link_video,
          p.file_name1, p.file_download1, p.link_download1, p.file_name2, p.file_download2, p.link_download2,
          p.file_name3, p.file_download3, p.link_download3, p.file_name4, p.file_download4, p.link_download4,
          p.file_name5, p.file_download5, p.link_download5, p.file_name6, p.file_download6, p.link_download6,
          p.file_catalogue, p.file_price, p.link_catalogue, p.file_driver_name, p.file_driver, p.link_driver,
          (SELECT array_agg(r.related_product_id ORDER BY r.ordering, r.related_product_id)
           FROM cic_products_related_rel r
           JOIN cic_products rp ON rp.id = r.related_product_id AND rp.published = true AND NULLIF(btrim(rp.name), '') IS NOT NULL AND rp.name NOT ILIKE '[Du lieu da bi xoa%'
           WHERE r.product_id = p.id) related_ids,
          (SELECT array_agg(c.name ORDER BY c.ordering, c.id)
           FROM cic_products_categories_rel r
           JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
           WHERE r.product_id = p.id) category_names
        FROM cic_products p
        LEFT JOIN cic_manufactories b
          ON b.id = CASE WHEN p.manufactory ~ '^[0-9]+$' THEN p.manufactory::int END
          AND b.published = true
        LEFT JOIN cic_products_types t ON t.id = p.types_id AND t.published = true
        WHERE p.published = true
          AND NULLIF(btrim(p.name), '') IS NOT NULL
          AND p.name NOT ILIKE '[Du lieu da bi xoa%'
        ORDER BY CASE WHEN p.is_hot = true THEN 0 ELSE 1 END ASC,
                 CASE WHEN p.is_hot = true AND coalesce(p.ordering, 0) > 0 THEN p.ordering WHEN coalesce(p.ordering, 0) >= 100 THEN p.ordering ELSE 999999 END ASC,
                 coalesce(p.edited_time, p.created_time) DESC NULLS LAST, p.id DESC
      `;
  const data = rows.map((r) => mapCatalogReferenceRow(r, locale));
  productReferenceCache.set(locale, { data, expiresAt: Date.now() + PRODUCT_CACHE_TTL_MS });
  return data;
}

const getCachedPublishedProductsForReference = unstable_cache(
  async (locale: 'vi' | 'en') => fetchPublishedProductsForReference(locale),
  ['public-products-reference-v5'],
  { revalidate: 60, tags: [PUBLIC_PRODUCTS_CACHE_TAG] }
);

export interface PublicProductDownloadsRecord {
  productId: number;
  productName: string;
  productSlug: string;
  documents: ProductDownloadDocument[];
}

export async function getPublicProductDownloadsById(
  productId: number,
  locale: 'vi' | 'en' = 'vi',
): Promise<PublicProductDownloadsRecord | null> {
  if (!Number.isInteger(productId) || productId <= 0) return null;
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const rows = await sql<Record<string, unknown>[]>`
    SELECT id,
      ${isEn ? sql`COALESCE(NULLIF(btrim(name_en), ''), name)` : sql`name`} AS name,
      ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
      file_name1, file_download1, link_download1,
      file_name2, file_download2, link_download2,
      file_name3, file_download3, link_download3,
      file_name4, file_download4, link_download4,
      file_name5, file_download5, link_download5,
      file_name6, file_download6, link_download6,
      file_catalogue, file_price, link_catalogue,
      file_driver_name, file_driver, link_driver
    FROM cic_products
    WHERE id = ${productId}
      AND published = true
      AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  return {
    productId: Number(row.id),
    productName: String(row.name ?? ''),
    productSlug: String(row.alias ?? row.id),
    documents: extractProductDownloadDocuments(row, locale),
  };
}

/** Public DTO shaped for the established React product presentation. Cached in Vercel Data Cache (60s + tag invalidation). */
export async function listPublishedProductsForReference(locale: 'vi' | 'en' = 'vi'): Promise<ProductReference[]> {
  return getCachedPublishedProductsForReference(locale);
}

/** Direct query single published product by alias/slug for instant performance with full HTML content */
export async function getPublishedProductBySlugForReference(slug: string, locale: 'vi' | 'en' = 'vi'): Promise<ProductReference | null> {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed).trim();
  } catch {
    decoded = trimmed;
  }

  const cacheKey = `${locale}:${decoded}`;
  const cached = singleProductCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const rows = isEn
    ? await sql<ReferenceRow[]>`
        SELECT p.id,
          p.name_en AS name,
          COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) AS alias,
          p.price,
          NULLIF(btrim(p.summary_en), '') AS summary,
          NULLIF(btrim(p.description_en), '') AS description,
          p.image, p.icon, p.tags, p.landing_page,
          COALESCE(NULLIF(btrim(p.seo_title_en), ''), p.name_en) AS seo_title,
          NULLIF(btrim(p.seo_description_en), '') AS seo_description,
          COALESCE(NULLIF(btrim(b.name_en), ''), b.name, p.manufactory_name) AS manufactory_name,
          (SELECT array_agg(COALESCE(NULLIF(btrim(a.name_en), ''), a.name) ORDER BY r.ordering, a.ordering, a.id)
           FROM cic_products_applications_rel r
           JOIN cic_application a ON a.id = r.application_id AND a.published = true
           WHERE r.product_id = p.id) AS application_names,
          COALESCE(NULLIF(btrim(t.name_en), ''), t.name) AS product_type_name, p.types_id AS product_type_id,
          p.video, p.link_video,
          NULLIF(btrim(p.feature_details_en), '') AS feature_details,
          p.file_name1, p.file_download1, p.link_download1, p.file_name2, p.file_download2, p.link_download2,
          p.file_name3, p.file_download3, p.link_download3, p.file_name4, p.file_download4, p.link_download4,
          p.file_name5, p.file_download5, p.link_download5, p.file_name6, p.file_download6, p.link_download6,
          p.file_catalogue, p.file_price, p.link_catalogue, p.file_driver_name, p.file_driver, p.link_driver,
          (SELECT array_agg(i.image ORDER BY i.ordering, i.id) FROM cic_products_images i WHERE i.record_id = p.id AND i.image IS NOT NULL AND btrim(i.image) <> '') AS slides,
          (SELECT array_agg(r.related_product_id ORDER BY r.ordering, r.related_product_id) FROM cic_products_related_rel r JOIN cic_products rp ON rp.id = r.related_product_id AND rp.published = true AND NULLIF(btrim(rp.name_en), '') IS NOT NULL WHERE r.product_id = p.id) AS related_ids,
          (SELECT array_agg(COALESCE(NULLIF(btrim(c.name_en), ''), c.name) ORDER BY c.ordering, c.id)
           FROM cic_products_categories_rel r
           JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
           WHERE r.product_id = p.id) AS category_names
        FROM cic_products p
        LEFT JOIN cic_manufactories b
          ON b.id = CASE WHEN p.manufactory ~ '^[0-9]+$' THEN p.manufactory::int END
          AND b.published = true
        LEFT JOIN cic_products_types t ON t.id = p.types_id AND t.published = true
        WHERE p.published = true
          AND COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%'
          AND NULLIF(btrim(p.name_en), '') IS NOT NULL
          AND (
            lower(btrim(p.alias_en)) = lower(btrim(${trimmed}))
            OR lower(btrim(p.alias_en)) = lower(btrim(${decoded}))
            OR lower(btrim(p.alias)) = lower(btrim(${trimmed}))
            OR lower(btrim(p.alias)) = lower(btrim(${decoded}))
            OR p.id::text = ${trimmed}
            OR p.id::text = ${decoded}
          )
        LIMIT 1
      `
    : await sql<ReferenceRow[]>`
        SELECT p.id, p.name, p.alias, p.price, p.summary, p.description, p.image, p.icon, p.tags, p.landing_page, p.seo_title, p.seo_description,
          coalesce(b.name, p.manufactory_name) manufactory_name,
          (SELECT array_agg(a.name ORDER BY r.ordering, a.ordering, a.id)
           FROM cic_products_applications_rel r
           JOIN cic_application a ON a.id = r.application_id AND a.published = true
           WHERE r.product_id = p.id) application_names,
          t.name product_type_name, p.types_id AS product_type_id, p.video, p.link_video, p.feature_details,
          p.file_name1, p.file_download1, p.link_download1, p.file_name2, p.file_download2, p.link_download2,
          p.file_name3, p.file_download3, p.link_download3, p.file_name4, p.file_download4, p.link_download4,
          p.file_name5, p.file_download5, p.link_download5, p.file_name6, p.file_download6, p.link_download6,
          p.file_catalogue, p.file_price, p.link_catalogue, p.file_driver_name, p.file_driver, p.link_driver,
          (SELECT array_agg(i.image ORDER BY i.ordering, i.id) FROM cic_products_images i WHERE i.record_id = p.id AND i.image IS NOT NULL AND btrim(i.image) <> '') slides,
          (SELECT array_agg(r.related_product_id ORDER BY r.ordering, r.related_product_id) FROM cic_products_related_rel r JOIN cic_products rp ON rp.id = r.related_product_id AND rp.published = true AND NULLIF(btrim(rp.name), '') IS NOT NULL WHERE r.product_id = p.id) related_ids,
          (SELECT array_agg(c.name ORDER BY c.ordering, c.id)
           FROM cic_products_categories_rel r
           JOIN cic_products_categories c ON c.id = r.category_id AND c.published = true
           WHERE r.product_id = p.id) category_names
        FROM cic_products p
        LEFT JOIN cic_manufactories b
          ON b.id = CASE WHEN p.manufactory ~ '^[0-9]+$' THEN p.manufactory::int END
          AND b.published = true
        LEFT JOIN cic_products_types t ON t.id = p.types_id AND t.published = true
        WHERE p.published = true
          AND NULLIF(btrim(p.name), '') IS NOT NULL
          AND p.name NOT ILIKE '[Du lieu da bi xoa%'
          AND (
            lower(btrim(p.alias)) = lower(btrim(${trimmed}))
            OR lower(btrim(p.alias)) = lower(btrim(${decoded}))
            OR lower(btrim(p.alias_en)) = lower(btrim(${trimmed}))
            OR lower(btrim(p.alias_en)) = lower(btrim(${decoded}))
            OR p.id::text = ${trimmed}
            OR p.id::text = ${decoded}
          )
        LIMIT 1
      `;
  const data = rows[0] ? mapReferenceRow(rows[0], locale) : null;
  singleProductCache.set(cacheKey, { data, expiresAt: Date.now() + PRODUCT_CACHE_TTL_MS });
  return data;
}
