import 'server-only';
import { cache } from 'react';
import type { Metadata } from 'next';
import {
  getFunctionSeoMetadata,
  type ResolvedFunctionSeoMetadata,
} from '@/features/function-seo/server/queries';
import {
  buildPublicPageMetadata,
  type BilingualPathPair,
  type PublicSeoLocale,
} from './pageMetadata';

const getCachedFunctionSeo = cache(
  async (
    moduleKey: string,
    viewKey: string,
    locale: PublicSeoLocale,
  ): Promise<ResolvedFunctionSeoMetadata | null> => {
    try {
      return await getFunctionSeoMetadata(moduleKey, viewKey, locale);
    } catch (err) {
      console.warn(`[functionSeoMetadata] Failed to load SEO for ${moduleKey}:${viewKey} (${locale}):`, err);
      return null;
    }
  },
);

function normalizeSafeCanonical(candidate?: string | null): string | undefined {
  const trimmed = candidate?.trim();
  if (!trimmed) return undefined;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return undefined;
  return trimmed;
}

export interface BuildFunctionPageMetadataOptions {
  moduleKey: string;
  viewKey: string;
  locale: PublicSeoLocale;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackKeywords?: string | string[] | null;
  path: string;
  alternatePaths?: BilingualPathPair;
  absoluteTitle?: boolean;
  forceNoIndex?: boolean;
  tier3Title?: string | null;
  tier3Description?: string | null;
  tier3Keywords?: string | string[] | null;
}

/**
 * Resolve Metadata following the 3-tier SEO hierarchy:
 * Tier 3 (page-level override when supplied) -> Tier 2 (cic_config_modules) -> Fallback.
 */
export async function buildFunctionPageMetadata({
  moduleKey,
  viewKey,
  locale,
  fallbackTitle,
  fallbackDescription,
  fallbackKeywords,
  path,
  alternatePaths,
  absoluteTitle = false,
  forceNoIndex = false,
  tier3Title,
  tier3Description,
  tier3Keywords,
}: BuildFunctionPageMetadataOptions): Promise<Metadata> {
  const seo = await getCachedFunctionSeo(moduleKey, viewKey, locale);

  const resolvedTitle = tier3Title?.trim() || seo?.title || fallbackTitle;
  const resolvedDescription = tier3Description?.trim() || seo?.description || fallbackDescription;
  const resolvedKeywords = tier3Keywords ?? seo?.keywords ?? fallbackKeywords;
  const canonicalOverride = normalizeSafeCanonical(seo?.canonicalPath);
  const noIndex = forceNoIndex || (seo ? !seo.indexable : false);

  return buildPublicPageMetadata({
    locale,
    title: resolvedTitle,
    description: resolvedDescription,
    path,
    alternatePaths,
    absoluteTitle,
    keywords: resolvedKeywords,
    noIndex,
    canonicalPathOverride: canonicalOverride,
  });
}

const TEMPLATE_KEY_ALIASES: Record<string, string[]> = {
  itemName: ['Tên bài viết/sản phẩm', 'Item Name', 'Title', 'Product Name'],
  categoryName: ['Tên danh mục', 'Category Name'],
  brandName: ['Tên hãng', 'Brand Name'],
  applicationName: ['Tên ứng dụng', 'Lĩnh vực ứng dụng', 'Application Field', 'Tên lĩnh vực'],
  productTypeName: ['Loại sản phẩm', 'Tên loại sản phẩm', 'Product Type'],
};

/**
 * Replace dynamic placeholder tags like `{Tên bài viết/sản phẩm}` inside a Tier-2 template.
 */
export function applySeoTemplate(
  template: string | undefined | null,
  tokens: Record<string, string | null | undefined>,
  fallback: string,
): string {
  const raw = template?.trim();
  if (!raw) return fallback;

  const tokenLookup = new Map<string, string>();
  for (const [key, value] of Object.entries(tokens)) {
    const clean = value?.trim();
    if (!clean) continue;
    tokenLookup.set(key.toLowerCase(), clean);
    const aliases = TEMPLATE_KEY_ALIASES[key];
    if (aliases) {
      for (const alias of aliases) {
        tokenLookup.set(alias.toLowerCase(), clean);
      }
    }
  }

  let hasUnresolved = false;
  const replaced = raw.replace(/\{([^{}]+)\}/g, (fullMatch, inner: string) => {
    const val = tokenLookup.get(inner.trim().toLowerCase());
    if (val) return val;
    hasUnresolved = true;
    return '';
  });

  const normalized = replaced
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*\|\s*(?=[|\-–])/g, ' ')
    .replace(/\s+[|\-–]\s*[|\-–]\s+/g, ' | ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[|\-–\s]+|[|\-–\s]+$/g, '')
    .trim();

  if (!normalized || (hasUnresolved && !tokens.itemName && !tokens.categoryName)) {
    return fallback;
  }
  return normalized;
}

export interface ResolveDetailTemplateSeoOptions {
  moduleKey: string;
  viewKey: string;
  templateKey?: string;
  locale: PublicSeoLocale;
  itemSeoTitle?: string | null;
  itemSeoDescription?: string | null;
  itemSeoKeywords?: string | null;
  fallbackTitle: string;
  fallbackDescription?: string | null;
  tokens: Record<string, string | null | undefined>;
}

/**
 * Resolve Metadata fields for detail routes: Tier 3 item SEO -> Tier 2 template -> Fallback.
 */
export async function resolveDetailTemplateSeo({
  moduleKey,
  viewKey,
  templateKey = 'detail',
  locale,
  itemSeoTitle,
  itemSeoDescription,
  itemSeoKeywords,
  fallbackTitle,
  fallbackDescription,
  tokens,
}: ResolveDetailTemplateSeoOptions): Promise<{
  title: string;
  description: string;
  keywords?: string;
  noIndex: boolean;
}> {
  const seo = await getCachedFunctionSeo(moduleKey, viewKey, locale);
  const template = seo?.facetTemplates?.[templateKey];
  const safeFallbackDescription = fallbackDescription?.trim() ?? '';

  const title =
    itemSeoTitle?.trim() ||
    applySeoTemplate(template?.titleTemplate, tokens, fallbackTitle);

  const description =
    itemSeoDescription?.trim() ||
    applySeoTemplate(template?.descriptionTemplate, tokens, safeFallbackDescription);

  const keywords =
    itemSeoKeywords?.trim() ||
    applySeoTemplate(template?.keywordsTemplate, tokens, '') ||
    undefined;

  return {
    title,
    description,
    keywords,
    noIndex: seo ? !seo.indexable : false,
  };
}
