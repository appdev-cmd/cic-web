/** Canonical origin for legacy CIC uploads and HTML content. */
export const CIC_ORIGIN = 'https://www.cic.com.vn';

const BARE_DOMAIN_MEDIA_RE =
  /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:vn|com|net|org|edu|gov|io|co|ai|dev|app|info|biz|tech|cloud|me|tv|us|uk|de|jp|sg|kr|fr|au|ca)(?:\/|$)/i;

const LOCAL_ASSET_PREFIX_RE = /^\/?(?:api\/media|uploads|banner_hero|logo|assets)\//i;

const LAZY_IMG_ATTR_PRIORITY = [
  'data-src',
  'data-lazy-src',
  'data-original',
  'data-actualsrc',
  'data-orig-file',
  'data-large-file',
  'data-url',
  'data-image',
  'data-srcset',
  'data-lazy-srcset',
  'srcset',
] as const;

const PROTECTED_TAG_RE = /^(?:pre|code|kbd|samp|script|style|textarea)$/i;
const IMG_TAG_RE = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const SOURCE_TAG_RE = /<source\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

interface ParsedHtmlAttr {
  name: string;
  value: string | null;
}

function encodeUrlSpaces(url: string): string {
  return url.includes(' ') ? url.replace(/ /g, '%20') : url;
}

function decodeBasicHtmlAttrEntities(value: string): string {
  return value
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function escapeHtmlAttrValue(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseTagAttributes(attrString: string): ParsedHtmlAttr[] {
  const attrs: ParsedHtmlAttr[] = [];
  const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrString)) !== null) {
    const name = match[1];
    const rawValue =
      match[2] !== undefined
        ? match[2]
        : match[3] !== undefined
          ? match[3]
          : match[4] !== undefined
            ? match[4]
            : null;
    attrs.push({
      name: name.toLowerCase(),
      value: rawValue !== null ? decodeBasicHtmlAttrEntities(rawValue) : null,
    });
  }
  return attrs;
}

function serializeTagAttributes(attrs: ParsedHtmlAttr[]): string {
  return attrs
    .map((attr) =>
      attr.value === null ? attr.name : `${attr.name}="${escapeHtmlAttrValue(attr.value)}"`,
    )
    .join(' ');
}

function isUnsafeScriptScheme(url: string): boolean {
  return /^(?:javascript|vbscript):/i.test(url.trim());
}

/**
 * Normalizes legacy CIC relative paths, bare domain paths, protocol-relative URLs,
 * and local Next.js asset routes into canonical, fetchable URLs.
 */
export function normalizeMediaUrl(value: string | null | undefined): string {
  if (!value) return '';
  const raw = String(value).trim();
  if (!raw) return '';

  // Recover local Next.js media/static routes if previously prefixed with legacy CIC origin
  const mangledLocal = raw.match(
    /^https?:\/\/(?:www\.)?cic\.com\.vn(\/(?:api\/media|uploads|banner_hero|logo|assets)\/.*)$/i,
  );
  if (mangledLocal?.[1]) return encodeUrlSpaces(mangledLocal[1]);

  // Preserve local Next.js API media routes and local public assets as root-relative URLs
  if (LOCAL_ASSET_PREFIX_RE.test(raw)) {
    return encodeUrlSpaces(`/${raw.replace(/^\/+/, '')}`);
  }

  if (/^(?:data|blob):/i.test(raw)) return raw;
  if (raw.startsWith('//')) return encodeUrlSpaces(`https:${raw}`);

  // Upgrade legacy http CIC origin to https to prevent mixed-content blocks
  if (/^http:\/\/(?:www\.)?cic\.com\.vn(\/.*)?$/i.test(raw)) {
    const pathPart = raw.replace(/^http:\/\/(?:www\.)?cic\.com\.vn/i, '');
    return encodeUrlSpaces(`${CIC_ORIGIN}${pathPart || ''}`);
  }

  if (/^https?:\/\//i.test(raw)) return encodeUrlSpaces(raw);

  // Preserve protocol-less bare domains such as dutoancic.vn/sanpham/anh/2020/tt10.jpeg
  const strippedDot = raw.replace(/^(?:\.\.?\/)+/, '');
  if (!raw.startsWith('/') && BARE_DOMAIN_MEDIA_RE.test(strippedDot)) {
    return encodeUrlSpaces(`https://${strippedDot}`);
  }

  const cleanedRelative = strippedDot.replace(/^\/+/, '');
  if (!cleanedRelative) return '';
  return encodeUrlSpaces(`${CIC_ORIGIN}/${cleanedRelative}`);
}

/**
 * Returns true if an `<img>` src is empty or a lazy-loading placeholder (SVG data URI, 1x1 GIF/PNG spacer).
 */
export function isPlaceholderImageSrc(src: string | null | undefined): boolean {
  if (!src) return true;
  const trimmed = src.trim();
  if (!trimmed || trimmed === '#' || /^about:blank$/i.test(trimmed)) return true;
  if (/^data:image\/svg\+xml/i.test(trimmed)) return true;
  if (/^data:image\/gif;base64,/i.test(trimmed)) {
    return trimmed.includes('R0lGODlhAQAB') || trimmed.length < 220;
  }
  if (/^data:image\/png;base64,/i.test(trimmed)) {
    return trimmed.length < 180;
  }
  return false;
}

function splitSrcsetCandidates(srcset: string): string[] {
  const smartSplit = srcset
    .split(/,\s+(?=(?:https?:\/\/|\/\/|\/|\.\.?\/|data:|[a-z0-9_.-]+\/))/i)
    .map((part) => part.trim())
    .filter(Boolean);
  if (smartSplit.length > 1) return smartSplit;

  const trimmed = srcset.trim();
  if (!trimmed) return [];

  // Fallback for descriptor-delimited candidates when URLs share simple comma formatting
  const byDescriptor = trimmed
    .split(/(?<=\s\d+(?:\.\d+)?[wx])\s*,\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  if (byDescriptor.length > 1) return byDescriptor;

  return [trimmed];
}

/**
 * Safely extracts the first non-placeholder URL from an HTML `srcset` attribute,
 * preserving commas inside CDN transform URLs (e.g. `w_800,q_auto`).
 */
export function extractFirstSrcsetUrl(srcset: string | null | undefined): string {
  if (!srcset) return '';
  const candidates = splitSrcsetCandidates(srcset);
  for (const candidate of candidates) {
    const urlPart = candidate.replace(/\s+\d+(?:\.\d+)?[wx]$/i, '').trim();
    if (urlPart && !isPlaceholderImageSrc(urlPart)) {
      return urlPart;
    }
  }
  return '';
}

function normalizeSrcsetAttribute(srcset: string): string {
  const candidates = splitSrcsetCandidates(srcset);
  const normalized: string[] = [];
  for (const candidate of candidates) {
    const descMatch = candidate.match(/^(.*?)(\s+\d+(?:\.\d+)?[wx])$/i);
    const rawUrl = (descMatch ? descMatch[1] : candidate).trim();
    const descriptor = descMatch ? descMatch[2] : '';
    if (!rawUrl || isPlaceholderImageSrc(rawUrl)) continue;
    if (isUnsafeScriptScheme(rawUrl)) continue;
    const resolvedUrl = normalizeMediaUrl(rawUrl);
    if (resolvedUrl) normalized.push(`${resolvedUrl}${descriptor}`);
  }
  return normalized.join(', ');
}

/**
 * Removes inline CSS declarations commonly injected by lazy-loaders that hide an `<img>`
 * (e.g. `display: none`, `visibility: hidden`, `opacity: 0`, `width: 0`, `height: 0`).
 */
export function stripHiddenImgStyles(style: string | null | undefined): string {
  if (!style) return '';
  const kept: string[] = [];
  for (const decl of style.split(';')) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim().toLowerCase().replace(/\s*!important$/i, '').trim();

    if (prop === 'display' && val === 'none') continue;
    if (prop === 'visibility' && val === 'hidden') continue;
    if (prop === 'opacity' && /^(?:0+(?:\.0+)?|0+%)$/.test(val)) continue;
    if ((prop === 'width' || prop === 'height') && /^0+(?:\.0+)?(?:px|%|em|rem)?$/.test(val)) continue;

    kept.push(trimmed);
  }
  return kept.join('; ');
}

function resolveAttrValue(attrs: ParsedHtmlAttr[], name: string): string | null {
  const found = attrs.find((attr) => attr.name === name);
  return found?.value ?? null;
}

function normalizeSingleImgTag(imgTag: string): { html: string; resolvedSrc: string } {
  const match = imgTag.match(/^<img\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?\s*>$/i);
  if (!match) return { html: imgTag, resolvedSrc: '' };

  const attrs = parseTagAttributes(match[1]);
  let srcAttr = attrs.find((a) => a.name === 'src');
  const originalSrc = srcAttr?.value ?? '';
  let currentSrc = originalSrc.trim();
  let promotedFromLazy = false;
  let mutated = false;

  if (!currentSrc || isPlaceholderImageSrc(currentSrc)) {
    for (const candidateName of LAZY_IMG_ATTR_PRIORITY) {
      const candidateVal = resolveAttrValue(attrs, candidateName);
      if (!candidateVal) continue;
      const extracted = candidateName.endsWith('srcset')
        ? extractFirstSrcsetUrl(candidateVal)
        : candidateVal.trim();
      if (extracted && !isPlaceholderImageSrc(extracted)) {
        currentSrc = extracted;
        promotedFromLazy = true;
        mutated = true;
        break;
      }
    }
  }

  if (currentSrc && !isUnsafeScriptScheme(currentSrc)) {
    const normalizedSrc = normalizeMediaUrl(currentSrc);
    if (normalizedSrc !== currentSrc || normalizedSrc !== originalSrc) {
      mutated = true;
    }
    currentSrc = normalizedSrc;
  }

  if (currentSrc) {
    if (srcAttr) {
      if (srcAttr.value !== currentSrc) {
        srcAttr.value = currentSrc;
        mutated = true;
      }
    } else {
      attrs.unshift({ name: 'src', value: currentSrc });
      srcAttr = attrs[0];
      mutated = true;
    }
  }

  const filteredAttrs: ParsedHtmlAttr[] = [];
  for (const attr of attrs) {
    if (attr.name === 'srcset' && attr.value) {
      const normalizedSrcset = normalizeSrcsetAttribute(attr.value);
      if (normalizedSrcset !== attr.value) mutated = true;
      if (normalizedSrcset) {
        filteredAttrs.push({ name: 'srcset', value: normalizedSrcset });
      }
      continue;
    }

    if (attr.name === 'width' || attr.name === 'height') {
      const dim = (attr.value ?? '').trim().toLowerCase();
      const isZeroDim = /^0+(?:\.0+)?(?:px)?$/.test(dim);
      const isSpacerDim = promotedFromLazy && /^1(?:px)?$/.test(dim);
      if (isZeroDim || isSpacerDim) {
        mutated = true;
        continue;
      }
    }

    if (attr.name === 'style' && attr.value !== null) {
      const cleanedStyle = stripHiddenImgStyles(attr.value);
      if (cleanedStyle !== attr.value) mutated = true;
      if (cleanedStyle) {
        filteredAttrs.push({ name: 'style', value: cleanedStyle });
      }
      continue;
    }

    filteredAttrs.push(attr);
  }

  if (!mutated) {
    return {
      html: imgTag,
      resolvedSrc: currentSrc,
    };
  }

  const serialized = serializeTagAttributes(filteredAttrs);
  return {
    html: serialized ? `<img ${serialized}>` : '<img>',
    resolvedSrc: currentSrc,
  };
}

/**
 * Unwraps `<picture>`, recovers lazy-loaded `data-src` / `data-lazy-src` / `data-original` / `srcset`,
 * strips hidden lazy styles (`display:none`, `opacity:0`, `width="0"`), unwraps unique `<noscript><img>`,
 * and normalizes legacy media URLs across `<img>`, `<source>`, `<video>`, and `<audio>`.
 */
export function normalizeHtmlMediaAndImages(html: string | null | undefined): string {
  if (!html) return '';
  let output = String(html);

  // Pass A: Unwrap <picture> elements, transferring valid <source> media URLs if inner <img> lacks a real src
  if (/<picture\b/i.test(output)) {
    output = output.replace(/<picture\b[^>]*>([\s\S]*?)<\/picture>/gi, (full, inner: string) => {
      const imgMatch = inner.match(IMG_TAG_RE);
      if (!imgMatch) return full;

      let imgTag = imgMatch[0];
      const normalizedImg = normalizeSingleImgTag(imgTag);
      if (normalizedImg.resolvedSrc && !isPlaceholderImageSrc(normalizedImg.resolvedSrc)) {
        return normalizedImg.html;
      }

      const sourceMatches = inner.match(SOURCE_TAG_RE) ?? [];
      for (const sourceTag of sourceMatches) {
        const attrMatch = sourceTag.match(/^<source\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?\s*>$/i);
        if (!attrMatch) continue;
        const sourceAttrs = parseTagAttributes(attrMatch[1]);
        let candidateUrl = '';
        for (const attrName of ['srcset', 'data-srcset', 'src', 'data-src']) {
          const val = resolveAttrValue(sourceAttrs, attrName);
          if (!val) continue;
          candidateUrl = attrName.includes('srcset') ? extractFirstSrcsetUrl(val) : val.trim();
          if (candidateUrl && !isPlaceholderImageSrc(candidateUrl)) break;
          candidateUrl = '';
        }
        if (candidateUrl) {
          const parsedImg = imgTag.match(/^<img\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?\s*>$/i);
          if (parsedImg) {
            const imgAttrs = parseTagAttributes(parsedImg[1]).filter((a) => a.name !== 'src');
            imgAttrs.unshift({ name: 'src', value: candidateUrl });
            imgTag = `<img ${serializeTagAttributes(imgAttrs)} />`;
            return normalizeSingleImgTag(imgTag).html;
          }
        }
      }

      return normalizedImg.html;
    });
  }

  // Pass B: Unwrap <noscript> containing only a fallback <img> when not duplicating a preceding lazy <img>
  if (/<noscript\b/i.test(output)) {
    output = output.replace(
      /<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi,
      (full, inner: string, offset: number, wholeStr: string) => {
        const trimmed = inner.trim();
        const pureImgOnly =
          /^(?:<(?:figure|a)\b[^>]*>\s*)*<img\b(?:[^>"']|"[^"]*"|'[^']*')*>(?:\s*<\/(?:figure|a)>)*$/i.test(
            trimmed,
          );
        if (!pureImgOnly) return full;

        const imgMatch = trimmed.match(IMG_TAG_RE);
        if (!imgMatch) return full;
        const resolved = normalizeSingleImgTag(imgMatch[0]);
        if (!resolved.resolvedSrc || isUnsafeScriptScheme(resolved.resolvedSrc)) return full;

        const precedingRaw = wholeStr.slice(Math.max(0, offset - 800), offset);
        const normalizedPreceding = precedingRaw.replace(
          IMG_TAG_RE,
          (prevImg) => normalizeSingleImgTag(prevImg).html,
        );
        if (
          precedingRaw.includes(resolved.resolvedSrc) ||
          normalizedPreceding.includes(resolved.resolvedSrc)
        ) {
          return full;
        }
        return trimmed;
      },
    );
  }

  // Pass C: Normalize every <img> tag (lazy attr promotion, hidden style removal, URL normalization)
  output = output.replace(IMG_TAG_RE, (imgTag) => normalizeSingleImgTag(imgTag).html);

  // Pass D: Normalize src / poster on <source>, <video>, <audio>
  output = output.replace(
    /(<(?:source|video|audio)\b[^>]*?\b(?:src|poster)\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi,
    (full, prefix: string, dq: string | undefined, sq: string | undefined) => {
      const quote = dq !== undefined ? '"' : "'";
      const rawUrl = dq !== undefined ? dq : (sq ?? '');
      if (!rawUrl || isUnsafeScriptScheme(rawUrl)) return full;
      const normalized = normalizeMediaUrl(rawUrl);
      return `${prefix}${quote}${escapeHtmlAttrValue(normalized)}${quote}`;
    },
  );

  return output;
}

function isDigitExponentMatch(text: string, matchStart: number, matchEnd: number, inner: string): boolean {
  const beforeChar = matchStart > 0 ? text[matchStart - 1] : '';
  const afterChar = matchEnd < text.length ? text[matchEnd] : '';
  if (/\d/.test(beforeChar) && /^\d/.test(inner)) return true;
  if (/\d$/.test(inner) && /\d/.test(afterChar)) return true;
  return false;
}

function convertMarkdownProseSegment(segment: string): string {
  if (!segment.includes('**')) return segment;

  let out = segment.replace(
    /(?<!\*)\*\*\*(?=\S)([^\n]+?)(?<=\S)\*\*\*(?!\*)/g,
    (full, inner: string, offset: number, source: string) => {
      if (inner.startsWith('*') || inner.endsWith('*') || inner.includes('***')) return full;
      if (isDigitExponentMatch(source, offset, offset + full.length, inner)) return full;
      return `<strong><em>${inner}</em></strong>`;
    },
  );

  out = out.replace(
    /(?<!\*)\*\*(?=\S)([^\n]+?)(?<=\S)\*\*(?!\*)/g,
    (full, inner: string, offset: number, source: string) => {
      if (inner.startsWith('*') || inner.endsWith('*') || inner.includes('**')) return full;
      if (isDigitExponentMatch(source, offset, offset + full.length, inner)) return full;
      return `<strong>${inner}</strong>`;
    },
  );

  return out;
}

function convertMarkdownTextNodePreservingInlineBackticks(textNode: string): string {
  if (!textNode.includes('**')) return textNode;
  const parts = textNode.split(/(`[^`\n]+`)/g);
  return parts
    .map((part) => (part.startsWith('`') && part.endsWith('`') ? part : convertMarkdownProseSegment(part)))
    .join('');
}

function collapseRedundantStarsAroundInlineTags(html: string): string {
  // Collapse **<strong>...</strong>** or **<b>...</b>** outside protected code/pre blocks
  const TOKEN_RE = /(<[^>]+>|[^<]+)/g;
  const tokens = html.match(TOKEN_RE) ?? [];
  let protectedDepth = 0;

  // Rebuild with protected-region markers so we only post-process safe prose segments
  const safeChunks: Array<{ protected: boolean; value: string }> = [];

  for (const token of tokens) {
    if (token.startsWith('<')) {
      const closeMatch = token.match(/^<\/([a-z0-9-]+)\s*>$/i);
      const openMatch = token.match(/^<([a-z0-9-]+)\b[^>]*>$/i);
      if (closeMatch && PROTECTED_TAG_RE.test(closeMatch[1])) {
        safeChunks.push({ protected: true, value: token });
        protectedDepth = Math.max(0, protectedDepth - 1);
        continue;
      }
      if (openMatch && PROTECTED_TAG_RE.test(openMatch[1]) && !/\/>$/.test(token)) {
        protectedDepth += 1;
        safeChunks.push({ protected: true, value: token });
        continue;
      }
    }
    safeChunks.push({ protected: protectedDepth > 0, value: token });
  }

  let rebuilt = '';
  let openProse = '';

  const flushProse = () => {
    if (!openProse) return;
    let processed = openProse.replace(
      /(?<!\*)\*\*<(strong|b)\b[^>]*>([^<]*)<\/\1>\*\*(?!\*)/gi,
      (_m, tag: string, inner: string) => `<${tag.toLowerCase()}>${inner}</${tag.toLowerCase()}>`,
    );
    processed = processed.replace(
      /(?<!\*)\*\*<(em|i|span|a|u|mark|small)\b([^>]*)>([^<]*)<\/\1>\*\*(?!\*)/gi,
      (_m, tag: string, attrs: string, inner: string) =>
        `<strong><${tag.toLowerCase()}${attrs}>${inner}</${tag.toLowerCase()}></strong>`,
    );
    rebuilt += processed;
    openProse = '';
  };

  for (const chunk of safeChunks) {
    if (chunk.protected) {
      flushProse();
      rebuilt += chunk.value;
    } else {
      openProse += chunk.value;
    }
  }
  flushProse();

  return rebuilt;
}

/**
 * Converts stray inline Markdown `**bold**` and `***bold italic***` inside HTML text nodes
 * while strictly skipping `<pre>`, `<code>`, `<kbd>`, `<samp>`, `<script>`, `<style>`, `<textarea>`,
 * inline backticks, HTML attributes, masked phones (`0975****39`), and math expressions (`2**3 + 4**5`).
 */
export function convertInlineMarkdownBoldInHtml(html: string | null | undefined): string {
  if (!html || !html.includes('**')) return html ?? '';

  const tokens = html.match(/(<[^>]+>|[^<]+)/g);
  if (!tokens) return html;

  let protectedDepth = 0;
  const converted = tokens
    .map((token) => {
      if (token.startsWith('<')) {
        const closeMatch = token.match(/^<\/([a-z0-9-]+)\s*>$/i);
        const openMatch = token.match(/^<([a-z0-9-]+)\b[^>]*>$/i);
        if (closeMatch && PROTECTED_TAG_RE.test(closeMatch[1])) {
          protectedDepth = Math.max(0, protectedDepth - 1);
        } else if (openMatch && PROTECTED_TAG_RE.test(openMatch[1]) && !/\/>$/.test(token)) {
          protectedDepth += 1;
        }
        return token;
      }

      if (protectedDepth > 0) return token;
      return convertMarkdownTextNodePreservingInlineBackticks(token);
    })
    .join('');

  return collapseRedundantStarsAroundInlineTags(converted);
}

/**
 * Escapes plain text pasted into CKEditor into paragraph HTML and converts `**bold**` / `***bold italic***`.
 */
export function convertPlainTextMarkdownBoldToHtml(plainText: string): string {
  if (!plainText) return '';
  const escaped = plainText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const paragraphs = escaped
    .split(/\r?\n\s*\r?\n/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p>${para.replace(/\r?\n/g, '<br />')}</p>`);

  const html = paragraphs.length > 0 ? paragraphs.join('\n') : `<p>${escaped.replace(/\r?\n/g, '<br />')}</p>`;
  return convertInlineMarkdownBoldInHtml(html);
}

/**
 * Full safe normalization pass for rich-text HTML: normalizes media URLs, recovers nested/lazy `<img>`,
 * and converts stray inline Markdown bold markers without altering code blocks or attributes.
 */
export function normalizeRichTextHtml(html: string | null | undefined): string {
  if (!html) return '';
  return convertInlineMarkdownBoldInHtml(normalizeHtmlMediaAndImages(html));
}
