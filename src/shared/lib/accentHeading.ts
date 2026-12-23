import { sanitizeInlineTextHtml } from '@/shared/lib/sanitize';

export interface FormatAccentHeadingOptions {
  /** Use lighter orange (`text-orange-500`) on dark surfaces for contrast. */
  dark?: boolean;
  /** Optional explicit substring to highlight (case-insensitive). */
  highlight?: string;
}

const EXISTING_COLOR_MARKUP_RE =
  /<span\b[^>]*(?:text-orange-|color\s*:|data-cms-color)/i;

const BRACKET_HIGHLIGHT_RE = /\[\[([^\[\]]+)\]\]/g;

/** Priority multi-word phrases checked before conjunction (`&` / `và` / `and`) splits. */
const PRIORITY_PHRASES: readonly string[] = [
  'do CIC phát triển',
  'Sản phẩm & Giải pháp',
  'Công nghệ CIC',
  'Chuyên gia CIC',
  'năng lực CIC',
  'của CIC',
  '35 năm',
  'Developed by CIC',
  'Technology Ecosystem',
  'Case Studies & Projects',
  'Products & Solutions',
  'CIC Experts',
  '35-Year',
  '35 Year',
];

/** Single-word or short domain phrases checked after conjunction splits. */
const DOMAIN_KEYWORDS: readonly string[] = [
  'tiêu biểu',
  'thực tế',
  'doanh nghiệp',
  'phát triển',
  'chiến lược',
  'tổ chức',
  'năng lực',
  'công nghệ',
  'Projects',
  'Overview',
  'Timeline',
  'Direction',
  'Structure',
  'Profile',
  'Services',
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapPhraseMatch(
  source: string,
  phrase: string,
  accentClass: string,
): string | null {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(${escaped})`, 'i');
  const match = pattern.exec(source);
  if (!match || match.index < 0) return null;

  const before = source.slice(0, match.index);
  const matched = match[1];
  const after = source.slice(match.index + matched.length);
  return `${escapeHtml(before)}<span class="${accentClass}">${escapeHtml(matched)}</span>${escapeHtml(after)}`;
}

/**
 * Formats a section or top-level page heading with consistent 2-tone CIC orange accent markup.
 *
 * Resolution priority:
 * 1. Existing inline color markup authored in CMS (preserved as-is, sanitized)
 * 2. Explicit CMS bracket syntax `[[highlighted text]]`
 * 3. Explicit `options.highlight` substring
 * 4. Curated multi-word priority phrases (VI/EN)
 * 5. Conjunction split (`&`, `và`, `and`)
 * 6. Domain keywords (VI/EN)
 * 7. Trailing word(s) fallback for custom plain-text headings (>= 2 words)
 */
export function formatAccentHeadingHtml(
  rawTitle: string | null | undefined,
  options?: FormatAccentHeadingOptions,
): string {
  const input = (rawTitle ?? '').trim();
  if (!input) return '';

  const accentClass = options?.dark ? 'text-orange-500' : 'text-orange-600';

  // 1. Preserve CMS-authored colored spans
  if (EXISTING_COLOR_MARKUP_RE.test(input)) {
    return sanitizeInlineTextHtml(input);
  }

  // 2. Explicit [[highlight]] syntax from CMS plain text
  if (/\[\[[^\[\]]+\]\]/.test(input)) {
    const html = input.replace(
      BRACKET_HIGHLIGHT_RE,
      (_, inner: string) => `<span class="${accentClass}">${escapeHtml(inner.trim())}</span>`,
    );
    return sanitizeInlineTextHtml(html);
  }

  // Normalize bare line breaks / preserve <br> splits while keeping plain text safe
  const hasInlineTags = /<[a-z][\s\S]*>/i.test(input);
  if (hasInlineTags) {
    return sanitizeInlineTextHtml(input);
  }

  // 3. Caller-supplied explicit highlight substring
  if (options?.highlight?.trim()) {
    const matched = wrapPhraseMatch(input, options.highlight.trim(), accentClass);
    if (matched) return sanitizeInlineTextHtml(matched);
  }

  // 4a. Multi-word priority phrases
  for (const phrase of PRIORITY_PHRASES) {
    const matched = wrapPhraseMatch(input, phrase, accentClass);
    if (matched) return sanitizeInlineTextHtml(matched);
  }

  // 4b. Conjunction split (`&`, `và`, `and`)
  const conjMatch = /^(.+?\s+(?:&|và|and)\s+)(.+)$/i.exec(input);
  if (conjMatch) {
    const prefix = conjMatch[1];
    const suffix = conjMatch[2].trim();
    if (suffix.length > 0) {
      return sanitizeInlineTextHtml(
        `${escapeHtml(prefix)}<span class="${accentClass}">${escapeHtml(suffix)}</span>`,
      );
    }
  }

  // 4c. Single/short domain keywords
  for (const keyword of DOMAIN_KEYWORDS) {
    const matched = wrapPhraseMatch(input, keyword, accentClass);
    if (matched) return sanitizeInlineTextHtml(matched);
  }

  // 5. Trailing words fallback for custom multi-word headings
  const words = input.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const highlightCount = words.length >= 4 ? 2 : 1;
    const prefix = words.slice(0, words.length - highlightCount).join(' ');
    const suffix = words.slice(words.length - highlightCount).join(' ');
    return sanitizeInlineTextHtml(
      `${escapeHtml(prefix)} <span class="${accentClass}">${escapeHtml(suffix)}</span>`,
    );
  }

  return sanitizeInlineTextHtml(escapeHtml(input));
}
