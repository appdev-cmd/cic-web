import type { Metadata } from 'next';
import { CANONICAL_SITE_URL, buildCanonicalUrl, cleanSeoTitle, resolvePublicAssetUrl } from './siteUrl';

export type PublicSeoLocale = 'vi' | 'en';

export interface BilingualPathPair {
  vi?: string | null;
  en?: string | null;
}

export const BILINGUAL_ROUTE_PAIRS = {
  home: { vi: '/', en: '/en' },
  about: { vi: '/gioi-thieu', en: '/en/about' },
  aboutStructure: { vi: '/gioi-thieu/co-cau-to-chuc', en: '/en/about?tab=structure' },
  aboutExperience: { vi: '/gioi-thieu/nang-luc-kinh-nghiem', en: '/en/about?tab=experience' },
  products: { vi: '/products', en: '/en/products' },
  services: { vi: '/services', en: '/en/services' },
  projects: { vi: '/projects', en: '/en/projects' },
  news: { vi: '/news', en: '/en/news' },
  events: { vi: '/events', en: '/en/events' },
  contact: { vi: '/contact', en: '/en/contact' },
  consultation: { vi: '/consultation', en: '/en/consultation' },
  privacy: { vi: '/privacy', en: '/en/privacy' },
  terms: { vi: '/terms', en: '/en/terms' },
  search: { vi: '/search', en: '/en/search' },
} as const satisfies Record<string, { vi: string; en: string }>;

export const DEFAULT_SOCIAL_IMAGE = {
  url: buildCanonicalUrl('/banner_hero/doi_tac_cong_nghe_chien_luoc.png'),
  width: 1690,
  height: 931,
  alt: 'CIC Technology',
} as const;

export function stripHtmlToPlainText(value?: string | null): string | undefined {
  const result = value?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return result || undefined;
}

export function buildHreflangLanguages(pair?: BilingualPathPair): Record<string, string> | undefined {
  if (!pair) return undefined;
  const languages: Record<string, string> = {};
  if (pair.vi) {
    languages['vi-VN'] = buildCanonicalUrl(pair.vi);
  }
  if (pair.en) {
    languages['en-US'] = buildCanonicalUrl(pair.en);
  }
  if (pair.vi) {
    languages['x-default'] = buildCanonicalUrl(pair.vi);
  } else if (pair.en) {
    languages['x-default'] = buildCanonicalUrl(pair.en);
  }
  return Object.keys(languages).length > 0 ? languages : undefined;
}

export interface PublicPageMetadataOptions {
  locale: PublicSeoLocale;
  title: string;
  description?: string | null;
  path: string;
  alternatePaths?: BilingualPathPair;
  absoluteTitle?: boolean;
  type?: 'website' | 'article';
  image?: string | null;
  imageAlt?: string | null;
  keywords?: string | string[] | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  noIndex?: boolean;
  canonicalPathOverride?: string | null;
}

export function buildPublicPageMetadata({
  locale,
  title,
  description,
  path,
  alternatePaths,
  absoluteTitle = false,
  type = 'website',
  image,
  imageAlt,
  keywords,
  publishedTime,
  modifiedTime,
  authors,
  noIndex = false,
  canonicalPathOverride,
}: PublicPageMetadataOptions): Metadata {
  const cleanedTitle = absoluteTitle ? title.trim() : cleanSeoTitle(title);
  const cleanedDescription = stripHtmlToPlainText(description);
  const canonicalUrl = buildCanonicalUrl(canonicalPathOverride || path);
  const languages = buildHreflangLanguages(alternatePaths);
  const resolvedImageUrl = resolvePublicAssetUrl(image);

  const ogImages = resolvedImageUrl
    ? [{ url: resolvedImageUrl, alt: imageAlt?.trim() || cleanedTitle }]
    : [{ ...DEFAULT_SOCIAL_IMAGE, alt: imageAlt?.trim() || DEFAULT_SOCIAL_IMAGE.alt }];

  const ogLocale = locale === 'en' ? 'en_US' : 'vi_VN';
  const alternateLocale = locale === 'en' ? ['vi_VN'] : ['en_US'];

  const normalizedKeywords = Array.isArray(keywords)
    ? keywords.map((k) => k.trim()).filter(Boolean)
    : typeof keywords === 'string'
      ? keywords.split(',').map((k) => k.trim()).filter(Boolean)
      : undefined;

  const openGraph: Metadata['openGraph'] =
    type === 'article'
      ? {
          type: 'article',
          siteName: 'CIC Technology',
          locale: ogLocale,
          alternateLocale,
          url: canonicalUrl,
          title: cleanedTitle,
          description: cleanedDescription,
          images: ogImages,
          ...(publishedTime ? { publishedTime } : {}),
          ...(modifiedTime ? { modifiedTime } : {}),
          ...(authors?.length ? { authors } : {}),
        }
      : {
          type: 'website',
          siteName: 'CIC Technology',
          locale: ogLocale,
          alternateLocale,
          url: canonicalUrl,
          title: cleanedTitle,
          description: cleanedDescription,
          images: ogImages,
        };

  return {
    title: absoluteTitle ? { absolute: cleanedTitle } : cleanedTitle,
    description: cleanedDescription,
    ...(normalizedKeywords?.length ? { keywords: normalizedKeywords } : {}),
    alternates: {
      canonical: canonicalUrl,
      ...(languages ? { languages } : {}),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph,
    twitter: {
      card: 'summary_large_image',
      title: cleanedTitle,
      description: cleanedDescription,
      images: [resolvedImageUrl || DEFAULT_SOCIAL_IMAGE.url],
    },
  };
}

export { CANONICAL_SITE_URL };
