export type RichTextEmbedAlignment = 'left' | 'center' | 'right' | 'full';

export type RichTextSegment =
  | { kind: 'html'; html: string }
  | {
      kind: 'cta' | 'form';
      referenceId: string;
      label: string;
      alignment: RichTextEmbedAlignment;
    };

export interface RichTextPortalEmbed {
  slotId: string;
  kind: 'cta' | 'form';
  referenceId: string;
  label: string;
  alignment: RichTextEmbedAlignment;
}

export interface RichTextPortalExtraction {
  htmlWithSlots: string;
  embeds: RichTextPortalEmbed[];
  hasNestedEmbed: boolean;
}

interface MatchedEmbedSpan {
  start: number;
  end: number;
  kind: 'cta' | 'form';
  referenceId: string;
  label: string;
  alignment: RichTextEmbedAlignment;
}

const EMBED_OPEN_PATTERN =
  /<div\b([^>]*\bdata-cms-reference=["'](cta|form)["'][^>]*)>|(?:<p[^>]*>\s*)?\{\{\s*(cta|form)\s*:\s*([a-zA-Z0-9_-]+)\s*\}\}(?:\s*<\/p>)?/gi;

const CONTAINER_TAG_RE =
  /<\/?(?:div|section|article|aside|details|blockquote|figure|td|th|li)\b[^>]*>/gi;

const DIV_TAG_RE = /<\/?div\b[^>]*>/gi;

function extractAttr(attrs: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = attrs.match(new RegExp(`\\b${escaped}=["']([^"']*)["']`, 'i'));
  return match?.[1]?.trim() || '';
}

function normalizeAlignment(raw: string, kind: 'cta' | 'form'): RichTextEmbedAlignment {
  if (raw === 'left' || raw === 'center' || raw === 'right' || raw === 'full') {
    return raw;
  }
  return kind === 'cta' ? 'center' : 'full';
}

function findMatchingDivClose(html: string, contentStart: number): { closeStart: number; closeEnd: number } | null {
  DIV_TAG_RE.lastIndex = contentStart;
  let depth = 1;
  let token: RegExpExecArray | null;

  while ((token = DIV_TAG_RE.exec(html)) !== null) {
    const raw = token[0];
    if (/^<\/div/i.test(raw)) {
      depth -= 1;
      if (depth === 0) {
        return { closeStart: token.index, closeEnd: token.index + raw.length };
      }
    } else if (!/\/>$/.test(raw)) {
      depth += 1;
    }
  }

  return null;
}

function scanEmbedSpans(html: string): MatchedEmbedSpan[] {
  const spans: MatchedEmbedSpan[] = [];
  let cursor = 0;

  EMBED_OPEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = EMBED_OPEN_PATTERN.exec(html)) !== null) {
    if (match.index < cursor) continue;

    const attrs = match[1];
    const divKind = match[2]?.toLowerCase() as 'cta' | 'form' | undefined;
    const shortcodeKind = match[3]?.toLowerCase() as 'cta' | 'form' | undefined;
    const shortcodeId = match[4]?.trim() || '';

    if (divKind && attrs) {
      const openEnd = match.index + match[0].length;
      const closing = /\/>$/.test(match[0]) ? { closeStart: openEnd, closeEnd: openEnd } : findMatchingDivClose(html, openEnd);
      if (!closing) {
        cursor = openEnd;
        EMBED_OPEN_PATTERN.lastIndex = cursor;
        continue;
      }

      const innerHtml = html.slice(openEnd, closing.closeStart);
      const referenceId =
        extractAttr(attrs, `data-${divKind}-id`) || extractAttr(attrs, 'data-reference-id');
      const label =
        extractAttr(attrs, 'data-reference-label') || innerHtml.replace(/<[^>]+>/g, '').trim();
      const alignment = normalizeAlignment(extractAttr(attrs, 'data-reference-alignment'), divKind);

      if (referenceId) {
        spans.push({
          start: match.index,
          end: closing.closeEnd,
          kind: divKind,
          referenceId,
          label,
          alignment,
        });
      }

      cursor = closing.closeEnd;
      EMBED_OPEN_PATTERN.lastIndex = cursor;
    } else if (shortcodeKind && shortcodeId) {
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        kind: shortcodeKind,
        referenceId: shortcodeId,
        label: '',
        alignment: shortcodeKind === 'cta' ? 'center' : 'full',
      });
      cursor = match.index + match[0].length;
    }
  }

  return spans;
}

function advanceContainerDepth(slice: string, currentDepth: number): number {
  let depth = currentDepth;
  CONTAINER_TAG_RE.lastIndex = 0;
  let tagMatch: RegExpExecArray | null;

  while ((tagMatch = CONTAINER_TAG_RE.exec(slice)) !== null) {
    const raw = tagMatch[0];
    if (/^<\//.test(raw)) {
      depth = Math.max(0, depth - 1);
    } else if (!/\/>$/.test(raw)) {
      depth += 1;
    }
  }

  return depth;
}

export function hasRichTextEmbeds(html: string): boolean {
  if (!html) return false;
  return /data-cms-reference=["'](?:cta|form)["']|\{\{\s*(?:cta|form)\s*:/i.test(html);
}

export function parseRichTextEmbeds(html: string): RichTextSegment[] {
  if (!html) return [];
  if (!hasRichTextEmbeds(html)) {
    return [{ kind: 'html', html }];
  }

  const spans = scanEmbedSpans(html);
  if (spans.length === 0) {
    return [{ kind: 'html', html }];
  }

  const segments: RichTextSegment[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start > cursor) {
      const before = html.slice(cursor, span.start);
      if (before.trim()) {
        segments.push({ kind: 'html', html: before });
      }
    }
    segments.push({
      kind: span.kind,
      referenceId: span.referenceId,
      label: span.label,
      alignment: span.alignment,
    });
    cursor = span.end;
  }

  if (cursor < html.length) {
    const rest = html.slice(cursor);
    if (rest.trim()) {
      segments.push({ kind: 'html', html: rest });
    }
  }

  return segments;
}

/**
 * Extracts CTA/Form embeds while preserving enclosing containers (`<div>`, `<details>`, grid cards, etc.)
 * via stable slot placeholders so nested embeds mount inside their parent containers instead of breaking HTML balance.
 */
export function extractRichTextEmbedsForPortal(html: string): RichTextPortalExtraction {
  if (!html || !hasRichTextEmbeds(html)) {
    return { htmlWithSlots: html || '', embeds: [], hasNestedEmbed: false };
  }

  const spans = scanEmbedSpans(html);
  if (spans.length === 0) {
    return { htmlWithSlots: html, embeds: [], hasNestedEmbed: false };
  }

  let htmlWithSlots = '';
  const embeds: RichTextPortalEmbed[] = [];
  let cursor = 0;
  let depth = 0;
  let hasNestedEmbed = false;

  spans.forEach((span, idx) => {
    const before = html.slice(cursor, span.start);
    depth = advanceContainerDepth(before, depth);
    if (depth > 0) {
      hasNestedEmbed = true;
    }

    const slotId = `cic-embed-slot-${idx}`;
    htmlWithSlots += before;
    htmlWithSlots += `<div data-cic-embed-slot="${slotId}" class="cic-embed-slot"></div>`;
    embeds.push({
      slotId,
      kind: span.kind,
      referenceId: span.referenceId,
      label: span.label,
      alignment: span.alignment,
    });

    cursor = span.end;
  });

  htmlWithSlots += html.slice(cursor);
  return { htmlWithSlots, embeds, hasNestedEmbed };
}
