function normalizePriceToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
}

const ZERO_PRICE_RE = /^0+(?:[.,]0+)?(?:\s*(?:d|vnd|usd|\$))?$/i;

const CONTACT_PRICE_TOKENS = new Set([
  '',
  'lien he',
  'gia lien he',
  'contact',
  'contact us',
  'contact for quote',
]);

/**
 * Normalizes product price strings from PostgreSQL/CMS into consistent localized
 * display text, treating empty/zero/"Liên hệ"/"Contact" values uniformly.
 */
export function normalizeProductPrice(raw: unknown, locale: 'vi' | 'en' = 'vi'): string {
  const isEn = locale === 'en';
  const fallbackContact = isEn ? 'Contact for Quote' : 'Liên hệ';
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return fallbackContact;

  const token = normalizePriceToken(trimmed);
  if (ZERO_PRICE_RE.test(token) || CONTACT_PRICE_TOKENS.has(token)) {
    return fallbackContact;
  }

  if (token === 'theo du an' || token === 'project-based') {
    return isEn ? 'Project-based' : 'Theo dự án';
  }

  return trimmed;
}

export function isContactPriceLabel(value: string | null | undefined): boolean {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return true;
  const token = normalizePriceToken(trimmed);
  return ZERO_PRICE_RE.test(token) || CONTACT_PRICE_TOKENS.has(token);
}
