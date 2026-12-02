export interface TrackablePagePath {
  path: string;
  locale: 'vi' | 'en';
  newsSlug: string | null;
}

const MAX_PATH_LENGTH = 200;

const BLOCKED_PREFIX_REGEX = /^\/(?:cms|api|_next|wp-admin|wp-content|wp-includes|wp-login|cgi-bin|admin|phpmyadmin|\.well-known|\.env|\.git)(?:\/|$)/i;
const STATIC_ASSET_EXT_REGEX = /\.(?:php|asp|aspx|jsp|env|git|sql|bak|xml|txt|ico|png|jpe?g|webp|gif|svg|css|js|mjs|map|woff2?|ttf|pdf|zip|gz)$/i;

/**
 * Only real public CIC route roots are accepted so scanner/404 probe paths
 * (e.g. /wp-admin, /random-exploit-path) can never pollute the hourly analytics table.
 */
const ALLOWED_PUBLIC_ROOTS = new Set([
  '',
  'en',
  'gioi-thieu',
  'about',
  'services',
  'dich-vu',
  'products',
  'san-pham',
  'projects',
  'du-an',
  'news',
  'tin-tuc',
  'events',
  'su-kien',
  'contact',
  'lien-he',
  'chinh-sach',
  'chinh-sach-bao-mat',
  'dieu-khoan',
  'dieu-khoan-su-dung',
  'privacy-policy',
  'terms-of-use',
  'legal',
  'pages',
]);

/**
 * Normalizes a client-reported path into a canonical, query-free, slash-normalized
 * public CIC route, or returns null if the path is invalid, private, or probe junk.
 */
export function normalizeTrackablePath(rawPath: unknown): TrackablePagePath | null {
  if (typeof rawPath !== 'string') return null;
  let candidate = rawPath.trim();
  if (!candidate) return null;

  // Strip full origin if caller accidentally passed a full URL
  if (/^https?:\/\//i.test(candidate)) {
    try {
      candidate = new URL(candidate).pathname;
    } catch {
      return null;
    }
  }

  // Strip query string and hash fragment (?fbclid=..., ?utm_..., #section)
  candidate = candidate.split(/[?#]/, 1)[0] ?? '';
  if (!candidate.startsWith('/')) return null;

  // Collapse duplicate slashes & strip trailing slash (preserve root "/")
  candidate = candidate.replace(/\/{2,}/g, '/');
  if (candidate.length > 1 && candidate.endsWith('/')) {
    candidate = candidate.slice(0, -1);
  }

  if (candidate.length > MAX_PATH_LENGTH) return null;
  if (candidate.includes('..') || /[\x00-\x1f\s<>"{}|\\^`]/.test(candidate)) return null;
  if (BLOCKED_PREFIX_REGEX.test(candidate)) return null;
  if (STATIC_ASSET_EXT_REGEX.test(candidate)) return null;

  const segments = candidate.split('/').filter(Boolean);
  const firstSegment = (segments[0] ?? '').toLowerCase();

  let locale: 'vi' | 'en' = 'vi';
  let routeRoot = firstSegment;
  let routeRest = segments.slice(1);

  if (firstSegment === 'en') {
    locale = 'en';
    routeRoot = (segments[1] ?? '').toLowerCase();
    routeRest = segments.slice(2);
  }

  if (!ALLOWED_PUBLIC_ROOTS.has(routeRoot)) {
    return null;
  }

  // Extract canonical news article slug (excluding category/list subpaths)
  let newsSlug: string | null = null;
  if ((routeRoot === 'news' || routeRoot === 'tin-tuc') && routeRest.length === 1) {
    const slug = routeRest[0]?.trim() || '';
    if (slug && slug !== 'category' && slug !== 'danh-muc') {
      newsSlug = decodeURIComponent(slug);
    }
  }

  return {
    path: candidate,
    locale,
    newsSlug,
  };
}
