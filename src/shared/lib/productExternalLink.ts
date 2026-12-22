export interface ProductLinkCandidate {
  id?: number | string | null;
  slug?: string | null;
  alias?: string | null;
  landingPage?: string | null;
  landing_page?: string | null;
}

export interface ResolvedProductLink {
  href: string;
  isExternal: boolean;
}

/**
 * Validate and normalize an external product landing page URL.
 * Accepts only absolute http:// or https:// URLs; rejects plain text,
 * protocol-relative URLs (`//...`), javascript:, data:, and empty strings.
 */
export function normalizeExternalProductUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Resolve the public destination URL for a product card or navigation action.
 * Returns the external landing page URL (open in a new tab) when valid,
 * otherwise builds the localized internal `/products/[slug]` route.
 */
export function resolveProductPublicLink(
  product: ProductLinkCandidate,
  locale: string = 'vi',
): ResolvedProductLink {
  const externalUrl = normalizeExternalProductUrl(
    product.landingPage ?? product.landing_page,
  );
  if (externalUrl) {
    return { href: externalUrl, isExternal: true };
  }

  const prefix = locale === 'en' ? '/en' : '';
  const cleanedSlugOrId = String(
    product.slug ?? product.alias ?? product.id ?? '',
  ).trim();

  if (!cleanedSlugOrId) {
    return { href: `${prefix}/products`, isExternal: false };
  }

  return {
    href: `${prefix}/products/${encodeURIComponent(cleanedSlugOrId)}`,
    isExternal: false,
  };
}
