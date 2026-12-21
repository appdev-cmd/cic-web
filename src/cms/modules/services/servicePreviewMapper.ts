import { parseServiceLandingConfig } from '@/features/services/domain/serviceLandingContract';
import type { Product } from '@/shared/types';
import { normalizeMediaUrl } from '@/shared/lib/rich-text-normalize';
import type { ServiceDetail } from '@/web/features/services/types';
import type { ServicesModuleData } from '../../data/EditorialContentDataSource';
import type { ServiceItem } from './types';

export interface ServicePreviewContext {
  previewService: ServiceDetail;
  services: ServiceDetail[];
  products: Product[];
}

export function mapCmsServiceToPreviewDetail(service: ServiceItem): ServiceDetail {
  const relatedProductIds = (service.related_product_ids ?? [])
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);

  return {
    id: String(service.id),
    slug: service.slug,
    title: service.title,
    tagline: service.summary,
    shortDesc: service.summary,
    category: 'Dịch vụ CIC',
    image: normalizeMediaUrl(service.thumbnail_url),
    htmlContent: service.description,
    relatedProductIds,
    layoutMode: service.layout_mode ?? 'article',
    themeAccent: service.theme_accent ?? 'orange',
    cardVisualPreset: service.card_visual_preset ?? 'image',
    landingConfig: parseServiceLandingConfig(service.landing_config || service.landing_config_en),
  };
}

export function mapProductOptionToPreviewProduct(
  option: NonNullable<ServicesModuleData['productOptions']>[number],
): Product | null {
  const numericId = Number(option.id);
  if (!Number.isFinite(numericId) || numericId <= 0) return null;

  return {
    id: numericId,
    name: option.label,
    price: 'Liên hệ',
    description: '',
    desc: '',
    field: '',
    brand: '',
    app: '',
    img: normalizeMediaUrl(option.image),
  };
}

export function buildServicePreviewContext(
  service: ServiceItem,
  allServices: readonly ServiceItem[] = [],
  productOptions: readonly NonNullable<ServicesModuleData['productOptions']>[number][] = [],
): ServicePreviewContext {
  const previewService = mapCmsServiceToPreviewDetail(service);
  const otherServices = allServices
    .filter((item) => item.id !== service.id && !item.is_deleted && item.editorial_status === 'published')
    .map(mapCmsServiceToPreviewDetail);

  const products = productOptions
    .filter((opt) => opt.published !== false)
    .map(mapProductOptionToPreviewProduct)
    .filter((item): item is Product => item !== null);

  return {
    previewService,
    services: [previewService, ...otherServices],
    products,
  };
}
