export type RichTextEmbedAlignment = 'left' | 'center' | 'right' | 'full';

export type RichTextSegment =
  | { kind: 'html'; html: string }
  | {
      kind: 'cta' | 'form';
      referenceId: string;
      label: string;
      alignment: RichTextEmbedAlignment;
    };

// Matches either CKEditor's serialized <div ... data-cms-reference="cta|form" ...>...</div>
// or raw shortcodes {{cta:code}} / {{form:code}} (optionally wrapped in a <p>).
const EMBED_PATTERN =
  /<div\b([^>]*\bdata-cms-reference=["'](cta|form)["'][^>]*)>([\s\S]*?)<\/div>|(?:<p[^>]*>\s*)?\{\{\s*(cta|form)\s*:\s*([a-zA-Z0-9_-]+)\s*\}\}(?:\s*<\/p>)?/gi;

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

export function hasRichTextEmbeds(html: string): boolean {
  if (!html) return false;
  return /data-cms-reference=["'](?:cta|form)["']|\{\{\s*(?:cta|form)\s*:/i.test(html);
}

export function parseRichTextEmbeds(html: string): RichTextSegment[] {
  if (!html) return [];
  if (!hasRichTextEmbeds(html)) {
    return [{ kind: 'html', html }];
  }

  const segments: RichTextSegment[] = [];
  let cursor = 0;

  EMBED_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = EMBED_PATTERN.exec(html)) !== null) {
    if (match.index > cursor) {
      const before = html.slice(cursor, match.index);
      if (before.trim()) {
        segments.push({ kind: 'html', html: before });
      }
    }

    const attrs = match[1];
    const divKind = match[2]?.toLowerCase() as 'cta' | 'form' | undefined;
    const innerHtml = match[3] || '';
    const shortcodeKind = match[4]?.toLowerCase() as 'cta' | 'form' | undefined;
    const shortcodeId = match[5]?.trim() || '';

    if (divKind && attrs) {
      const referenceId =
        extractAttr(attrs, `data-${divKind}-id`) ||
        extractAttr(attrs, 'data-reference-id');
      const label =
        extractAttr(attrs, 'data-reference-label') ||
        innerHtml.replace(/<[^>]+>/g, '').trim();
      const alignment = normalizeAlignment(extractAttr(attrs, 'data-reference-alignment'), divKind);

      if (referenceId) {
        segments.push({ kind: divKind, referenceId, label, alignment });
      }
    } else if (shortcodeKind && shortcodeId) {
      segments.push({
        kind: shortcodeKind,
        referenceId: shortcodeId,
        label: '',
        alignment: shortcodeKind === 'cta' ? 'center' : 'full',
      });
    }

    cursor = match.index + match[0].length;
  }

  if (cursor < html.length) {
    const rest = html.slice(cursor);
    if (rest.trim()) {
      segments.push({ kind: 'html', html: rest });
    }
  }

  return segments;
}
