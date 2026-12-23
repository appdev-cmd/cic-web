import { z } from 'zod';
import type { AppLocale } from '@/shared/i18n/config';
import {
  DEFAULT_SERVICES_PAGE_TEXT_EN,
  DEFAULT_SERVICES_PAGE_TEXT_VI,
  hydrateServiceDomainOption,
  normalizeServiceSearchText,
  SERVICE_DOMAIN_KEY_REGEX,
  SERVICE_DOMAIN_SLUG_REGEX,
  SERVICE_DOMAINS,
  type ServiceDomainKey,
  type ServiceDomainOption,
} from './serviceCatalogDefaults';

export {
  buildServiceDomainHref,
  DEFAULT_SERVICE_DOMAIN_KEYS,
  DEFAULT_SERVICE_DOMAINS,
  findServiceDomainBySlug,
  getServiceDomainSlug,
  hydrateServiceDomainOption,
  normalizeServiceSearchText,
  SERVICE_DOMAIN_KEY_REGEX,
  SERVICE_DOMAIN_KEYS,
  SERVICE_DOMAIN_SLUG_REGEX,
  SERVICE_DOMAINS,
  slugifyServiceDomainKey,
  slugifyServiceDomainSlug,
  type ServiceDomainKey,
  type ServiceDomainOption,
} from './serviceCatalogDefaults';

export const serviceDomainKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(SERVICE_DOMAIN_KEY_REGEX, 'Mã lĩnh vực chỉ gồm chữ thường, số và dấu gạch dưới.')
  .refine((value) => value !== 'all', 'Không được dùng mã "all".');

export const serviceDomainSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(100)
  .regex(SERVICE_DOMAIN_SLUG_REGEX, 'Đường dẫn nhóm dịch vụ chỉ gồm chữ thường, số và dấu gạch ngang.');

export const serviceDomainOptionSchema = z.object({
  key: serviceDomainKeySchema,
  slugVi: serviceDomainSlugSchema,
  slugEn: serviceDomainSlugSchema,
  labelVi: z.string().trim().min(1).max(80),
  labelEn: z.string().trim().min(1).max(80),
  eyebrowVi: z.string().trim().max(120).optional().default(''),
  eyebrowEn: z.string().trim().max(120).optional().default(''),
  descriptionVi: z.string().trim().max(400).optional().default(''),
  descriptionEn: z.string().trim().max(400).optional().default(''),
  image: z.string().trim().max(1000).optional().default(''),
});

export const serviceDomainsListSchema = z
  .array(serviceDomainOptionSchema)
  .min(1, 'Phải có ít nhất 1 lĩnh vực dịch vụ.')
  .max(12, 'Tối đa 12 lĩnh vực dịch vụ.')
  .refine(
    (items) => new Set(items.map((item) => item.key)).size === items.length,
    'Mã lĩnh vực không được trùng lặp.',
  )
  .refine(
    (items) => new Set(items.map((item) => item.slugVi.toLowerCase())).size === items.length,
    'Đường dẫn (slug VI) của các nhóm dịch vụ không được trùng lặp.',
  )
  .refine(
    (items) => new Set(items.map((item) => item.slugEn.toLowerCase())).size === items.length,
    'Đường dẫn (slug EN) của các nhóm dịch vụ không được trùng lặp.',
  );

export function isServiceDomainKey(
  value: unknown,
  domains?: readonly ServiceDomainOption[],
): value is ServiceDomainKey {
  if (typeof value !== 'string' || value === 'all' || !SERVICE_DOMAIN_KEY_REGEX.test(value)) {
    return false;
  }
  if (domains && domains.length > 0) {
    return domains.some((domain) => domain.key === value);
  }
  return true;
}

export function getServiceDomainLabel(
  key: ServiceDomainKey,
  locale: 'vi' | 'en',
  domains: readonly ServiceDomainOption[] = SERVICE_DOMAINS,
): string {
  const found =
    domains.find((item) => item.key === key) ?? SERVICE_DOMAINS.find((item) => item.key === key);
  if (!found) return key;
  return locale === 'en' ? found.labelEn : found.labelVi;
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

function pickFallbackDomainKey(
  candidate: ServiceDomainKey,
  domains?: readonly ServiceDomainOption[],
): ServiceDomainKey {
  if (!domains || domains.length === 0) return candidate;
  const matched = domains.find((domain) => domain.key === candidate);
  return matched ? matched.key : domains[0].key;
}

/**
 * Single authoritative domain resolver used across DB queries, CMS UI, and public group pages.
 */
export function resolveServiceDomainKey(
  input: {
    categoryKey?: string | null;
    slug?: string | null;
    title?: string | null;
    tags?: string[] | null;
  },
  domains?: readonly ServiceDomainOption[],
): ServiceDomainKey {
  const explicitKey = input.categoryKey?.trim();
  if (isServiceDomainKey(explicitKey, domains)) {
    return explicitKey;
  }

  const primaryText = ` ${normalizeServiceSearchText(`${input.slug ?? ''} ${input.title ?? ''}`)} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return pickFallbackDomainKey('sustainability', domains);
  }
  if (BIM_CONSTRUCTION_PRIMARY_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return pickFallbackDomainKey('construction_bim', domains);
  }
  if (DIGITAL_KEYWORDS.some((kw) => primaryText.includes(kw))) {
    return pickFallbackDomainKey('digital', domains);
  }

  const tagsText = ` ${normalizeServiceSearchText((input.tags ?? []).join(' '))} `;
  if (SUSTAINABILITY_KEYWORDS.some((kw) => tagsText.includes(kw))) {
    return pickFallbackDomainKey('sustainability', domains);
  }
  if (DIGITAL_KEYWORDS.some((kw) => tagsText.includes(kw))) {
    return pickFallbackDomainKey('digital', domains);
  }
  return pickFallbackDomainKey('construction_bim', domains);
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
  domains: serviceDomainsListSchema,
  vi: servicesPageLocaleTextSchema,
  en: servicesPageLocaleTextSchema,
});

export type ServicesPageConfigBilingual = z.infer<typeof servicesPageConfigSaveSchema>;

export interface ServicesPageConfigView extends ServicesPageLocaleText {
  heroPrimaryImage: string;
  heroSecondaryImage: string;
  heroTertiaryImage: string;
  domains: ServiceDomainOption[];
  resolvedContactCta?: ServicesPageResolvedCta | null;
}

export const DEFAULT_SERVICES_PAGE_CONFIG: ServicesPageConfigBilingual = {
  heroPrimaryImage: '/images/services/domain-construction.jpg',
  heroSecondaryImage: '/images/services/hero-bim-team.webp',
  heroTertiaryImage: '/images/about/offerings/bim-digital-twins.webp',
  domains: SERVICE_DOMAINS.map((domain) => ({ ...domain })),
  vi: { ...DEFAULT_SERVICES_PAGE_TEXT_VI },
  en: { ...DEFAULT_SERVICES_PAGE_TEXT_EN },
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

function tryHydrateDomains(raw: unknown): ServiceDomainOption[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const usedSlugsVi: string[] = [];
  const usedSlugsEn: string[] = [];
  const hydrated: ServiceDomainOption[] = [];
  for (const item of raw) {
    const domain = hydrateServiceDomainOption(item, usedSlugsVi, usedSlugsEn);
    if (!domain) continue;
    usedSlugsVi.push(domain.slugVi);
    usedSlugsEn.push(domain.slugEn);
    hydrated.push(domain);
  }
  const parsed = serviceDomainsListSchema.safeParse(hydrated);
  return parsed.success ? parsed.data.map((domain) => ({ ...domain })) : null;
}

function parseDomainsList(primaryRaw: unknown, secondaryRaw: unknown): ServiceDomainOption[] {
  return (
    tryHydrateDomains(primaryRaw) ??
    tryHydrateDomains(secondaryRaw) ??
    DEFAULT_SERVICES_PAGE_CONFIG.domains.map((domain) => ({ ...domain }))
  );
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
  const domains = parseDomainsList(viObj.domains, enObj.domains);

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
    domains,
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
    domains: config.domains.map((domain) => ({ ...domain })),
    ...text,
  };
}
