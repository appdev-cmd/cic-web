import type {
  CmsProductListItem,
  EditorialStatus,
  ProductBrand,
  ProductItem,
} from './types';
import type { DuplicateConfig } from './ProductDuplicateModal';

const toNullableId = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const toIdArray = (arr: unknown): number[] => {
  if (!Array.isArray(arr)) {
    if (typeof arr === 'string' || typeof arr === 'number') {
      const n = Number(arr);
      return Number.isInteger(n) && n > 0 ? [n] : [];
    }
    return [];
  }
  return arr.map(Number).filter((n) => Number.isInteger(n) && n > 0);
};

const normalizeStr = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(String).join(', ');
  if (v === null || v === undefined) return '';
  return String(v);
};

export function normalizeInitialProductsList(
  items: CmsProductListItem[] = []
): CmsProductListItem[] {
  return items.map((item) => ({
    ...item,
    name: item.name || item.title || '',
    code: item.code || item.sku || '',
    price_old: (item.price_old || item.price || 'Liên hệ').trim() || 'Liên hệ',
    types: item.types || item.product_type || '',
    manufactory: item.manufactory || item.brand_id || '',
    category_ids:
      item.category_ids && item.category_ids.length > 0
        ? item.category_ids
        : item.category_id
        ? [item.category_id]
        : [],
    application: item.application || item.application_areas || [],
    editorial_status: item.editorial_status === 'published' ? 'published' : 'draft',
  }));
}

export const toProductInput = (product: Partial<ProductItem>, published: boolean) => ({
  name: normalizeStr(product.name || product.title),
  alias: normalizeStr(product.alias),
  code: normalizeStr(product.code || product.sku),
  other_languages1: normalizeStr(product.other_languages1),
  summary: normalizeStr(product.summary || product.short_description),
  description: normalizeStr(product.description || product.content_html),
  feature_details: normalizeStr(product.feature_details),
  video: normalizeStr(product.video || product.video_url),
  tawk_to: normalizeStr(product.tawk_to),
  image: normalizeStr(product.image),
  icon: normalizeStr(product.icon),
  gallery: Array.isArray(product.gallery)
    ? product.gallery.map((url) => String(url ?? '').trim()).filter(Boolean)
    : undefined,
  price: normalizeStr(product.price || product.price_old).trim() || 'Liên hệ',
  tags: (Array.isArray(product.tags) ? product.tags : [])
    .map(String)
    .map((t) => t.trim())
    .filter(Boolean),
  landing_page: normalizeStr(product.landing_page),
  seo_title: normalizeStr(product.seo_title || product.meta_title),
  seo_keyword: normalizeStr(product.seo_keyword || product.meta_keywords),
  seo_description: normalizeStr(product.seo_description || product.meta_description),
  name_en: normalizeStr(product.name_en),
  alias_en: normalizeStr(product.alias_en),
  summary_en: normalizeStr(product.summary_en),
  description_en: normalizeStr(product.description_en),
  feature_details_en: normalizeStr(product.feature_details_en),
  seo_title_en: normalizeStr(product.seo_title_en),
  seo_keyword_en: normalizeStr(product.seo_keyword_en),
  seo_description_en: normalizeStr(product.seo_description_en),
  file_catalogue: normalizeStr(product.file_catalogue),
  file_price: normalizeStr(product.file_price),
  link_catalogue: normalizeStr(product.link_catalogue),
  file_driver_name: normalizeStr(product.file_driver_name),
  file_driver: normalizeStr(product.file_driver),
  link_driver: normalizeStr(product.link_driver),
  downloads: Array.from({ length: 6 }, (_, index) => ({
    name: normalizeStr(product[`file_name${index + 1}` as keyof ProductItem]),
    file: normalizeStr(product[`file_download${index + 1}` as keyof ProductItem]),
    link: normalizeStr(product[`link_download${index + 1}` as keyof ProductItem]),
  })),
  categoryIds: toIdArray(
    product.category_ids || (product.category_id ? [product.category_id] : [])
  ),
  applicationIds: toIdArray(product.application || product.application_areas),
  relatedProductIds: toIdArray(product.products_relates),
  manufactoryId: toNullableId(product.manufactory || product.brand_id),
  typeId: toNullableId(product.types || product.product_type),
  published,
  is_hot: Boolean(product.is_hot),
  teamview: Boolean(product.teamview),
  ordering: Number(product.ordering || 0),
});

export function buildUpdatedListProduct(
  existing: CmsProductListItem,
  productData: Partial<ProductItem>,
  editorialStatus: EditorialStatus,
  now: string
): CmsProductListItem {
  const prodName = productData.name || productData.title || 'Sản phẩm mới';
  return {
    ...existing,
    ...productData,
    name: prodName,
    title: prodName,
    code: productData.code || productData.sku || existing.code || existing.sku,
    sku: productData.code || productData.sku || existing.sku,
    price_old:
      (productData.price_old || productData.price || existing.price_old || existing.price || 'Liên hệ').trim() ||
      'Liên hệ',
    price:
      (productData.price_old || productData.price || existing.price || 'Liên hệ').trim() || 'Liên hệ',
    types: productData.types || productData.product_type || existing.types || existing.product_type,
    product_type: productData.types || productData.product_type || existing.product_type,
    manufactory:
      productData.manufactory || productData.brand_id || existing.manufactory || existing.brand_id,
    brand_id: productData.manufactory || productData.brand_id || existing.brand_id,
    category_ids: productData.category_ids || existing.category_ids,
    application: productData.application || productData.application_areas || existing.application,
    summary: productData.summary ?? productData.short_description ?? existing.summary,
    short_description:
      productData.summary ?? productData.short_description ?? existing.short_description,
    editorial_status: editorialStatus,
    published: editorialStatus === 'published',
    updated_time: now,
  };
}

export function buildCreatedProductItem(
  productData: Partial<ProductItem>,
  brands: ProductBrand[],
  editorialStatus: EditorialStatus,
  now: string
): ProductItem {
  const prodName = productData.name || productData.title || 'Sản phẩm mới';
  return {
    id: `prod_${Date.now()}`,
    name: prodName,
    title: prodName,
    code: productData.code || productData.sku || `SP-${Date.now()}`,
    sku: productData.code || productData.sku || `SP-${Date.now()}`,
    alias: productData.alias || '',
    other_languages1: productData.other_languages1 || '',
    manufactory: productData.manufactory || productData.brand_id || '',
    brand_id: productData.manufactory || productData.brand_id || '',
    brand_name:
      brands.find((b) => b.id === (productData.manufactory || productData.brand_id))?.name || '',
    types: productData.types || productData.product_type || '',
    product_type: productData.types || productData.product_type || '',
    category_ids:
      productData.category_ids || (productData.category_id ? [productData.category_id] : []),
    category_id: productData.category_ids?.[0] || productData.category_id || '',
    application: productData.application || productData.application_areas || [],
    application_areas: productData.application || productData.application_areas || [],
    products_relates: productData.products_relates || [],
    summary: productData.summary || productData.short_description || '',
    short_description: productData.summary || productData.short_description || '',
    description: productData.description || productData.content_html || '',
    content_html: productData.description || productData.content_html || '',
    feature_details: productData.feature_details || '',
    video: productData.video || productData.video_url || '',
    tawk_to: productData.tawk_to || '',
    tags: productData.tags || [],
    price_old: (productData.price_old || productData.price || 'Liên hệ').trim() || 'Liên hệ',
    price: (productData.price_old || productData.price || 'Liên hệ').trim() || 'Liên hệ',
    currency: productData.currency || 'VND',
    unit: productData.unit || '',
    origin: productData.origin || '',
    warranty: productData.warranty || '',
    availability_signal: productData.availability_signal || 'contact',
    image: productData.image || '',
    icon: productData.icon || '',
    gallery: productData.gallery || [],
    documents: productData.documents || [],
    is_hot: productData.is_hot || false,
    teamview: productData.teamview || false,
    ordering: productData.ordering || 1,
    landing_page: productData.landing_page || '',
    seo_title: productData.seo_title || productData.meta_title || '',
    meta_title: productData.seo_title || productData.meta_title || '',
    seo_keyword: productData.seo_keyword || productData.meta_keywords || '',
    meta_keywords: productData.seo_keyword || productData.meta_keywords || '',
    seo_description: productData.seo_description || productData.meta_description || '',
    meta_description: productData.seo_description || productData.meta_description || '',
    canonical_url: productData.canonical_url || '',
    file_catalogue: productData.file_catalogue || '',
    file_price: productData.file_price || '',
    link_catalogue: productData.link_catalogue || '',
    file_driver_name: productData.file_driver_name || '',
    file_driver: productData.file_driver || '',
    link_driver: productData.link_driver || '',
    owner_id: productData.owner_id || '',
    owner_name: productData.owner_name || '',
    inquiry_routing: productData.inquiry_routing || '',
    editorial_status: editorialStatus,
    catalog_status: 'active',
    published: editorialStatus === 'published',
    site_placement: ['catalog_grid'],
    completeness_score: 85,
    created_time: now,
    updated_time: now,
    published_time: editorialStatus === 'published' ? now : undefined,
    ...productData,
  };
}

export function buildDuplicatedProductItem(
  source: ProductItem,
  config: DuplicateConfig
): ProductItem {
  const sourceName = source.name || source.title;
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  return {
    ...source,
    id: `prod_${Date.now()}`,
    name: `${sourceName} (Bản sao)`,
    title: `${sourceName} (Bản sao)`,
    code: `${source.code || source.sku}${config.newSkuSuffix}`,
    sku: `${source.sku || source.code}${config.newSkuSuffix}`,
    alias: `${source.alias}-copy`,
    editorial_status: 'draft',
    published: false,
    created_time: now,
    updated_time: now,
  };
}
