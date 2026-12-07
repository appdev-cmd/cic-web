import type { Product } from '@/shared/types';
import {
  extractProductVideoUrl,
  normalizeProductHtml,
  normalizeProductMediaUrl,
} from '@/features/products/mappers';
import type { MasterApplicationItem, MasterProductTypeItem } from '../product_settings/types';
import type { CmsProductListItem, ProductCategory, ProductItem } from './types';

export interface ProductPreviewLookup {
  categories: readonly ProductCategory[];
  brands?: readonly { id: string; name: string }[];
  applications?: readonly MasterApplicationItem[];
  productTypes?: readonly MasterProductTypeItem[];
}

export interface ProductPreviewContext {
  previewProduct: Product;
  products: Product[];
}

function toNumericProductId(rawId: string | number | undefined, fallback = 900000): number {
  const digits = String(rawId ?? '').replace(/\D/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function buildDocuments(product: ProductItem): { name: string; url: string }[] {
  const documents: { name: string; url: string }[] = [];
  const catalogueUrl = String(product.link_catalogue || product.file_price || '').trim();
  if (catalogueUrl) {
    documents.push({
      name: String(product.file_catalogue || '').trim() || 'Báo giá & Catalogue',
      url: catalogueUrl,
    });
  }
  const driverUrl = String(product.link_driver || product.file_driver || '').trim();
  if (driverUrl) {
    documents.push({
      name: String(product.file_driver_name || '').trim() || 'Bộ cài Driver / Khóa cứng',
      url: driverUrl,
    });
  }
  Array.from({ length: 6 }, (_, index) => {
    const position = index + 1;
    const name = String(product[`file_name${position}` as keyof ProductItem] || '');
    const url = String(
      product[`link_download${position}` as keyof ProductItem] ||
        product[`file_download${position}` as keyof ProductItem] ||
        '',
    );
    if (url) documents.push({ name: name || `Tài liệu ${position}`, url });
  });
  return documents;
}

function mapCatalogItemToPublicProduct(
  item: CmsProductListItem,
  lookup: ProductPreviewLookup,
): Product {
  const categoryIds = item.category_ids?.length
    ? item.category_ids
    : item.category_id
      ? [item.category_id]
      : [];
  const categories = categoryIds
    .map((id) => lookup.categories.find((cat) => String(cat.id) === String(id))?.name)
    .filter(Boolean) as string[];
  const field = categories[0] || 'Sản phẩm CIC';
  const brand =
    lookup.brands?.find((b) => String(b.id) === String(item.manufactory || item.brand_id))?.name ||
    item.brand_name ||
    '';
  const applicationIds = item.application?.length ? item.application : item.application_areas ?? [];
  const applications = applicationIds
    .map((id) => lookup.applications?.find((a) => String(a.id) === String(id))?.name)
    .filter(Boolean) as string[];
  const productType =
    lookup.productTypes?.find((pt) => String(pt.id) === String(item.types || item.product_type))
      ?.name || '';

  return {
    id: toNumericProductId(item.id),
    name: item.name || item.title,
    price: item.price || item.price_old || 'Liên hệ',
    description: item.summary || item.short_description || '',
    desc: item.summary || item.short_description || '',
    field,
    categories,
    brand,
    app: applications.join(', ') || field,
    applications,
    tags: item.tags,
    img: normalizeProductMediaUrl(item.image),
    productType,
  };
}

export function buildProductPreviewContext(
  product: ProductItem,
  allProducts: readonly CmsProductListItem[] = [],
  lookup: ProductPreviewLookup,
): ProductPreviewContext {
  const categoryIds = product.category_ids?.length
    ? product.category_ids
    : product.category_id
      ? [product.category_id]
      : [];
  const categories = categoryIds
    .map((id) => lookup.categories.find((item) => String(item.id) === String(id))?.name)
    .filter(Boolean) as string[];
  const field = categories[0] || 'Sản phẩm CIC';
  const applicationNames = (product.application || product.application_areas || [])
    .map((id) => lookup.applications?.find((item) => String(item.id) === String(id))?.name)
    .filter(Boolean) as string[];
  const brand =
    lookup.brands?.find((item) => String(item.id) === String(product.manufactory || product.brand_id))
      ?.name ||
    product.brand_name ||
    '';
  const productType =
    lookup.productTypes?.find(
      (item) => String(item.id) === String(product.types || product.product_type),
    )?.name || '';

  const numericId = toNumericProductId(product.id);
  const relatedProductIds = (product.products_relates ?? [])
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);

  const previewProduct: Product = {
    id: numericId,
    name: product.name || product.title || 'Sản phẩm mới (Bản xem trước)',
    price: product.price || product.price_old || 'Liên hệ',
    description: product.summary || product.short_description || '',
    desc: product.description || product.content_html || '',
    field,
    categories,
    brand,
    app: applicationNames.join(', ') || field,
    applications: applicationNames,
    img: normalizeProductMediaUrl(product.image),
    productType,
    slides: (product.gallery?.length ? product.gallery : product.image ? [product.image] : [])
      .map(normalizeProductMediaUrl)
      .filter(Boolean),
    overviewHtml: normalizeProductHtml(product.description || product.content_html),
    featuresHtml: normalizeProductHtml(product.feature_details),
    videoUrl: extractProductVideoUrl(product.video || product.video_url),
    documents: buildDocuments(product),
    relatedProductIds,
  };

  const relatedOrder = new Map(relatedProductIds.map((id, idx) => [id, idx]));
  const otherPublished = allProducts
    .filter((item) => {
      if (item.editorial_status !== 'published' || item.published === false) return false;
      if (item.name?.includes('[Du lieu da bi xoa') || item.title?.includes('[Du lieu da bi xoa')) {
        return false;
      }
      return toNumericProductId(item.id, -1) !== numericId;
    })
    .map((item) => mapCatalogItemToPublicProduct(item, lookup));

  // Keep explicitly linked related products ahead of category peers in exact CMS selection order
  const prioritized = [
    ...otherPublished
      .filter((item) => relatedOrder.has(item.id))
      .sort((a, b) => (relatedOrder.get(a.id) ?? 0) - (relatedOrder.get(b.id) ?? 0)),
    ...otherPublished.filter((item) => !relatedOrder.has(item.id)),
  ];

  return {
    previewProduct,
    products: [previewProduct, ...prioritized],
  };
}
