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

export const PROFILE_FLIPBOOK_SLUG_BY_LOCALE = {
  vi: 'ho-so-nang-luc',
  en: 'company-profile',
} as const;

export interface FlipbookChapterItem {
  id: string;
  number: string;
  title: string;
  page: number;
}

const DEFAULT_PROFILE_CHAPTERS_VI: readonly FlipbookChapterItem[] = [
  { id: 'cover-toc', number: '01', title: 'Trang bìa & Mục lục', page: 1 },
  { id: 'about', number: '02', title: 'Giới thiệu về CIC', page: 4 },
  { id: 'achievements', number: '03', title: 'Những thành tựu đạt được', page: 14 },
  { id: 'software-hardware', number: '04', title: 'Phần mềm & Thiết bị công nghệ', page: 16 },
  { id: 'consulting-bim', number: '05', title: 'Tư vấn, BIM & Phát triển bền vững', page: 29 },
  { id: 'partners-clients', number: '06', title: 'Đối tác chiến lược & Khách hàng', page: 34 },
  { id: 'contact', number: '07', title: 'Thông tin liên hệ', page: 40 },
];

const DEFAULT_PROFILE_CHAPTERS_EN: readonly FlipbookChapterItem[] = [
  { id: 'cover-toc', number: '01', title: 'Cover & Table of Contents', page: 1 },
  { id: 'about', number: '02', title: 'About CIC', page: 4 },
  { id: 'achievements', number: '03', title: 'Key Achievements', page: 14 },
  { id: 'software-hardware', number: '04', title: 'Software & Tech Equipment', page: 16 },
  { id: 'consulting-bim', number: '05', title: 'Consulting, BIM & Sustainability', page: 29 },
  { id: 'partners-clients', number: '06', title: 'Strategic Partners & Clients', page: 34 },
  { id: 'contact', number: '07', title: 'Contact Information', page: 40 },
];

export function getDefaultProfileChapters(locale: AppLocale): readonly FlipbookChapterItem[] {
  return locale === 'en' ? DEFAULT_PROFILE_CHAPTERS_EN : DEFAULT_PROFILE_CHAPTERS_VI;
}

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
