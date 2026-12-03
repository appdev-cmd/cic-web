import type { Metadata } from 'next';
import {
  buildPublicPageMetadata,
  type BilingualPathPair,
  type PublicSeoLocale,
} from './pageMetadata';

export interface DetailMetadataOptions {
  locale?: PublicSeoLocale;
  type?: 'website' | 'article';
  image?: string | null;
  imageAlt?: string | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  alternatePaths?: BilingualPathPair;
  noIndex?: boolean;
  canonicalPathOverride?: string | null;
}

export function detailMetadata(
  title: string,
  description: string | null | undefined,
  path: string,
  options: DetailMetadataOptions = {},
): Metadata {
  const inferredLocale: PublicSeoLocale =
    options.locale ?? (path === '/en' || path.startsWith('/en/') ? 'en' : 'vi');

  return buildPublicPageMetadata({
    locale: inferredLocale,
    title,
    description,
    path,
    type: options.type ?? 'website',
    image: options.image,
    imageAlt: options.imageAlt,
    publishedTime: options.publishedTime,
    modifiedTime: options.modifiedTime,
    authors: options.authors,
    alternatePaths: options.alternatePaths,
    noIndex: options.noIndex,
    canonicalPathOverride: options.canonicalPathOverride,
  });
}
