import sanitizeHtml from 'sanitize-html';
import {
  ALLOWED_IFRAME_HOSTNAMES,
  resolveAllowedIframeEmbed,
  resolveAllowedVideoEmbedSrc,
} from './rich-text-embeds';
import { normalizeRichTextHtml, stripHiddenImgStyles } from './rich-text-normalize';

const SAFE_COLOR_FRAGMENT =
  '(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\\(\\s*[0-9.%\\s,/+deg-]+\\s*\\)|transparent|currentcolor|[a-z]{1,24})';
const SAFE_COLOR_RE = new RegExp(`^${SAFE_COLOR_FRAGMENT}$`, 'i');
const SAFE_GRADIENT_RE =
  /^(?:repeating-)?(?:linear|radial|conic)-gradient\(\s*(?!.*(?:url\s*\(|expression\s*\(|var\s*\(|javascript:|@import))[a-zA-Z0-9\s,%.#/()+-]+\s*\)$/i;
const SAFE_BORDER_SIDE_RE = new RegExp(
  `^(?:none|hidden|0|(?:(?:0|\\d+(?:\\.\\d+)?(?:px|em|rem))(?:\\s+(?:none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset))?|(?:dotted|dashed|solid|double|groove|ridge|inset|outset)(?:\\s+(?:0|\\d+(?:\\.\\d+)?(?:px|em|rem)))?)(?:\\s+${SAFE_COLOR_FRAGMENT})?)$`,
  'i',
);
const SINGLE_SHADOW_FRAGMENT = `(?:inset\\s+)?(?:(?:-?\\d+(?:\\.\\d+)?(?:px|rem|em)|0)\\s+){2,4}${SAFE_COLOR_FRAGMENT}`;
const SAFE_BOX_SHADOW_RE = new RegExp(
  `^(?:none|${SINGLE_SHADOW_FRAGMENT}(?:\\s*,\\s*${SINGLE_SHADOW_FRAGMENT}){0,3})$`,
  'i',
);
const SINGLE_TEXT_SHADOW_FRAGMENT = `(?:(?:-?\\d+(?:\\.\\d+)?(?:px|rem|em)|0)\\s+){2,3}${SAFE_COLOR_FRAGMENT}`;
const SAFE_TEXT_SHADOW_RE = new RegExp(
  `^(?:none|${SINGLE_TEXT_SHADOW_FRAGMENT}(?:\\s*,\\s*${SINGLE_TEXT_SHADOW_FRAGMENT}){0,1})$`,
  'i',
);
const SAFE_LENGTH_1_2_RE = /^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))(?:\s+(?:0|\d+(?:\.\d+)?(?:px|em|rem|%)))?$/i;
const SAFE_MARGIN_1_2_RE = /^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))(?:\s+(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%)))?$/i;
const SAFE_BORDER_WIDTH_RE = /^\d+(?:\.\d+)?(?:px|em|rem)(?:\s+\d+(?:\.\d+)?(?:px|em|rem)){0,3}$/i;
const SAFE_BORDER_STYLE_RE = /^(?:none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/i;
const SAFE_BORDER_RADIUS_RE = /^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))(?:\s+(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))){0,3}$/i;

function resolveClampedIframeHeight(attribs: Record<string, string>): number {
  const DEFAULT_HEIGHT = 480;
  let candidate: number | null = null;
  if (attribs.style) {
    const m = attribs.style.match(/(?:^|;)\s*height\s*:\s*(\d{2,4})(?:px)?\s*(?:;|$)/i);
    if (m?.[1]) candidate = Number.parseInt(m[1], 10);
  }
  if (candidate === null && attribs.height && /^\d{2,4}(?:px)?$/i.test(attribs.height.trim())) {
    candidate = Number.parseInt(attribs.height, 10);
  }
  if (candidate === null || !Number.isFinite(candidate)) return DEFAULT_HEIGHT;
  return Math.min(1400, Math.max(200, candidate));
}

export const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  nonTextTags: ['style', 'script', 'textarea', 'option', 'noscript'],
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'p', 'b', 'i', 'strong', 'em', 'strike', 'code', 'pre', 'hr', 'br',
    'u', 's', 'del', 'ins', 'sub', 'sup', 'mark', 'small', 'kbd', 'abbr', 'cite', 'q', 'samp', 'var', 'wbr', 'time',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'blockquote', 'figure', 'figcaption', 'details', 'summary',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'colgroup', 'col',
    'span', 'div', 'section', 'article', 'aside',
    'a', 'img', 'iframe', 'oembed', 'video', 'audio', 'source',
  ],
  allowedAttributes: {
    '*': ['class', 'style', 'id', 'dir', 'lang', 'title', 'role', 'aria-label', 'aria-hidden'],
    a: ['href', 'name', 'target', 'rel'],
    ol: ['start', 'type', 'reversed'],
    ul: ['type'],
    time: ['datetime'],
    blockquote: ['cite'],
    q: ['cite'],
    div: [
      'data-cms-reference',
      'data-cta-id',
      'data-form-id',
      'data-reference-label',
      'data-reference-description',
      'data-reference-alignment',
      'data-oembed-url',
    ],
    span: ['data-cms-style', 'data-cms-color', 'data-cms-hover'],
    figure: ['data-align'],
    details: ['open'],
    img: ['src', 'srcset', 'alt', 'title', 'width', 'height', 'loading', 'decoding', 'referrerpolicy', 'data-align'],
    iframe: ['src', 'title', 'width', 'height', 'frameborder', 'allow', 'allowfullscreen', 'loading', 'referrerpolicy'],
    oembed: ['url'],
    video: ['src', 'controls', 'autoplay', 'loop', 'muted', 'playsinline', 'preload', 'poster', 'width', 'height'],
    audio: ['src', 'controls', 'preload'],
    source: ['src', 'type'],
    table: ['width', 'cellpadding', 'cellspacing', 'border'],
    col: ['span', 'width'],
    colgroup: ['span', 'width'],
    td: ['colspan', 'rowspan', 'align', 'valign', 'scope', 'width'],
    th: ['colspan', 'rowspan', 'align', 'valign', 'scope', 'width'],
  },
  allowedStyles: {
    '*': {
      'color': [SAFE_COLOR_RE],
      '--cms-hover-color': [SAFE_COLOR_RE],
      'background': [SAFE_COLOR_RE, SAFE_GRADIENT_RE],
      'background-image': [SAFE_GRADIENT_RE],
      'background-color': [SAFE_COLOR_RE],
      'opacity': [/^(?:0|1|0?\.\d+|\d{1,3}%)$/],
      'box-sizing': [/^(?:border-box|content-box)$/i],
      'text-align': [/^(?:left|right|center|justify)$/i],
      'text-transform': [/^(?:none|uppercase|lowercase|capitalize)$/i],
      'text-indent': [/^(?:0|-?\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'text-shadow': [SAFE_TEXT_SHADOW_RE],
      'font-size': [/^\d+(?:\.\d+)?(?:px|em|rem|%|pt)$/i],
      'font-weight': [/^(?:bold|bolder|lighter|normal|[1-9]00)$/i],
      'font-style': [/^(?:italic|normal|oblique)$/i],
      'font-family': [/^[a-zA-Z0-9\s,"'-]+$/],
      'text-decoration': [/^(?:none|underline|line-through|overline)(?:\s+(?:solid|dashed|dotted|double))?$/i],
      'line-height': [/^(?:normal|\d+(?:\.\d+)?(?:px|em|rem|%)?)$/i],
      'letter-spacing': [/^(?:normal|-?\d+(?:\.\d+)?(?:px|em|rem))$/i],
      'white-space': [/^(?:normal|nowrap|pre|pre-wrap|pre-line|break-spaces)$/i],
      'word-break': [/^(?:normal|break-all|keep-all|break-word)$/i],
      'list-style-type': [/^(?:none|disc|circle|square|decimal|decimal-leading-zero|lower-roman|upper-roman|lower-alpha|upper-alpha|lower-latin|upper-latin)$/i],
      'list-style-position': [/^(?:inside|outside)$/i],
      'table-layout': [/^(?:auto|fixed)$/i],
      'width': [/^(?:auto|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vw))$/i],
      'height': [/^(?:auto|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vh))$/i],
      'max-width': [/^(?:none|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vw))$/i],
      'max-height': [/^(?:none|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vh))$/i],
      'min-width': [/^(?:auto|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vw))$/i],
      'min-height': [/^(?:auto|fit-content|max-content|min-content|\d+(?:\.\d+)?(?:px|em|rem|%|vh))$/i],
      'aspect-ratio': [/^\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?$/],
      'margin': [/^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))(?:\s+(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))){0,3}$/i],
      'margin-inline': [SAFE_MARGIN_1_2_RE],
      'margin-block': [SAFE_MARGIN_1_2_RE],
      'margin-top': [/^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'margin-bottom': [/^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'margin-left': [/^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'margin-right': [/^(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'padding': [/^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))(?:\s+(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))){0,3}$/i],
      'padding-inline': [SAFE_LENGTH_1_2_RE],
      'padding-block': [SAFE_LENGTH_1_2_RE],
      'padding-top': [/^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'padding-bottom': [/^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'padding-left': [/^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'padding-right': [/^(?:0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'border': [SAFE_BORDER_SIDE_RE],
      'border-top': [SAFE_BORDER_SIDE_RE],
      'border-right': [SAFE_BORDER_SIDE_RE],
      'border-bottom': [SAFE_BORDER_SIDE_RE],
      'border-left': [SAFE_BORDER_SIDE_RE],
      'border-width': [SAFE_BORDER_WIDTH_RE],
      'border-top-width': [SAFE_BORDER_WIDTH_RE],
      'border-right-width': [SAFE_BORDER_WIDTH_RE],
      'border-bottom-width': [SAFE_BORDER_WIDTH_RE],
      'border-left-width': [SAFE_BORDER_WIDTH_RE],
      'border-style': [SAFE_BORDER_STYLE_RE],
      'border-top-style': [SAFE_BORDER_STYLE_RE],
      'border-right-style': [SAFE_BORDER_STYLE_RE],
      'border-bottom-style': [SAFE_BORDER_STYLE_RE],
      'border-left-style': [SAFE_BORDER_STYLE_RE],
      'border-color': [SAFE_COLOR_RE],
      'border-top-color': [SAFE_COLOR_RE],
      'border-right-color': [SAFE_COLOR_RE],
      'border-bottom-color': [SAFE_COLOR_RE],
      'border-left-color': [SAFE_COLOR_RE],
      'border-radius': [SAFE_BORDER_RADIUS_RE],
      'border-top-left-radius': [SAFE_BORDER_RADIUS_RE],
      'border-top-right-radius': [SAFE_BORDER_RADIUS_RE],
      'border-bottom-left-radius': [SAFE_BORDER_RADIUS_RE],
      'border-bottom-right-radius': [SAFE_BORDER_RADIUS_RE],
      'border-collapse': [/^(?:collapse|separate)$/i],
      'border-spacing': [/^\d+(?:\.\d+)?(?:px|em)(?:\s+\d+(?:\.\d+)?(?:px|em))?$/i],
      'box-shadow': [SAFE_BOX_SHADOW_RE],
      'vertical-align': [/^(?:baseline|sub|super|top|text-top|middle|bottom|text-bottom)$/i],
      'display': [/^(?:inline|block|inline-block|flex|inline-flex|grid|table|table-row|table-cell|none)$/i],
      'flex': [/^(?:none|auto|\d+(?:\.\d+)?(?:\s+\d+(?:\.\d+)?(?:\s+(?:auto|0|\d+(?:\.\d+)?(?:px|em|rem|%)))?)?)$/i],
      'flex-grow': [/^\d+(?:\.\d+)?$/],
      'flex-shrink': [/^\d+(?:\.\d+)?$/],
      'flex-basis': [/^(?:auto|content|0|\d+(?:\.\d+)?(?:px|em|rem|%))$/i],
      'flex-direction': [/^(?:row|row-reverse|column|column-reverse)$/i],
      'flex-wrap': [/^(?:nowrap|wrap|wrap-reverse)$/i],
      'order': [/^-?\d+$/],
      'align-items': [/^(?:stretch|center|flex-start|flex-end|start|end|baseline)$/i],
      'align-content': [/^(?:stretch|center|flex-start|flex-end|start|end|space-between|space-around|space-evenly)$/i],
      'align-self': [/^(?:auto|stretch|center|flex-start|flex-end|start|end|baseline)$/i],
      'justify-content': [/^(?:center|flex-start|flex-end|start|end|space-between|space-around|space-evenly)$/i],
      'justify-items': [/^(?:stretch|center|start|end)$/i],
      'justify-self': [/^(?:auto|stretch|center|start|end)$/i],
      'place-items': [/^(?:stretch|center|start|end)(?:\s+(?:stretch|center|start|end))?$/i],
      'place-content': [/^(?:stretch|center|start|end|space-between|space-around|space-evenly)(?:\s+(?:stretch|center|start|end))?$/i],
      'gap': [SAFE_LENGTH_1_2_RE],
      'row-gap': [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/i],
      'column-gap': [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/i],
      'grid-template-columns': [/^[a-zA-Z0-9\s(),.%-]+$/],
      'grid-template-rows': [/^[a-zA-Z0-9\s(),.%-]+$/],
      'grid-column': [/^(?:auto|span\s+\d+|\d+(?:\s*\/\s*(?:span\s+\d+|-?\d+))?)$/i],
      'grid-row': [/^(?:auto|span\s+\d+|\d+(?:\s*\/\s*(?:span\s+\d+|-?\d+))?)$/i],
      'overflow': [/^(?:visible|hidden|auto|scroll)$/i],
      'overflow-x': [/^(?:visible|hidden|auto|scroll)$/i],
      'overflow-y': [/^(?:visible|hidden|auto|scroll)$/i],
      'object-fit': [/^(?:contain|cover|fill|none|scale-down)$/i],
      'float': [/^(?:left|right|none)$/i],
    },
  },
  allowedIframeHostnames: [...ALLOWED_IFRAME_HOSTNAMES],
  allowProtocolRelative: false,
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https', 'data'],
  },
  transformTags: {
    h1: (_tagName, attribs) => {
      // SEO: Avoid multiple H1 tags on detail pages by converting body H1 to H2
      return { tagName: 'h2', attribs };
    },
    oembed: (_tagName, attribs): sanitizeHtml.Tag => {
      const safeSrc = resolveAllowedVideoEmbedSrc(attribs.url || '');
      if (!safeSrc) {
        return { tagName: 'span', attribs: {} };
      }
      return {
        tagName: 'iframe',
        attribs: {
          src: safeSrc,
          title: 'Video giới thiệu CIC Technology',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          referrerpolicy: 'strict-origin-when-cross-origin',
          allowfullscreen: 'allowfullscreen',
          loading: 'lazy',
          class: 'w-full aspect-video rounded-[10px] border-0',
        },
      };
    },
    iframe: (_tagName, attribs) => {
      const resolved = resolveAllowedIframeEmbed(attribs.src || '');
      if (!resolved) {
        return { tagName: 'iframe', attribs: {} };
      }
      const nextAttribs = { ...attribs };
      delete nextAttribs.style;
      delete nextAttribs.width;
      delete nextAttribs.height;

      if (resolved.kind === 'video') {
        return {
          tagName: 'iframe',
          attribs: {
            ...nextAttribs,
            src: resolved.src,
            title: attribs.title?.trim() || 'Video giới thiệu CIC Technology',
            allow: attribs.allow || 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
            referrerpolicy: 'strict-origin-when-cross-origin',
            allowfullscreen: 'allowfullscreen',
            loading: attribs.loading || 'lazy',
            class: attribs.class || 'w-full aspect-video rounded-[10px] border-0',
          },
        };
      }

      const clampedHeight = resolveClampedIframeHeight(attribs);
      return {
        tagName: 'iframe',
        attribs: {
          ...nextAttribs,
          src: resolved.src,
          width: '100%',
          height: String(clampedHeight),
          style: `width:100%;height:${clampedHeight}px;border:0`,
          title: attribs.title?.trim() || 'Nội dung nhúng CIC Technology',
          referrerpolicy: attribs.referrerpolicy || 'strict-origin-when-cross-origin',
          allowfullscreen: 'allowfullscreen',
          loading: attribs.loading || 'lazy',
          class: attribs.class || 'cic-embed-frame w-full rounded-[10px] border border-slate-200',
        },
      };
    },
    a: (_tagName, attribs) => {
      let href = attribs.href || '';
      if (/phongcachso\.com/i.test(href)) {
        href = href.replace(/https?:\/\/(?:www\.)?phongcachso\.com/gi, '');
        attribs.href = href || '/';
      }
      const isExternal = /^https?:\/\//i.test(href) && !/^https?:\/\/(?:[a-z0-9-]+\.)*cic\.com\.vn/i.test(href);
      if (attribs.target === '_blank' || isExternal) {
        attribs.rel = 'noopener noreferrer';
      }
      return { tagName: 'a', attribs };
    },
    img: (_tagName, attribs) => {
      if (attribs.src && /^data:/i.test(attribs.src)) {
        if (!/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,/i.test(attribs.src)) {
          delete attribs.src;
        }
      }
      if (attribs.width && /^0+(?:\.0+)?(?:px)?$/i.test(attribs.width.trim())) {
        delete attribs.width;
      }
      if (attribs.height && /^0+(?:\.0+)?(?:px)?$/i.test(attribs.height.trim())) {
        delete attribs.height;
      }
      if (attribs.style) {
        const cleanedStyle = stripHiddenImgStyles(attribs.style);
        if (cleanedStyle) {
          attribs.style = cleanedStyle;
        } else {
          delete attribs.style;
        }
      }
      attribs.referrerpolicy = attribs.referrerpolicy || 'no-referrer';
      attribs.loading = attribs.loading || 'lazy';
      attribs.decoding = attribs.decoding || 'async';
      if (!attribs.alt || !attribs.alt.trim()) {
        attribs.alt = attribs.title?.trim() || 'Hình ảnh minh họa CIC';
      }
      return { tagName: 'img', attribs };
    },
  },
  exclusiveFilter: (frame) => {
    if (/^h[1-6]$/i.test(frame.tag) && (!frame.text || !frame.text.replace(/\u00a0|&nbsp;/gi, '').trim())) {
      return true;
    }
    if (frame.tag === 'iframe' && (!frame.attribs.src || !frame.attribs.src.trim())) {
      return true;
    }
    if (frame.tag === 'img' && (!frame.attribs.src || !frame.attribs.src.trim())) {
      return true;
    }
    return false;
  },
};

/**
 * Unwraps CKEditor `MediaEmbed` `previewsInData` spacer <div> (`padding-bottom: 56.2493%`)
 * whose `position: relative/absolute` was stripped, so the clean 16:9 `aspect-video` iframe renders directly without extra vertical gap.
 */
function normalizeCKEditorMediaWrappers(html: string): string {
  if (!/data-oembed-url=/i.test(html)) return html;
  return html.replace(
    /(<figure\b[^>]*\bclass=["'][^"']*\bmedia\b[^"']*["'][^>]*>\s*<div\b[^>]*\bdata-oembed-url=["'][^"']+["'][^>]*>)\s*<div\b[^>]*>\s*(<iframe\b[^>]*>[\s\S]*?<\/iframe>)\s*<\/div>\s*(<\/div>(?:\s*<figcaption\b[\s\S]*?<\/figcaption>)?\s*<\/figure>)/gi,
    '$1$2$3',
  );
}

/**
 * Wraps only top-level `<table>...</table>` blocks using depth tracking so nested tables inside `<td>` are never truncated.
 */
function wrapResponsiveTables(html: string): string {
  if (!/<table\b/i.test(html)) return html;

  const TABLE_TOKEN_RE = /<\/?table\b[^>]*>/gi;
  let result = '';
  let cursor = 0;
  let depth = 0;
  let topTableStart = -1;
  let match: RegExpExecArray | null;

  TABLE_TOKEN_RE.lastIndex = 0;
  while ((match = TABLE_TOKEN_RE.exec(html)) !== null) {
    const token = match[0];
    if (/^<\/table/i.test(token)) {
      if (depth > 0) {
        depth -= 1;
        if (depth === 0 && topTableStart !== -1) {
          const tableEnd = match.index + token.length;
          const fullTable = html.slice(topTableStart, tableEnd);
          const beforeContext = html.slice(Math.max(0, topTableStart - 200), topTableStart);
          const alreadyWrapped =
            /<div\b[^>]*class=["'][^"']*overflow-x-auto[^"']*["'][^>]*>\s*$/i.test(beforeContext) ||
            /<figure\b[^>]*class=["'][^"']*\btable\b[^"']*["'][^>]*>\s*$/i.test(beforeContext);

          result += html.slice(cursor, topTableStart);
          result += alreadyWrapped
            ? fullTable
            : `<div class="overflow-x-auto my-4 w-full">${fullTable}</div>`;
          cursor = tableEnd;
          topTableStart = -1;
        }
      }
    } else if (!/\/>$/.test(token)) {
      if (depth === 0) {
        topTableStart = match.index;
      }
      depth += 1;
    }
  }

  result += html.slice(cursor);
  return result;
}

export function sanitizeHtmlContent(html: string | null | undefined): string {
  if (!html) return '';
  const normalized = normalizeRichTextHtml(html);
  const sanitized = sanitizeHtml(normalized, SANITIZE_OPTIONS);
  return wrapResponsiveTables(normalizeCKEditorMediaWrappers(sanitized));
}

export const prepareRichHtmlForRender = sanitizeHtmlContent;

const INLINE_TEXT_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  nonTextTags: ['style', 'script', 'textarea', 'option', 'noscript'],
  allowedTags: ['span', 'b', 'strong', 'i', 'em', 'u', 'br'],
  allowedAttributes: {
    span: ['style', 'class', 'data-cms-style', 'data-cms-color', 'data-cms-hover'],
  },
  allowedStyles: {
    span: {
      'color': SANITIZE_OPTIONS.allowedStyles?.['*']?.['color'] ?? [],
      '--cms-hover-color': [
        /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|rgb\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*\)|rgba\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*(?:0|1|0?\.\d+)\s*\))$/i,
      ],
      'font-size': [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/i],
      'font-weight': [/^(?:bold|bolder|lighter|normal|[1-9]00)$/i],
      'font-style': [/^(?:italic|normal|oblique)$/i],
      'text-decoration': [/^(?:none|underline|line-through)$/i],
      'text-align': [/^(?:left|right|center|justify)$/i],
      'display': [/^(?:inline|inline-block|block)$/i],
    },
  },
};

export function hasSafeInlineHtml(value: string | null | undefined): boolean {
  if (!value) return false;
  return /<(?:span|b|strong|i|em|u|br)\b/i.test(value);
}

export function sanitizeInlineTextHtml(html: string | null | undefined): string {
  if (!html) return '';
  return sanitizeHtml(html, INLINE_TEXT_SANITIZE_OPTIONS).trim();
}

/**
 * Validates that a URL is safe to use in an href attribute (blocks javascript:, vbscript:, data:, etc.)
 */
export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return /^(?:https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i.test(trimmed);
}

/**
 * Sanitizes a URL for use in an <a href> link.
 * Returns the URL if safe, or a fallback (default '#') if unsafe (e.g. javascript: attacks).
 */
export function sanitizeHref(url: string | null | undefined, fallback: string = '#'): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (isSafeUrl(trimmed)) {
    return trimmed;
  }
  return fallback;
}
