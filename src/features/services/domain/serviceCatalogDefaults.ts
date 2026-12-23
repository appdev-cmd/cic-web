import { SYSTEM_CTA_IDS } from '@/shared/customerInteractionContract';
import type { AppLocale } from '@/shared/i18n/config';

export const DEFAULT_SERVICE_DOMAIN_KEYS = [
  'construction_bim',
  'sustainability',
  'digital',
] as const;

export const SERVICE_DOMAIN_KEYS = DEFAULT_SERVICE_DOMAIN_KEYS;

export type ServiceDomainKey = string;

export const SERVICE_DOMAIN_KEY_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
export const SERVICE_DOMAIN_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ServiceDomainOption {
  key: ServiceDomainKey;
  slugVi: string;
  slugEn: string;
  labelVi: string;
  labelEn: string;
  eyebrowVi: string;
  eyebrowEn: string;
  descriptionVi: string;
  descriptionEn: string;
  image: string;
}

export const SERVICE_DOMAINS: readonly ServiceDomainOption[] = [
  {
    key: 'construction_bim',
    slugVi: 'xay-dung-cong-nghe-so',
    slugEn: 'construction-digital-technology',
    labelVi: 'Xây dựng & Công nghệ số',
    labelEn: 'Construction & Digital Technology',
    eyebrowVi: 'CÔNG TRÌNH · MÔ HÌNH · DỮ LIỆU',
    eyebrowEn: 'PROJECTS · MODELS · DATA',
    descriptionVi:
      'Kết nối chuyên môn xây dựng với công nghệ và dữ liệu xuyên suốt vòng đời công trình.',
    descriptionEn:
      'Connecting construction expertise with digital technology and data across the full asset lifecycle.',
    image: '/images/about/offerings/construction-consulting.webp',
  },
  {
    key: 'sustainability',
    slugVi: 'phat-trien-ben-vung-nang-luong',
    slugEn: 'sustainability-energy',
    labelVi: 'Phát triển bền vững & Năng lượng',
    labelEn: 'Sustainability & Energy',
    eyebrowVi: 'BỀN VỮNG · MÔI TRƯỜNG · NĂNG LƯỢNG',
    eyebrowEn: 'SUSTAINABILITY · ENVIRONMENT · ENERGY',
    descriptionVi:
      'Giải pháp phát triển bền vững cho doanh nghiệp và tư vấn chuyên sâu cho các dự án năng lượng.',
    descriptionEn:
      'Sustainability solutions for enterprises and specialized advisory for renewable energy projects.',
    image: '/images/about/offerings/sustainable-development.webp',
  },
  {
    key: 'digital',
    slugVi: 'chuyen-doi-so-ai',
    slugEn: 'digital-transformation-ai',
    labelVi: 'Chuyển đổi số & AI',
    labelEn: 'Digital Transformation & AI',
    eyebrowVi: 'QUY TRÌNH · CÔNG NGHỆ · TRÍ TUỆ NHÂN TẠO',
    eyebrowEn: 'PROCESS · TECHNOLOGY · AI',
    descriptionVi:
      'Xây dựng lộ trình số hóa và triển khai công nghệ phù hợp với mục tiêu vận hành của doanh nghiệp.',
    descriptionEn:
      'Building practical digitalization roadmaps and deploying IT & AI aligned with business operations.',
    image: '/images/about/offerings/digital-transformation.webp',
  },
] as const;

export const DEFAULT_SERVICE_DOMAINS = SERVICE_DOMAINS;

export const DEFAULT_SERVICES_PAGE_TEXT_VI = {
  heroTitleLine1: 'Chuyên môn kỹ thuật.',
  heroTitleLine2: 'Kiến tạo giá trị mới.',
  heroDescription:
    'Đồng hành cùng doanh nghiệp trong xây dựng, phát triển bền vững và chuyển đổi số bằng những giải pháp phù hợp với từng nhu cầu.',
  heroCtaLabel: 'Chọn lĩnh vực của bạn',
  catalogTitle: 'Dịch vụ của CIC',
  catalogSubtitle:
    'Lựa chọn lĩnh vực để xem danh sách dịch vụ và giải pháp dành cho doanh nghiệp.',
  contactTitle: 'Giải pháp phù hợp bắt đầu từ nhu cầu của bạn.',
  contactDescription:
    'Chia sẻ bài toán của doanh nghiệp để cùng CIC trao đổi hướng triển khai.',
  contactCtaCode: SYSTEM_CTA_IDS.serviceConsultation,
  contactCtaLabel: 'Trao đổi với chuyên gia',
};

export const DEFAULT_SERVICES_PAGE_TEXT_EN = {
  heroTitleLine1: 'Engineering Expertise.',
  heroTitleLine2: 'Creating New Value.',
  heroDescription:
    'Partnering with enterprises across construction, sustainability, and digital transformation with tailored engineering solutions.',
  heroCtaLabel: 'Choose Your Practice',
  catalogTitle: 'CIC Services',
  catalogSubtitle:
    'Select a practice area to explore our consulting services and enterprise solutions.',
  contactTitle: 'The right solution starts with your challenge.',
  contactDescription:
    'Share your business goals with CIC experts to discuss an effective implementation roadmap.',
  contactCtaCode: SYSTEM_CTA_IDS.serviceConsultation,
  contactCtaLabel: 'Talk to an Expert',
};

/**
 * Normalizes Vietnamese/English text into lowercase ASCII for accent-insensitive search & matching.
 */
export function normalizeServiceSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Converts a display domain label into a unique lowercase ASCII snake_case key.
 */
export function slugifyServiceDomainKey(
  label: string,
  existingKeys: readonly string[] = [],
): ServiceDomainKey {
  const normalized = normalizeServiceSearchText(label)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50)
    .replace(/_+$/, '');
  const base = normalized.length >= 2 && normalized !== 'all' ? normalized : 'linh_vuc';
  const taken = new Set(existingKeys.map((item) => item.trim().toLowerCase()));
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}_${suffix}`)) suffix += 1;
  return `${base}_${suffix}`;
}

/**
 * Converts a display domain label into a unique lowercase ASCII kebab-case URL slug.
 */
export function slugifyServiceDomainSlug(
  label: string,
  existingSlugs: readonly string[] = [],
): string {
  const normalized = normalizeServiceSearchText(label)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
  const base = normalized.length >= 2 ? normalized : 'service-group';
  const taken = new Set(existingSlugs.map((item) => item.trim().toLowerCase()));
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

export function getServiceDomainSlug(domain: ServiceDomainOption, locale: AppLocale): string {
  return locale === 'en' ? domain.slugEn : domain.slugVi;
}

export function buildServiceDomainHref(domain: ServiceDomainOption, locale: AppLocale): string {
  const slug = getServiceDomainSlug(domain, locale);
  return locale === 'en' ? `/en/services/${slug}` : `/services/${slug}`;
}

export function findServiceDomainBySlug(
  domains: readonly ServiceDomainOption[],
  rawSlugOrKey: string | null | undefined,
): ServiceDomainOption | null {
  const cleaned = (rawSlugOrKey ?? '').trim().toLowerCase();
  if (!cleaned) return null;
  return (
    domains.find(
      (domain) =>
        domain.slugVi.toLowerCase() === cleaned ||
        domain.slugEn.toLowerCase() === cleaned ||
        domain.key.toLowerCase() === cleaned,
    ) ?? null
  );
}

function readOptionalTrimmed(obj: Record<string, unknown>, field: string): string {
  const value = obj[field];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Backfills missing presentation fields on legacy persisted domain records safely.
 */
export function hydrateServiceDomainOption(
  raw: unknown,
  existingSlugsVi: readonly string[] = [],
  existingSlugsEn: readonly string[] = [],
): ServiceDomainOption | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const key = readOptionalTrimmed(obj, 'key');
  if (!key) return null;

  const fallback = SERVICE_DOMAINS.find((item) => item.key === key);
  const labelVi = readOptionalTrimmed(obj, 'labelVi') || fallback?.labelVi || key;
  const labelEn = readOptionalTrimmed(obj, 'labelEn') || fallback?.labelEn || labelVi;

  const rawSlugVi = readOptionalTrimmed(obj, 'slugVi').toLowerCase();
  const slugVi = SERVICE_DOMAIN_SLUG_REGEX.test(rawSlugVi)
    ? rawSlugVi
    : fallback?.slugVi || slugifyServiceDomainSlug(labelVi, existingSlugsVi);

  const rawSlugEn = readOptionalTrimmed(obj, 'slugEn').toLowerCase();
  const slugEn = SERVICE_DOMAIN_SLUG_REGEX.test(rawSlugEn)
    ? rawSlugEn
    : fallback?.slugEn || slugifyServiceDomainSlug(labelEn, existingSlugsEn);

  return {
    key,
    slugVi,
    slugEn,
    labelVi,
    labelEn,
    eyebrowVi: readOptionalTrimmed(obj, 'eyebrowVi') || fallback?.eyebrowVi || '',
    eyebrowEn: readOptionalTrimmed(obj, 'eyebrowEn') || fallback?.eyebrowEn || '',
    descriptionVi: readOptionalTrimmed(obj, 'descriptionVi') || fallback?.descriptionVi || '',
    descriptionEn: readOptionalTrimmed(obj, 'descriptionEn') || fallback?.descriptionEn || '',
    image: readOptionalTrimmed(obj, 'image') || fallback?.image || '',
  };
}
