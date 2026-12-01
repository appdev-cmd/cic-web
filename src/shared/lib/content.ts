import { sanitizeHtmlContent } from './sanitize';

/** Canonical origin for legacy CIC uploads and HTML content. */
export const CIC_ORIGIN = 'https://www.cic.com.vn';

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

export function normalizeMediaUrl(value: string | null | undefined): string {
  if (!value) return '';
  const raw = String(value).trim();
  if (!raw) return '';
  if (/^(https?:|data:|blob:|\/\/)/i.test(raw)) return raw.startsWith('//') ? `https:${raw}` : raw;
  return `${CIC_ORIGIN}/${raw.replace(/^\/+/, '')}`;
}

/** Resolve legacy relative image URLs and sanitize dynamic HTML content. */
export function normalizeHtmlContent(html: string | null | undefined): string {
  if (!html) return '';
  let headingIndex = 0;
  const normalized = html.replace(/(\s(?:src|href)\s*=\s*["'])([^"']+)(["'])/gi, (_m, prefix, url, suffix) => {
    if (/^src$/i.test(prefix.trim().split('=')[0])) return `${prefix}${normalizeMediaUrl(url)}${suffix}`;
    return `${prefix}${url}${suffix}`;
  }).replace(/<h([2-4])([^>]*)>/gi, (_m, level, attrs) => {
    headingIndex += 1;
    return attrs.includes('id=') ? `<h${level}${attrs}>` : `<h${level}${attrs} id="article-heading-${headingIndex}">`;
  });
  return sanitizeHtmlContent(normalized);
}
