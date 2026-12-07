import { sanitizeHtmlContent } from './sanitize';
import {
  CIC_ORIGIN,
  normalizeHtmlMediaAndImages,
  normalizeMediaUrl,
} from './rich-text-normalize';

export { CIC_ORIGIN, normalizeMediaUrl };

const NAMED_HTML_ENTITIES: Record<string, string> = {
  quot: '"',
  apos: "'",
  amp: '&',
  lt: '<',
  gt: '>',
  nbsp: ' ',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  copy: '©',
  reg: '®',
  trade: '™',
};

/** Decode legacy HTML entities (e.g. &quot;, &#39;, &amp;, &nbsp;) for plain-text rendering. */
export function decodeHtmlEntities(value: string | null | undefined): string {
  if (!value) return '';
  let decoded = String(value);
  // Run up to 2 passes to catch double-encoded entities like &amp;quot;
  for (let pass = 0; pass < 2; pass++) {
    const next = decoded.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
      const lower = entity.toLowerCase();
      if (lower in NAMED_HTML_ENTITIES) return NAMED_HTML_ENTITIES[lower];
      if (lower.startsWith('#x')) {
        const code = Number.parseInt(lower.slice(2), 16);
        return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : match;
      }
      if (lower.startsWith('#')) {
        const code = Number.parseInt(lower.slice(1), 10);
        return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : match;
      }
      return match;
    });
    if (next === decoded) break;
    decoded = next;
  }
  return decoded.replace(/\u00a0/g, ' ').trim();
}

/**
 * Normalize relative legacy CIC media `src` URLs inside HTML (e.g. `images/...`, `/images/...`, `upload_images/...`),
 * promote lazy-loaded `data-src` / `<picture>` images, and clean hidden lazy styles.
 */
export function normalizeHtmlMediaSrc(html: string | null | undefined): string {
  return normalizeHtmlMediaAndImages(html);
}

/** Resolve legacy relative image URLs, recover lazy/nested images, and sanitize dynamic HTML content. */
export function normalizeHtmlContent(html: string | null | undefined): string {
  if (!html) return '';
  let headingIndex = 0;
  const mediaNormalized = normalizeHtmlMediaAndImages(html);
  const withHeadings = mediaNormalized.replace(/<h([2-4])([^>]*)>/gi, (_m, level, attrs) => {
    headingIndex += 1;
    return attrs.includes('id=') ? `<h${level}${attrs}>` : `<h${level}${attrs} id="article-heading-${headingIndex}">`;
  });
  return sanitizeHtmlContent(withHeadings);
}
