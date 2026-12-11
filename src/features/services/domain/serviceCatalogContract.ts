import { z } from 'zod';
import { SYSTEM_CTA_IDS } from '@/shared/customerInteractionContract';
import type { AppLocale } from '@/shared/i18n/config';

export const SERVICE_DOMAIN_KEYS = ['construction_bim', 'digital', 'sustainability'] as const;

export type ServiceDomainKey = (typeof SERVICE_DOMAIN_KEYS)[number];

export interface ServiceDomainOption {
  key: ServiceDomainKey;
  labelVi: string;
  labelEn: string;
}

export const SERVICE_DOMAINS: readonly ServiceDomainOption[] = [
  { key: 'construction_bim', labelVi: 'Xây dựng & BIM', labelEn: 'Construction & BIM' },
  { key: 'digital', labelVi: 'Công nghệ số', labelEn: 'Digital Technology' },
  { key: 'sustainability', labelVi: 'Phát triển bền vững', labelEn: 'Sustainability' },
] as const;

export const serviceDomainKeySchema = z.enum(SERVICE_DOMAIN_KEYS);

export function isServiceDomainKey(value: unknown): value is ServiceDomainKey {
  return typeof value === 'string' && (SERVICE_DOMAIN_KEYS as readonly string[]).includes(value);
}

export function getServiceDomainLabel(key: ServiceDomainKey, locale: 'vi' | 'en'): string {
  const found = SERVICE_DOMAINS.find((item) => item.key === key) ?? SERVICE_DOMAINS[0];
  return locale === 'en' ? found.labelEn : found.labelVi;
}

/**
 * Normalizes Vietnamese/English text into lowercase ASCII for accent-insensitive search & fallback matching.
 */
export function normalizeServiceSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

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
 * Single authoritative domain resolver used across DB queries, CMS UI, and public filter tabs.
 * Prefers the persisted DB `category_name` enum key, with deterministic keyword fallback for legacy rows.
 */
export function resolveServiceDomainKey(input: {
  categoryKey?: string | null;
  slug?: string | null;
  title?: string | null;
  tags?: string[] | null;
}): ServiceDomainKey {
  const explicitKey = input.categoryKey?.trim();
  if (isServiceDomainKey(explicitKey)) {
    return explicitKey;
  }

  const primaryText = ` ${normalizeServiceSearchText(`${input.slug ?? ''} ${input.title ?? ''}`)} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'sustainability';
  }
  if (BIM_CONSTRUCTION_PRIMARY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'construction_bim';
  }
  if (DIGITAL_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return 'digital';
  }

  const tagsText = ` ${normalizeServiceSearchText((input.tags ?? []).join(' '))} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => tagsText.includes(kw))) {
    return 'sustainability';
  }
  if (DIGITAL_KEYWORDS.some((kw) => tagsText.includes(kw))) {
    return 'digital';
  }
  return 'construction_bim';
}

export const SERVICES_PAGE_CONFIG_KEY = 'services_page_config';

export interface ServicesPageCtaOption {
  id: string;
  code: string;
  adminName: string;
  displayText: string;
  actionType: string;
  formCode?: string | null;
  formTitle?: string | null;
  targetUrl?: string | null;
  status: string;
}

export interface ServicesPageResolvedCta {
  id: string;
  code: string;
  displayText: string;
  icon?: string | null;
  styleVariant?: string;
  actionType: string;
  actionConfig?: Record<string, unknown> | null;
  formId?: string | number | null;
  mediaAssetId?: string | number | null;
}

export const servicesPageLocaleTextSchema = z.object({
  heroTitleLine1: z.string().trim().min(1).max(120),
  heroTitleLine2: z.string().trim().min(1).max(120),
  heroDescription: z.string().trim().min(1).max(500),
  heroCtaLabel: z.string().trim().min(1).max(60),
  catalogTitle: z.string().trim().min(1).max(120),
  catalogSubtitle: z.string().trim().min(1).max(300),
  contactTitle: z.string().trim().min(1).max(160),
  contactDescription: z.string().trim().min(1).max(500),
  contactCtaCode: z.string().trim().min(1).max(120),
  contactCtaLabel: z.string().trim().min(1).max(60),
});

export type ServicesPageLocaleText = z.infer<typeof servicesPageLocaleTextSchema>;

export const servicesPageConfigSaveSchema = z.object({
  heroPrimaryImage: z.string().trim().min(1).max(1000),
  heroSecondaryImage: z.string().trim().min(1).max(1000),
  heroTertiaryImage: z.string().trim().min(1).max(1000),
  vi: servicesPageLocaleTextSchema,
  en: servicesPageLocaleTextSchema,
});

export type ServicesPageConfigBilingual = z.infer<typeof servicesPageConfigSaveSchema>;

export interface ServicesPageConfigView extends ServicesPageLocaleText {
  heroPrimaryImage: string;
  heroSecondaryImage: string;
  heroTertiaryImage: string;
  resolvedContactCta?: ServicesPageResolvedCta | null;
}

export const DEFAULT_SERVICES_PAGE_CONFIG: ServicesPageConfigBilingual = {
  heroPrimaryImage: '/images/services/hero-bim-engineer.webp',
  heroSecondaryImage: '/images/services/hero-bim-team.webp',
  heroTertiaryImage: '/images/about/offerings/bim-digital-twins.webp',
  vi: {
    heroTitleLine1: 'Chuyên môn kỹ thuật.',
    heroTitleLine2: 'Sức mạnh công nghệ.',
    heroDescription:
      'Đồng hành cùng doanh nghiệp xây dựng và hạ tầng trong chuyển đổi số, triển khai BIM chuẩn quốc tế, mô phỏng kỹ thuật và giải pháp phát triển bền vững.',
    heroCtaLabel: 'Khám phá dịch vụ',
    catalogTitle: 'Dịch vụ của CIC.',
    catalogSubtitle:
      'Chọn lĩnh vực hoặc tìm kiếm nhanh để xem các gói tư vấn và chuyển giao công nghệ phù hợp với dự án của bạn.',
    contactTitle: 'Cùng CIC kiến tạo giải pháp cho tương lai.',
    contactDescription:
      'Đội ngũ chuyên gia kỹ thuật của CIC sẵn sàng tư vấn lộ trình chuyển đổi số, triển khai BIM và các giải pháp công nghệ phù hợp nhất cho doanh nghiệp của bạn.',
    contactCtaCode: SYSTEM_CTA_IDS.serviceConsultation,
    contactCtaLabel: 'Tư vấn dịch vụ',
  },
  en: {
    heroTitleLine1: 'Engineering Expertise.',
    heroTitleLine2: 'Technology Power.',
    heroDescription:
      'End-to-end engineering consulting spanning BIM implementation, structural simulation, project management software, and sustainable ESG energy solutions.',
    heroCtaLabel: 'Explore Services',
    catalogTitle: 'CIC Services.',
    catalogSubtitle:
      'Select a domain or search by keyword to find the consulting package tailored to your project.',
    contactTitle: 'Partner with CIC to build future-ready solutions.',
    contactDescription:
      'Our engineering specialists are ready to advise on digital transformation roadmaps, BIM deployment, and tailored technology solutions for your enterprise.',
    contactCtaCode: SYSTEM_CTA_IDS.serviceConsultation,
    contactCtaLabel: 'Consult Services',
  },
};

function safeParseRecord(raw?: string | null): Record<string, unknown> {
  if (!raw || typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function pickString(obj: Record<string, unknown>, key: string, fallback: string): string {
  const val = obj[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}

export function mergeServicesPageConfig(
  rawViJson?: string | null,
  rawEnJson?: string | null,
): ServicesPageConfigBilingual {
  const viObj = safeParseRecord(rawViJson);
  const enObj = safeParseRecord(rawEnJson);

  const heroPrimaryImage = pickString(
    viObj,
    'heroPrimaryImage',
    pickString(enObj, 'heroPrimaryImage', DEFAULT_SERVICES_PAGE_CONFIG.heroPrimaryImage),
  );
  const heroSecondaryImage = pickString(
    viObj,
    'heroSecondaryImage',
    pickString(enObj, 'heroSecondaryImage', DEFAULT_SERVICES_PAGE_CONFIG.heroSecondaryImage),
  );
  const heroTertiaryImage = pickString(
    viObj,
    'heroTertiaryImage',
    pickString(enObj, 'heroTertiaryImage', DEFAULT_SERVICES_PAGE_CONFIG.heroTertiaryImage),
  );

  const mergeText = (
    obj: Record<string, unknown>,
    defaults: ServicesPageLocaleText,
  ): ServicesPageLocaleText => ({
    heroTitleLine1: pickString(obj, 'heroTitleLine1', defaults.heroTitleLine1),
    heroTitleLine2: pickString(obj, 'heroTitleLine2', defaults.heroTitleLine2),
    heroDescription: pickString(obj, 'heroDescription', defaults.heroDescription),
    heroCtaLabel: pickString(obj, 'heroCtaLabel', defaults.heroCtaLabel),
    catalogTitle: pickString(obj, 'catalogTitle', defaults.catalogTitle),
    catalogSubtitle: pickString(obj, 'catalogSubtitle', defaults.catalogSubtitle),
    contactTitle: pickString(obj, 'contactTitle', defaults.contactTitle),
    contactDescription: pickString(obj, 'contactDescription', defaults.contactDescription),
    contactCtaCode: pickString(obj, 'contactCtaCode', defaults.contactCtaCode),
    contactCtaLabel: pickString(obj, 'contactCtaLabel', defaults.contactCtaLabel),
  });

  return {
    heroPrimaryImage,
    heroSecondaryImage,
    heroTertiaryImage,
    vi: mergeText(viObj, DEFAULT_SERVICES_PAGE_CONFIG.vi),
    en: mergeText(enObj, DEFAULT_SERVICES_PAGE_CONFIG.en),
  };
}

export function pickServicesPageConfigView(
  config: ServicesPageConfigBilingual,
  locale: AppLocale,
): ServicesPageConfigView {
  const text = locale === 'en' ? config.en : config.vi;
  return {
    heroPrimaryImage: config.heroPrimaryImage,
    heroSecondaryImage: config.heroSecondaryImage,
    heroTertiaryImage: config.heroTertiaryImage,
    ...text,
  };
}
