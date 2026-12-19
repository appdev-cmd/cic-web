import { resolvePublicAssetUrl } from '@/lib/seo/siteUrl';
import { JsonLdScript } from '@/lib/seo/jsonLd';

export interface ProductJsonLdProps {
  name: string;
  description?: string | null;
  image?: string | null;
  sku?: string | null;
  brand?: string | null;
  url?: string;
  price?: string | number | null;
}

interface ParsedOfferPrice {
  price: string;
  currency: 'VND' | 'USD';
}

function parseExactOfferPrice(raw: string | number | null | undefined): ParsedOfferPrice | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? { price: String(raw), currency: 'VND' } : null;
  }
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Reject ranges (e.g. "10 - 20 triệu", "100-200 USD") or text-only contact labels
  if (/[-–~]/.test(trimmed) || /liên hệ|contact|quote|báo giá|triệu|million|tỷ/i.test(trimmed)) {
    return null;
  }

  const isUsd = /\$|\busd\b/i.test(trimmed);
  // Strip currency markers & whitespace, then validate single numeric value
  const stripped = trimmed.replace(/(?:vnd|vnđ|đ|usd|\$)/gi, '').replace(/\s+/g, '');

  let normalized = stripped;
  if (/^\d{1,3}(?:\.\d{3})+$/.test(stripped)) {
    // Vietnamese thousands separator (e.g., 15.000.000)
    normalized = stripped.replace(/\./g, '');
  } else if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(stripped)) {
    // US thousands separator with optional decimals (e.g., 1,500.50)
    normalized = stripped.replace(/,/g, '');
  } else if (!/^\d+(?:\.\d{1,2})?$/.test(stripped)) {
    return null;
  }

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;

  return {
    price: String(numeric),
    currency: isUsd ? 'USD' : 'VND',
  };
}

function normalizeProductBrand(name: string, rawBrand?: string | null): string | undefined {
  const trimmed = rawBrand?.trim() || '';
  const isGeneric = !trimmed || /^(khác|other|n\/a|none|-)$/i.test(trimmed);
  if (!isGeneric) return trimmed;
  if (/\b(enjicad|enjibim|pms[- ]?cde|cic)\b/i.test(name)) {
    return 'CIC';
  }
  return undefined;
}

export function ProductJsonLd({ name, description, image, sku, brand, url, price }: ProductJsonLdProps) {
  const imageUrl = resolvePublicAssetUrl(image);
  const productUrl = resolvePublicAssetUrl(url);
  const parsedPrice = parseExactOfferPrice(price);
  const resolvedBrand = normalizeProductBrand(name, brand);

  const offers = parsedPrice
    ? {
        '@type': 'Offer',
        price: parsedPrice.price,
        priceCurrency: parsedPrice.currency,
        availability: 'https://schema.org/InStock',
        ...(productUrl ? { url: productUrl } : {}),
      }
    : undefined;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: description || name,
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(sku ? { sku } : {}),
    ...(productUrl ? { url: productUrl } : {}),
    ...(resolvedBrand ? { brand: { '@type': 'Brand', name: resolvedBrand } } : {}),
    ...(offers ? { offers } : {}),
  };

  return <JsonLdScript data={schema} />;
}
