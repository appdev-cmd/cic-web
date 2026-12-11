import type { Locale } from '@/shared/i18n';
import type { ServiceDetail } from '../types';

export type ServiceCategoryKey = 'all' | 'construction_bim' | 'digital' | 'sustainability';

export interface ServiceCategoryOption {
  key: ServiceCategoryKey;
  labelVi: string;
  labelEn: string;
}

export const SERVICE_CATEGORY_OPTIONS: readonly ServiceCategoryOption[] = [
  { key: 'all', labelVi: 'Tất cả', labelEn: 'All Services' },
  { key: 'construction_bim', labelVi: 'Xây dựng & BIM', labelEn: 'Construction & BIM' },
  { key: 'digital', labelVi: 'Công nghệ số', labelEn: 'Digital Technology' },
  { key: 'sustainability', labelVi: 'Phát triển bền vững', labelEn: 'Sustainability' },
] as const;

const CATEGORY_LABELS: Record<Exclude<ServiceCategoryKey, 'all'>, { vi: string; en: string }> = {
  construction_bim: { vi: 'Xây dựng & BIM', en: 'Construction & BIM' },
  digital: { vi: 'Công nghệ số', en: 'Digital Technology' },
  sustainability: { vi: 'Phát triển bền vững', en: 'Sustainability' },
};

const SUSTAINABILITY_KEYWORDS = [
  'khi-nha-kinh',
  'khi nha kinh',
  'greenhouse',
  'ghg',
  'carbon',
  'esg',
  'dien-gio',
  'dien gio',
  'wind',
  'nang-luong',
  'nang luong',
  'energy',
  'ben-vung',
  'ben vung',
  'sustain',
];

const DIGITAL_KEYWORDS = [
  'web-360',
  'web 360',
  '360',
  'showroom',
  'tu-van-du-an',
  'tu van du an',
  'project consultancy',
  'chuyen-doi-so',
  'chuyen doi so',
  'digital',
  'phan-mem',
  'phan mem',
  'software',
  'cde',
  'iot',
  'twin',
  ' ai ',
];

/**
 * Normalizes Vietnamese or English text into lowercase ASCII for diacritic-insensitive matching.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const BIM_CONSTRUCTION_PRIMARY_KEYWORDS = [
  'tu-van-bim',
  'tu van bim',
  'bim consultancy',
  'tu-van-xay-dung',
  'tu van xay dung',
  'construction consultancy',
  'nganh-thep',
  'nganh thep',
  'steel industry',
  'don-gia',
  'don gia',
  'unit price',
  'chi-so-gia',
  'chi so gia',
];

/**
 * Maps a service into one of the three domain categories without altering DB schema.
 */
export function resolveServiceCategoryKey(service: ServiceDetail): Exclude<ServiceCategoryKey, 'all'> {
  const primaryText = ` ${normalizeSearchText(`${service.slug ?? ''} ${service.title}`)} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'sustainability';
  }
  if (BIM_CONSTRUCTION_PRIMARY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'construction_bim';
  }
  if (DIGITAL_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'digital';
  }

  const fullText = ` ${normalizeSearchText([...(service.tags ?? []), service.category ?? ''].join(' '))} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => fullText.includes(kw))) {
    return 'sustainability';
  }
  if (DIGITAL_KEYWORDS.some((kw) => fullText.includes(kw))) {
    return 'digital';
  }
  return 'construction_bim';
}

export function getServiceCategoryLabel(key: Exclude<ServiceCategoryKey, 'all'>, locale: Locale): string {
  return locale === 'en' ? CATEGORY_LABELS[key].en : CATEGORY_LABELS[key].vi;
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
