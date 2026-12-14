/** Canonical origin for legacy CIC uploads and HTML content. */
export const CIC_ORIGIN = 'https://www.cic.com.vn';

const BARE_DOMAIN_MEDIA_RE =
  /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:vn|com|net|org|edu|gov|io|co|ai|dev|app|info|biz|tech|cloud|me|tv|us|uk|de|jp|sg|kr|fr|au|ca)(?:\/|$)/i;

const LOCAL_ASSET_PREFIX_RE =
  /^\/?(?:api\/media|uploads|images|upload_images|banner_hero|logo|assets)\//i;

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

const EXTENSION_CUSTOM_TAGS_RE =
  /<(grammarly-extension|grammarly-desktop-integration|lt-mirror|lt-highlighter)\b[^>]*>[\s\S]*?<\/\1>/gi;
const EXTENSION_MARKER_RE =
  /(?:^|[\s_-])(?:_?monica(?:-theme|-writing|-root)?|grammarly|lt-mirror|lt-highlighter|quillbot|coccoc-dict|liner-highlighter|loom-companion)/i;
const EXTENSION_WRAPPER_OPEN_RE =
  /<(div|span|section|aside)\b([^>]*\b(?:id|class)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)[^>]*)>/gi;

const DEFAULT_WHITE_BG_RE =
  /^(?:#fff(?:fff)?|white|transparent|rgba?\(\s*255\s*,\s*255\s*,\s*255(?:\s*,\s*1(?:\.0+)?)?\s*\)|rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\))$/i;
const DEFAULT_DARK_TEXT_RE =
  /^(?:#(?:000(?:000)?|111(?:111)?|222(?:222)?|333(?:333)?|1e293b|334155|0f172a|212529)|black|rgb\(\s*(?:0\s*,\s*0\s*,\s*0|51\s*,\s*51\s*,\s*51|33\s*,\s*37\s*,\s*41|30\s*,\s*41\s*,\s*59|51\s*,\s*65\s*,\s*85|15\s*,\s*23\s*,\s*42)\s*\))$/i;
const WEB_LEGACY_FONT_FAMILY_RE =
  /^(?:["']?(?:times new roman|times|serif|roboto|roboto fallback|arial|helvetica|helvetica neue|tahoma|verdana|segoe ui|sans-serif|system-ui|apple-system|blinkmacsystemfont|-apple-system)["']?(?:\s*,\s*)?)+$/i;
const COMPUTED_NOISE_STYLE_PROPS = new Set([
  'box-sizing',
  'orphans',
  'widows',
  '-webkit-text-stroke-width',
  'word-spacing',
  'caret-color',
  'tab-size',
]);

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

const REAL_STRUCTURAL_HTML_TAG_RE =
  /<(?:p|div|article|section|h[1-6]|ul|ol|li|table|figure|blockquote|img|iframe)\b/i;

const ENCODED_HTML_DOCUMENT_TAG_RE =
  /&lt;\/?(?:p|div|span|article|section|h[1-6]|ul|ol|li|table|img|strong|b|br|a|iframe|style)\b[\s\S]*?&gt;/i;

/**
 * Decodes legacy full-document entity-encoded HTML (`&lt;p ...&gt;`) back into raw HTML tags.
 * Only triggers when the string has zero real structural HTML tags and clearly contains
 * entity-encoded markup tags, so legitimate `&lt;` expressions inside code/prose remain untouched.
 */
export function decodeEntityEncodedHtmlDocument(html: string | null | undefined): string {
  if (!html) return '';
  let current = String(html);
  for (let pass = 0; pass < 2; pass++) {
    const trimmed = current.trim();
    if (!trimmed) break;
    if (REAL_STRUCTURAL_HTML_TAG_RE.test(trimmed)) break;
    if (!ENCODED_HTML_DOCUMENT_TAG_RE.test(trimmed)) break;

    const decoded = current
      .replace(/&amp;lt;/gi, '&lt;')
      .replace(/&amp;gt;/gi, '&gt;')
      .replace(/&amp;quot;/gi, '&quot;')
      .replace(/&amp;#34;/g, '&#34;')
      .replace(/&amp;#39;/g, '&#39;')
      .replace(/&amp;apos;/gi, '&apos;')
      .replace(/&amp;nbsp;/gi, '&nbsp;')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;|&#34;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");

    if (decoded === current) break;
    current = decoded;
  }
  return current;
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

function normalizeLegacyLocalPrefix(urlPath: string): string {
  return urlPath
    .replace(/^(\/?)images\//i, '$1images/')
    .replace(/^(\/?)upload_images\//i, '$1upload_images/');
}

/**
 * Normalizes legacy CIC relative paths, bare domain paths, protocol-relative URLs,
 * local Next.js asset routes, and Supabase Storage URLs into canonical, fetchable URLs.
 */
export function normalizeMediaUrl(value: string | null | undefined): string {
  if (!value) return '';
  const raw = String(value).trim();
  if (!raw) return '';

  // Recover local Next.js media/static/legacy routes when prefixed with legacy CIC origin
  const mangledLocal = raw.match(
    /^https?:\/\/(?:www\.)?cic\.com\.vn(\/(?:api\/media|uploads|images|upload_images|banner_hero|logo|assets)\/.*)$/i,
  );
  if (mangledLocal?.[1]) return encodeUrlSpaces(normalizeLegacyLocalPrefix(mangledLocal[1]));

  // Preserve local Next.js API media routes, legacy local /images & /upload_images, and public assets
  const strippedDot = raw.replace(/^(?:\.\.?\/)+/, '');
  if (LOCAL_ASSET_PREFIX_RE.test(raw)) {
    return encodeUrlSpaces(normalizeLegacyLocalPrefix(`/${raw.replace(/^\/+/, '')}`));
  }
  if (!raw.startsWith('/') && LOCAL_ASSET_PREFIX_RE.test(strippedDot)) {
    return encodeUrlSpaces(normalizeLegacyLocalPrefix(`/${strippedDot.replace(/^\/+/, '')}`));
  }

  if (/^(?:data|blob):/i.test(raw)) return raw;
  if (raw.startsWith('//')) return encodeUrlSpaces(`https:${raw}`);

  // Upgrade legacy http CIC origin to https to prevent mixed-content blocks
  if (/^http:\/\/(?:www\.)?cic\.com\.vn(\/.*)?$/i.test(raw)) {
    const pathPart = raw.replace(/^http:\/\/(?:www\.)?cic\.com\.vn/i, '');
    return encodeUrlSpaces(`${CIC_ORIGIN}${pathPart || ''}`);
  }

  // Preserve Supabase Storage URLs and other HTTPS external URLs untouched
  if (/^https?:\/\//i.test(raw)) return encodeUrlSpaces(raw);

  // Preserve protocol-less bare domains such as dutoancic.vn/sanpham/anh/2020/tt10.jpeg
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
  let output = decodeEntityEncodedHtmlDocument(html);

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

function findMatchingTagClose(
  html: string,
  tagName: string,
  contentStart: number,
): { closeStart: number; closeEnd: number } | null {
  const tokenRe = new RegExp(`<\\/?${tagName}\\b[^>]*>`, 'gi');
  tokenRe.lastIndex = contentStart;
  let depth = 1;
  let token: RegExpExecArray | null;

  while ((token = tokenRe.exec(html)) !== null) {
    const raw = token[0];
    if (raw.startsWith('</')) {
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

/**
 * Strips browser-extension injected DOM overlays (e.g. Monica `_monica-theme-*` 4966px mirror nodes,
 * Grammarly, LanguageTool, QuillBot) and giant empty spacer `<div>` bombs without touching real content.
 */
export function stripBrowserExtensionAndSpacerJunk(html: string | null | undefined): string {
  if (!html) return '';
  let output = String(html).replace(EXTENSION_CUSTOM_TAGS_RE, '');

  // Pass 1: Depth-tracked removal of extension containers by id/class
  if (EXTENSION_MARKER_RE.test(output)) {
    let result = '';
    let cursor = 0;
    EXTENSION_WRAPPER_OPEN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = EXTENSION_WRAPPER_OPEN_RE.exec(output)) !== null) {
      if (match.index < cursor) continue;
      const tagName = match[1].toLowerCase();
      const attrString = match[2];
      const attrs = parseTagAttributes(attrString);
      const idVal = resolveAttrValue(attrs, 'id') ?? '';
      const clsVal = resolveAttrValue(attrs, 'class') ?? '';

      if (!EXTENSION_MARKER_RE.test(`${idVal} ${clsVal}`)) continue;

      const openEnd = match.index + match[0].length;
      if (/\/>$/.test(match[0])) {
        result += output.slice(cursor, match.index);
        cursor = openEnd;
        continue;
      }

      const closing = findMatchingTagClose(output, tagName, openEnd);
      result += output.slice(cursor, match.index);
      cursor = closing ? closing.closeEnd : openEnd;
      EXTENSION_WRAPPER_OPEN_RE.lastIndex = cursor;
    }

    result += output.slice(cursor);
    output = result;
  }

  // Pass 2: Depth-tracked removal of empty layout-bomb <div> spacers (height >= 200px or width >= 800px)
  if (/<div\b[^>]*\bstyle\s*=/i.test(output)) {
    const DIV_OPEN_STYLE_RE = /<div\b([^>]*\bstyle\s*=\s*(?:"[^"]*"|'[^']*')[^>]*)>/gi;
    let result = '';
    let cursor = 0;
    DIV_OPEN_STYLE_RE.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = DIV_OPEN_STYLE_RE.exec(output)) !== null) {
      if (match.index < cursor) continue;
      const attrs = parseTagAttributes(match[1]);
      const styleVal = resolveAttrValue(attrs, 'style') ?? '';
      const hMatch = styleVal.match(/(?:^|;)\s*height\s*:\s*(\d+(?:\.\d+)?)\s*px/i);
      const wMatch = styleVal.match(/(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)\s*px/i);
      const heightPx = hMatch ? Number.parseFloat(hMatch[1]) : 0;
      const widthPx = wMatch ? Number.parseFloat(wMatch[1]) : 0;

      if (heightPx < 200 && widthPx < 800) continue;

      const openEnd = match.index + match[0].length;
      const closing = findMatchingTagClose(output, 'div', openEnd);
      if (!closing) continue;

      const inner = output.slice(openEnd, closing.closeStart);
      const hasMediaOrWidget =
        /<(?:img|iframe|video|audio|table|hr|svg|canvas)\b|data-cms-reference=/i.test(inner);
      const plainText = inner
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;|\u00a0/gi, '')
        .trim();

      if (!hasMediaOrWidget && plainText.length === 0) {
        result += output.slice(cursor, match.index);
        cursor = closing.closeEnd;
        DIV_OPEN_STYLE_RE.lastIndex = cursor;
      }
    }

    result += output.slice(cursor);
    output = result;
  }

  return output;
}

const INLINE_LIST_BALANCE_TAG_RE = /^<\/?(span|strong|b|em|i|u)\b[^>]*>$/i;

function balanceInlineTagsAcrossLines(rawLines: string[]): string[] {
  const openStack: Array<{ tag: string; openHtml: string }> = [];
  const balanced: string[] = [];

  for (const rawLine of rawLines) {
    const prefix = openStack.map((item) => item.openHtml).join('');
    const tokens = rawLine.match(/(<[^>]+>|[^<]+)/g) ?? [];
    for (const token of tokens) {
      if (!token.startsWith('<') || !INLINE_LIST_BALANCE_TAG_RE.test(token)) continue;
      const closeMatch = token.match(/^<\/([a-z0-9-]+)\s*>$/i);
      if (closeMatch) {
        const tag = closeMatch[1].toLowerCase();
        for (let i = openStack.length - 1; i >= 0; i--) {
          if (openStack[i].tag === tag) {
            openStack.splice(i, 1);
            break;
          }
        }
      } else if (!/\/>$/.test(token)) {
        const openMatch = token.match(/^<([a-z0-9-]+)\b/i);
        if (openMatch) {
          openStack.push({ tag: openMatch[1].toLowerCase(), openHtml: token });
        }
      }
    }
    const suffix = [...openStack]
      .reverse()
      .map((item) => `</${item.tag}>`)
      .join('');
    balanced.push(`${prefix}${rawLine}${suffix}`);
  }

  return balanced;
}

function stripLeadingListMarker(lineHtml: string, isOrdered: boolean): string {
  // Walk leading inline opening tags + whitespace so outer formatting stays balanced
  const match = lineHtml.match(/^((?:\s*<(?:span|strong|b|em|i|u)\b[^>]*>)*)\s*([\s\S]*)$/i);
  if (!match) return lineHtml;
  const leadingTags = match[1];
  const rest = match[2];
  const markerRe = isOrdered
    ? /^\d+\.(?:&nbsp;|\u00a0|\s)+/
    : /^(?:•|▪|◦|●|–|-)(?:&nbsp;|\u00a0|\s)+/;
  const strippedRest = rest.replace(markerRe, '');
  return `${leadingTags}${strippedRest}`.trim();
}

function extractPlainTextForListCheck(htmlFragment: string): string {
  return htmlFragment
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|\u00a0/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts `<p>` blocks made of `<br>`-separated fake bullets (`• ...<br>• ...`) or
 * sequential numbered lines (`1. ...<br>2. ...`) into semantic `<ul>`/`<ol>` lists.
 */
export function convertFakeBrListsToSemanticLists(html: string | null | undefined): string {
  if (!html || !/<p\b/i.test(html) || !/<br\b/i.test(html)) return html ?? '';

  return html.replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, (full, _attrs: string, inner: string) => {
    if (!/<br\b/i.test(inner)) return full;
    if (/<(?:div|table|img|figure|ul|ol|blockquote|pre)\b/i.test(inner)) return full;

    const rawLines = inner.split(/<br\s*\/?>/i).map((part) => part.trim());
    const balancedLines = balanceInlineTagsAcrossLines(rawLines).filter(
      (line) => extractPlainTextForListCheck(line).length > 0,
    );
    if (balancedLines.length < 2) return full;

    const plainLines = balancedLines.map(extractPlainTextForListCheck);
    const isBulletList = plainLines.every((text) => /^(?:•|▪|◦|●|–|-)\s+\S/.test(text));
    if (isBulletList) {
      const items = balancedLines
        .map((line) => `<li>${stripLeadingListMarker(line, false)}</li>`)
        .join('');
      return `<ul>${items}</ul>`;
    }

    const isOrderedList = plainLines.every((text, idx) => {
      const m = text.match(/^(\d+)\.\s+\S/);
      return Boolean(m && Number.parseInt(m[1], 10) === idx + 1);
    });
    if (isOrderedList) {
      const items = balancedLines
        .map((line) => `<li>${stripLeadingListMarker(line, true)}</li>`)
        .join('');
      return `<ol>${items}</ol>`;
    }

    return full;
  });
}

function stripJustifyOnHeadingTag(tag: string): string {
  return tag.replace(
    /(\bstyle\s*=\s*)(?:"([^"]*)"|'([^']*)')/i,
    (full, prefix: string, dq: string | undefined, sq: string | undefined) => {
      const quote = dq !== undefined ? '"' : "'";
      const rawStyle = dq !== undefined ? dq : (sq ?? '');
      const kept = rawStyle
        .split(';')
        .map((d) => d.trim())
        .filter((decl) => {
          if (!decl) return false;
          const colon = decl.indexOf(':');
          if (colon <= 0) return false;
          const prop = decl.slice(0, colon).trim().toLowerCase();
          const val = decl.slice(colon + 1).trim().toLowerCase();
          return !(prop === 'text-align' && val === 'justify');
        });
      if (kept.length === 0) return '';
      return `${prefix}${quote}${kept.join('; ')}${quote}`;
    },
  );
}

/**
 * Replaces isolated `&nbsp;` entities in prose text so lines wrap naturally,
 * strips `text-align: justify` from headings, and collapses consecutive empty spacer `<p>` tags.
 */
export function normalizeProseNbspAndEmptySpacers(html: string | null | undefined): string {
  if (!html) return '';

  const tokens = String(html).match(/(<[^>]+>|[^<]+)/g);
  if (!tokens) return html;

  let protectedDepth = 0;
  let output = tokens
    .map((token) => {
      if (token.startsWith('<')) {
        const closeMatch = token.match(/^<\/([a-z0-9-]+)\s*>$/i);
        const openMatch = token.match(/^<([a-z0-9-]+)\b[^>]*>$/i);
        if (closeMatch && PROTECTED_TAG_RE.test(closeMatch[1])) {
          protectedDepth = Math.max(0, protectedDepth - 1);
        } else if (openMatch && PROTECTED_TAG_RE.test(openMatch[1]) && !/\/>$/.test(token)) {
          protectedDepth += 1;
        }
        if (protectedDepth === 0 && /^<h[1-6]\b/i.test(token)) {
          return stripJustifyOnHeadingTag(token).replace(/\s+>/, '>');
        }
        return token;
      }

      if (protectedDepth > 0) return token;
      const nonSpace = token.replace(/&nbsp;|\u00a0/gi, '').trim();
      if (!nonSpace) return token;
      // Preserve intentional indentation only if text starts without normal prose words
      return token
        .replace(/(?:&nbsp;|\u00a0)+/gi, ' ')
        .replace(/ {2,}/g, ' ');
    })
    .join('');

  const EMPTY_P_RE =
    /<p\b[^>]*>(?:\s|&nbsp;|\u00a0|<br\s*\/?>|<\/?(?:span|strong|b|em|i|u)\b[^>]*>)*<\/p>/gi;
  // Collapse consecutive empty <p> spacers (2+ in a row)
  output = output.replace(
    new RegExp(`(?:${EMPTY_P_RE.source}\\s*){2,}`, 'gi'),
    '',
  );
  // Drop stray empty <p> spacers inside .btgrid columns
  output = output.replace(
    /(<div\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:btgrid|col-md-\d+|content)\b[^"']*["'][^>]*>[\s\S]*?)<\/div>/gi,
    (block) => block.replace(EMPTY_P_RE, ''),
  );
  // Drop trailing single empty <p> directly after images/lists/btgrid blocks
  output = output.replace(
    new RegExp(`(<\\/(?:ul|ol|figure|div)>\\s*)${EMPTY_P_RE.source}`, 'gi'),
    '$1',
  );

  return output;
}

function cleanPastedInlineStyle(
  style: string,
  tagName: string,
  className: string,
  hasWebClipboardNoise: boolean,
): string {
  const isLayoutContainer = /\b(?:btgrid|row|col|col-md-\d+|col-sm-\d+|col-lg-\d+)\b/i.test(className);
  const isStandardProseOrLayout =
    /^(?:p|h[1-6]|span|li|ul|ol|a|strong|b|em|i)$/.test(tagName) || isLayoutContainer;

  const kept: string[] = [];
  for (const decl of style.split(';')) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) continue;
    const prop = trimmed.slice(0, colon).trim().toLowerCase();
    const rawVal = trimmed.slice(colon + 1).trim();
    const val = rawVal.replace(/\s*!important$/i, '').trim().toLowerCase();

    if (COMPUTED_NOISE_STYLE_PROPS.has(prop)) continue;
    if (prop.startsWith('font-variant-') || prop.startsWith('text-decoration-') || prop.startsWith('mso-')) {
      continue;
    }
    if (prop === 'letter-spacing' && val === 'normal') continue;
    if (prop === 'font-style' && val === 'normal') continue;
    if (prop === 'text-transform' && val === 'none') continue;
    if (prop === 'text-indent' && /^0(?:px)?$/.test(val)) continue;
    if (prop === 'white-space' && val === 'normal') continue;
    if (prop === 'line-height' && val === 'normal') continue;

    if (prop === 'background-color' && isStandardProseOrLayout && DEFAULT_WHITE_BG_RE.test(val)) {
      continue;
    }
    if (prop === 'color' && isStandardProseOrLayout && DEFAULT_DARK_TEXT_RE.test(val)) {
      continue;
    }

    if (hasWebClipboardNoise) {
      if (prop === 'font-family' && WEB_LEGACY_FONT_FAMILY_RE.test(val)) continue;
      if (prop === 'line-height') continue;
      if (prop === 'font-weight') {
        if (val === 'normal' || val === '400' || val === '500') continue;
        if ((val === 'bold' || val === '700') && /^(?:strong|b|h[1-6])$/.test(tagName)) continue;
      }
      if (
        prop === 'font-size' &&
        (/^(?:h[1-6]|p|li|span|a|strong|b|em|i)$/.test(tagName) || isLayoutContainer)
      ) {
        continue;
      }
      if (
        /^margin(?:-(?:top|right|bottom|left|inline|block))?$/.test(prop) &&
        (/^(?:p|h[1-6]|ul|ol|li)$/.test(tagName) || /\b(?:row|col|col-md-\d+)\b/i.test(className))
      ) {
        continue;
      }
      if (
        isLayoutContainer &&
        /^(?:width|min-height|padding-left|padding-right)$/.test(prop)
      ) {
        continue;
      }
      if (tagName === 'a') {
        if (prop === 'text-decoration' && val === 'none') continue;
        if (prop === 'color' && val === 'rgb(51, 122, 183)') continue;
      }
      if (prop === 'text-align' && /^h[1-6]$/.test(tagName) && val === 'justify') {
        continue;
      }
    }

    kept.push(trimmed);
  }

  return kept.join('; ');
}

function unwrapEmptySpans(html: string): string {
  let output = html;
  for (let pass = 0; pass < 4; pass++) {
    const next = output.replace(/<span\s*>([\s\S]*?)<\/span>/gi, '$1');
    if (next === output) break;
    output = next;
  }
  return output;
}

/**
 * Cleans rich HTML pasted from Chrome/Edge/Word/legacy CIC pages in CKEditor:
 * strips extension overlays (Monica/Grammarly/LanguageTool), removes computed inline style bloat
 * while preserving intentional callouts/gradients/dark cards, converts `<br>` fake lists to `<ul>`/`<ol>`,
 * fixes `&nbsp;` word glue, and recovers nested/lazy images.
 */
export function cleanPastedWebHtml(html: string | null | undefined): string {
  if (!html) return '';
  let output = String(html)
    .replace(/<!--\s*(?:StartFragment|EndFragment)\s*-->/gi, '')
    .replace(/^[\s\S]*?<body\b[^>]*>/i, '')
    .replace(/<\/body>[\s\S]*$/i, '')
    .trim();

  const hasWebClipboardNoise =
    /<!--StartFragment-->|(?:orphans|widows|-webkit-text-stroke-width|font-variant-ligatures|text-decoration-thickness|mso-)\s*:/i.test(
      html,
    ) || /\b(?:Times New Roman|btgrid|col-md-|_monica-theme)\b/i.test(html);

  output = stripBrowserExtensionAndSpacerJunk(output);

  // Strip junk legacy/browser attributes & clean bloated inline computed styles on opening tags
  output = output.replace(
    /<([a-z][a-z0-9-]*)(\s+(?:[^>"']|"[^"]*"|'[^']*')*)(\/?)>/gi,
    (full, rawTag: string, rawAttrs: string, selfClose: string) => {
      const tagName = rawTag.toLowerCase();
      if (tagName === 'img' || tagName === 'script' || tagName === 'style' || tagName === 'pre' || tagName === 'code') {
        return full;
      }

      const attrs = parseTagAttributes(rawAttrs);
      const clsVal = resolveAttrValue(attrs, 'class') ?? '';
      const nextAttrs: ParsedHtmlAttr[] = [];

      for (const attr of attrs) {
        if (attr.name === 'new' || attr.name === 'roman' || attr.name === 'times') continue;
        if (attr.name.startsWith('data-listener-added_')) continue;
        if (tagName === 'p' && attr.name === 'role' && attr.value === 'presentation') continue;

        if (attr.name === 'style' && attr.value !== null) {
          const cleanedStyle = cleanPastedInlineStyle(
            attr.value,
            tagName,
            clsVal,
            hasWebClipboardNoise,
          );
          if (cleanedStyle) {
            nextAttrs.push({ name: 'style', value: cleanedStyle });
          }
          continue;
        }

        nextAttrs.push(attr);
      }

      const serialized = serializeTagAttributes(nextAttrs);
      return serialized ? `<${rawTag} ${serialized}${selfClose}>` : `<${rawTag}${selfClose}>`;
    },
  );

  output = unwrapEmptySpans(output);
  output = convertFakeBrListsToSemanticLists(output);
  output = normalizeProseNbspAndEmptySpacers(output);
  return normalizeRichTextHtml(output);
}

/**
 * Full safe normalization pass for rich-text HTML: strips extension junk & giant empty spacers,
 * normalizes media URLs & recovers nested/lazy `<img>`, converts fake `<br>` lists, fixes `&nbsp;`,
 * and converts stray inline Markdown bold markers without altering code blocks or attributes.
 */
export function normalizeRichTextHtml(html: string | null | undefined): string {
  if (!html) return '';
  let output = decodeEntityEncodedHtmlDocument(html);
  output = stripBrowserExtensionAndSpacerJunk(output);
  output = normalizeHtmlMediaAndImages(output);
  output = convertFakeBrListsToSemanticLists(output);
  output = normalizeProseNbspAndEmptySpacers(output);
  return convertInlineMarkdownBoldInHtml(output);
}
