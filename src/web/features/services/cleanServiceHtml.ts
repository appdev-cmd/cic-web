import { sanitizeHtmlContent } from '@/shared/lib/sanitize';

const TITLE_HEAD_OPEN_REGEX = /<div\b[^>]*\bclass=["'][^"']*\btitle_head\b[^"']*["'][^>]*>/gi;
const DIV_TAG_TOKEN_REGEX = /<\/?div\b[^>]*>/gi;
const BODY_BLOCK_REGEX = /<(?:ul|ol|table|img|iframe|figure)\b|data-cms-reference=/i;

/**
 * Walks nested <div> tags by depth so a legacy `.title_head` wrapper
 * that contains inner <div> blocks (such as CKEditor CTA/Form widgets)
 * is matched to its true closing </div> rather than truncating at the first inner </div>.
 */
function findMatchingDivClose(html: string, contentStart: number): { closeStart: number; closeEnd: number } | null {
  DIV_TAG_TOKEN_REGEX.lastIndex = contentStart;
  let depth = 1;
  let token: RegExpExecArray | null;

  while ((token = DIV_TAG_TOKEN_REGEX.exec(html)) !== null) {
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

function shouldStripStandaloneTitleHead(innerHtml: string): boolean {
  if (BODY_BLOCK_REGEX.test(innerHtml)) return false;
  const paragraphCount = (innerHtml.match(/<p\b/gi) || []).length;
  if (paragraphCount > 1) return false;
  const plainText = innerHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return plainText.length < 120;
}

function normalizeLegacyTitleHeadDivs(html: string): string {
  let result = '';
  let cursor = 0;

  TITLE_HEAD_OPEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TITLE_HEAD_OPEN_REGEX.exec(html)) !== null) {
    if (match.index < cursor) continue;

    const openEnd = match.index + match[0].length;
    const closing = findMatchingDivClose(html, openEnd);
    if (!closing) {
      // Unclosed legacy wrapper: drop only the opening wrapper tag and keep its body intact.
      result += html.slice(cursor, match.index);
      cursor = openEnd;
      continue;
    }

    result += html.slice(cursor, match.index);
    const innerHtml = html.slice(openEnd, closing.closeStart);
    if (!shouldStripStandaloneTitleHead(innerHtml)) {
      result += normalizeLegacyTitleHeadDivs(innerHtml);
    }

    cursor = closing.closeEnd;
    TITLE_HEAD_OPEN_REGEX.lastIndex = cursor;
  }

  result += html.slice(cursor);
  return result;
}

/**
 * Normalizes legacy CIC service HTML for clean display while strictly preserving
 * embedded CMS CTA/Form blocks and running full HTML sanitization.
 */
export function cleanServiceHtml(htmlString: string): string {
  if (!htmlString) return '';

  let cleaned = normalizeLegacyTitleHeadDivs(htmlString);

  // Convert heading tags (h1..h4) that wrap long body sentences (> 90 chars) into normal <p> tags.
  cleaned = cleaned.replace(/<h[1234][^>]*>([\s\S]*?)<\/h[1234]>/gi, (match, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    return text.length > 90 ? `<p>${inner}</p>` : match;
  });

  // Strip conflicting legacy inline typography/color styles & fix legacy relative image URLs.
  cleaned = cleaned
    .replace(/font-family\s*:\s*[^;"]+;?/gi, '')
    .replace(/font-size\s*:\s*[^;"]+;?/gi, '')
    .replace(/line-height\s*:\s*[^;"]+;?/gi, '')
    .replace(/background-color\s*:\s*[^;"]+;?/gi, '')
    .replace(/background\s*:\s*[^;"]+;?/gi, '')
    .replace(/color\s*:\s*[^;"]+;?/gi, '')
    .replace(/src="\/(upload_images|images)\//g, 'src="https://www.cic.com.vn/$1/')
    .replace(/<img\b(?![^>]*\breferrerpolicy=)/gi, '<img referrerpolicy="no-referrer"');

  return sanitizeHtmlContent(cleaned);
}
