import type { ServiceViewModel } from '@/features/services/types';
import type { ServiceDetail } from './types';

export function mapServiceViewModelToDetail(
  service: ServiceViewModel,
  locale: 'vi' | 'en',
): ServiceDetail {
  return {
    id: service.id,
    slug: service.slug,
    title: service.title,
    tagline: service.summary,
    shortDesc: service.summary,
    category: locale === 'en' ? 'CIC Consulting Services' : 'Dịch vụ CIC',
    domain: service.domain,
    image: service.image,
    tags: service.tags,
    htmlContent: service.content,
    relatedProductIds: service.relatedProductIds,
    layoutMode: service.layoutMode,
    themeAccent: service.themeAccent,
    cardVisualPreset: service.cardVisualPreset,
    landingConfig: service.landingConfig,
  };
}
