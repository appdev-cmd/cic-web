import { DEFAULT_PROFILE_FLIPBOOK_HREF } from '@/shared/customerInteractionContract';
import type { AppLocale } from '@/shared/i18n/config';

export { DEFAULT_PROFILE_FLIPBOOK_HREF };

export const FLIPBOOK_PRESET_CTA_MAP: Record<string, string> = {
  'ho-so-nang-luc': 'cta_profile_download',
  'company-profile': 'cta_profile_download',
  'ho-so-nang-luc-bim': 'ho_so_nang_luc_bim',
  'bim-profile': 'ho_so_nang_luc_bim',
};

export const FLIPBOOK_PRESET_FALLBACK_FILENAME: Record<string, string> = {
  'ho-so-nang-luc': 'CICProfile2024Final.pdf',
  'company-profile': 'CICProfile2024Final.pdf',
  'ho-so-nang-luc-bim': 'bim.pdf',
  'bim-profile': 'bim.pdf',
};

export interface FlipbookDocumentModel {
  assetId: string;
  title: string;
  filename: string;
  fileSizeBytes: number;
  pdfUrl: string;
  downloadUrl: string;
  locale: AppLocale;
  backHref: string;
}

export function buildFlipbookHref(locale: AppLocale, slugOrId: string | number): string {
  const clean = String(slugOrId).trim().replace(/^\/+/, '');
  return locale === 'en' ? `/en/flipbook/${clean}` : `/flipbook/${clean}`;
}

/**
 * Resolves stored profile/flipbook URLs to clean internal Flipbook routes,
 * automatically upgrading legacy `cic.com.vn/flipbooks` and `/cic_profile.pdf` links.
 */
export function resolveProfileHref(
  rawUrl: string | null | undefined,
  locale: AppLocale,
): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || trimmed === '/cic_profile.pdf') {
    return DEFAULT_PROFILE_FLIPBOOK_HREF[locale];
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('cic.com.vn/flipbooks')) {
    if (lower.includes('bim.pdf')) {
      return buildFlipbookHref(locale, 'ho-so-nang-luc-bim');
    }
    return DEFAULT_PROFILE_FLIPBOOK_HREF[locale];
  }
  return trimmed;
}

export function formatPdfByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
