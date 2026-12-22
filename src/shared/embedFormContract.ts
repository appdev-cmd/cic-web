/**
 * Single Source of Truth for CIC external embedded forms (`chat.cic.com.vn/cic-form.js`).
 * Shared across Server, CMS, and Public Web without duplicating regexes or URL builders.
 */

export const CIC_FORM_EMBED_SCRIPT_URL = 'https://chat.cic.com.vn/cic-form.js';
export const CIC_FORM_FALLBACK_ORIGIN = 'https://chat.cic.com.vn';

/** Exact slug pattern enforced by `cic-form.js` (`ne = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/`). */
export const EMBED_FORM_KEY_REGEX = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;

export const EMBED_FORM_ENTITY_TYPES = [
  'news',
  'events',
  'services',
  'products',
  'projects',
] as const;

export type EmbedFormEntityType = (typeof EMBED_FORM_ENTITY_TYPES)[number];

export interface EmbedFormEntityRef {
  entityType: EmbedFormEntityType;
  slug: string;
}

const ENTITY_TYPE_SET = new Set<string>(EMBED_FORM_ENTITY_TYPES);

export function resolveEmbedFormEntityType(raw: string | null | undefined): EmbedFormEntityType | null {
  const normalized = String(raw ?? '').trim().toLowerCase();
  return ENTITY_TYPE_SET.has(normalized) ? (normalized as EmbedFormEntityType) : null;
}

export function normalizeEmbedFormKey(raw: string | null | undefined): string {
  return String(raw ?? '').trim().toLowerCase();
}

export function isValidEmbedFormKey(raw: string | null | undefined): boolean {
  return EMBED_FORM_KEY_REGEX.test(normalizeEmbedFormKey(raw));
}

/**
 * Extracts a clean embed form key whether an admin pastes the bare key
 * (e.g. `dang-ky-tu-van-dat-lich-demo`) or the full snippet
 * (`<div data-cic-form-embed="dang-ky-tu-van-dat-lich-demo"></div>...`).
 */
export function extractEmbedFormKeyFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const attrMatch = trimmed.match(/data-cic-form-embed\s*=\s*["']([^"']+)["']/i);
  if (attrMatch?.[1]) {
    return normalizeEmbedFormKey(attrMatch[1]);
  }
  const urlMatch = trimmed.match(/\/f\/([a-z0-9-]+)/i);
  if (urlMatch?.[1]) {
    return normalizeEmbedFormKey(urlMatch[1]);
  }
  return normalizeEmbedFormKey(trimmed);
}

export function buildEmbedFormFallbackUrl(embedFormKey: string): string {
  const key = normalizeEmbedFormKey(embedFormKey);
  return `${CIC_FORM_FALLBACK_ORIGIN}/f/${encodeURIComponent(key)}`;
}

/**
 * Builds dedicated non-colliding URL using prefix `/form/`:
 * - With entity context: `/form/<ctaCode>/<entityType>/<slug>` (or `/en/form/...`)
 * - Standalone fallback: `/form/<ctaCode>` (or `/en/form/...`)
 */
export function buildEmbedFormPageHref(params: {
  locale: 'vi' | 'en';
  ctaCode: string;
  entityType?: EmbedFormEntityType | string | null;
  slug?: string | null;
}): string {
  const prefix = params.locale === 'en' ? '/en' : '';
  const code = encodeURIComponent(params.ctaCode.trim());
  const entityType = resolveEmbedFormEntityType(params.entityType);
  const slug = String(params.slug ?? '').trim();

  if (entityType && slug) {
    return `${prefix}/form/${code}/${entityType}/${encodeURIComponent(slug)}`;
  }
  return `${prefix}/form/${code}`;
}

/**
 * Extracts `{ entityType, slug }` from public detail paths such as
 * `/news/bai-viet-a`, `/en/services/tu-van-bim`, `/projects/benh-vien-tim`.
 * Ignores nested sub-routes like `/news/abc/consultation` or `/events/abc/register`.
 */
export function parseEmbedFormEntityFromPathname(
  pathname: string | null | undefined,
): EmbedFormEntityRef | null {
  if (!pathname) return null;
  const cleaned = pathname.split('?')[0]?.split('#')[0]?.trim() || '';
  const match = cleaned.match(/^\/(?:en\/)?(news|events|services|products|projects)\/([^/]+)\/?$/i);
  if (!match) return null;

  const entityType = resolveEmbedFormEntityType(match[1]);
  if (!entityType) return null;

  let slug = match[2];
  try {
    slug = decodeURIComponent(match[2]).trim();
  } catch {
    slug = match[2].trim();
  }
  if (!slug) return null;

  return { entityType, slug };
}

export const EMBED_FORM_ENTITY_LABELS: Record<
  EmbedFormEntityType,
  { vi: string; en: string; listVi: string; listEn: string }
> = {
  news: {
    vi: 'Bài viết liên quan',
    en: 'Related Article',
    listVi: 'Tin tức',
    listEn: 'News',
  },
  events: {
    vi: 'Sự kiện liên quan',
    en: 'Related Event',
    listVi: 'Sự kiện',
    listEn: 'Events',
  },
  services: {
    vi: 'Dịch vụ đang xem',
    en: 'Selected Service',
    listVi: 'Dịch vụ',
    listEn: 'Services',
  },
  products: {
    vi: 'Sản phẩm đang xem',
    en: 'Selected Product',
    listVi: 'Sản phẩm',
    listEn: 'Products',
  },
  projects: {
    vi: 'Dự án liên quan',
    en: 'Related Project',
    listVi: 'Dự án',
    listEn: 'Projects',
  },
};
