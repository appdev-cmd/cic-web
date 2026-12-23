import {
  getServiceDomainLabel,
  normalizeServiceSearchText,
  resolveServiceDomainKey,
  SERVICE_DOMAINS,
  type ServiceDomainKey,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import type { Locale } from '@/shared/i18n';
import type { ServiceDetail } from '../types';

export type ServiceCategoryKey = 'all' | ServiceDomainKey;

export interface ServiceCategoryOption {
  key: ServiceCategoryKey;
  labelVi: string;
  labelEn: string;
}

export function buildServiceCategoryOptions(
  domains: readonly ServiceDomainOption[] = SERVICE_DOMAINS,
): ServiceCategoryOption[] {
  return [
    { key: 'all', labelVi: 'Tất cả', labelEn: 'All Services' },
    ...domains.map((domain) => ({ ...domain })),
  ];
}

export const SERVICE_CATEGORY_OPTIONS: readonly ServiceCategoryOption[] =
  buildServiceCategoryOptions(SERVICE_DOMAINS);

export const normalizeSearchText = normalizeServiceSearchText;

export function resolveServiceCategoryKey(
  service: ServiceDetail,
  domains?: readonly ServiceDomainOption[],
): Exclude<ServiceCategoryKey, 'all'> {
  return resolveServiceDomainKey(
    {
      categoryKey: service.domain,
      slug: service.slug,
      title: service.title,
      tags: service.tags,
    },
    domains,
  );
}

export function getServiceCategoryLabel(
  key: Exclude<ServiceCategoryKey, 'all'>,
  locale: Locale,
  domains: readonly ServiceDomainOption[] = SERVICE_DOMAINS,
): string {
  return getServiceDomainLabel(key, locale === 'en' ? 'en' : 'vi', domains);
}

export function getCleanServiceTitle(title: string): string {
  return title
    .replace('Dịch Vụ ', '')
    .replace('Toàn Diện của CIC – Bứt Phá Chuyển Đổi Số Ngành Xây Dựng', '')
    .trim();
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function getServiceExcerpt(service: ServiceDetail): string {
  if (service.shortDesc && service.shortDesc.trim().length > 15) {
    return decodeHtmlEntities(service.shortDesc).trim();
  }
  const heroDesc = service.landingConfig?.hero?.description;
  if (heroDesc && heroDesc.trim().length > 15) {
    return decodeHtmlEntities(heroDesc).trim();
  }
  if (service.htmlContent) {
    const cleanText = decodeHtmlEntities(
      service.htmlContent
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' '),
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanText.length > 20) {
      return `${cleanText.slice(0, 160)}...`;
    }
  }
  return decodeHtmlEntities(service.tagline || service.title);
}

export function formatHotlineHref(hotline: string): string {
  const cleaned = hotline.replace(/[^\d+]/g, '');
  return `tel:${cleaned || '02439761381'}`;
}
