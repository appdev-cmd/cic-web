import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeExternalProductUrl } from '@/shared/lib/productExternalLink';

interface CachedProductCategory {
  id: number;
  name: string;
  nameEn: string;
  alias: string;
  aliasEn: string;
}

interface CachedNewsCategory {
  id: number;
  alias: string;
  aliasEn: string;
}

interface LegacyTaxonomyCache {
  productCategoriesById: Map<number, CachedProductCategory>;
  productCategoriesByKey: Map<string, CachedProductCategory>;
  newsCategoriesById: Map<number, CachedNewsCategory>;
  newsCategoriesByAlias: Map<string, CachedNewsCategory>;
  loadedAt: number;
  inflight: Promise<LegacyTaxonomyCache> | null;
}

const TAXONOMY_CACHE_TTL_MS = 5 * 60_000;

declare global {
  var __cicLegacyTaxonomyCache: LegacyTaxonomyCache | undefined;
}

const BYPASS_PREFIXES = ['/cms', '/api', '/auth', '/_next', '/images', '/uploads'];
const BYPASS_EXACT = new Set(['/sitemap.xml', '/robots.txt', '/favicon.ico', '/manifest.webmanifest']);

const LEGACY_CONTENT_TARGETS: Record<number, { vi: string; en: string }> = {
  1: { vi: '/gioi-thieu', en: '/en/about' },
  2: { vi: '/gioi-thieu/co-cau-to-chuc', en: '/en/about?tab=structure' },
  3: { vi: '/gioi-thieu/nang-luc-kinh-nghiem', en: '/en/about?tab=experience' },
  4: { vi: '/gioi-thieu/nang-luc-kinh-nghiem', en: '/en/about?tab=experience' },
  12: { vi: '/privacy', en: '/en/privacy' },
  13: { vi: '/gioi-thieu/nang-luc-kinh-nghiem', en: '/en/about?tab=experience' },
};

const LEGACY_ALWAYS_REDIRECT_HUBS: Record<string, string> = {
  '/san-pham': '/products',
  '/tin-tuc': '/news',
  '/tin-tuc-su-kien': '/news',
  '/su-kien': '/events',
  '/dich-vu': '/services',
  '/du-an': '/projects',
  '/lien-he': '/contact',
  '/thu-vien-anh': '/news',
  '/tim-kiem': '/search',
  '/event': '/en/events',
  '/photo-library': '/en/news',
  '/web360': '/services/dung-showroom-ao-web-360',
};

const LEGACY_HTML_ONLY_EN_HUBS: Record<string, string> = {
  '/products': '/en/products',
  '/news': '/en/news',
  '/contact': '/en/contact',
  '/events': '/en/events',
  '/search': '/en/search',
};

const SLUG_STOP_WORDS = new Set([
  'online',
  'webinar',
  'event',
  'events',
  'seminar',
  'workshop',
  'software',
  'solution',
  'solutions',
  'vietnam',
  'construction',
  'technology',
  'digital',
  'news',
  'with',
  'from',
  'that',
  'this',
  'your',
  'their',
]);

function sharesSignificantWords(slugA: string, slugB: string): boolean {
  const extract = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .split(/[^a-z0-9]+/i)
        .filter((w) => w.length >= 4 && !SLUG_STOP_WORDS.has(w)),
    );
  const wordsA = extract(slugA);
  const wordsB = extract(slugB);
  if (wordsA.size === 0 || wordsB.size === 0) return false;
  const required = wordsA.size <= 1 ? 1 : wordsA.size === 2 ? 2 : 3;
  let hits = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) {
      hits++;
      if (hits >= required) return true;
    }
  }
  return false;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getTaxonomyCacheState(): LegacyTaxonomyCache {
  if (!globalThis.__cicLegacyTaxonomyCache) {
    globalThis.__cicLegacyTaxonomyCache = {
      productCategoriesById: new Map(),
      productCategoriesByKey: new Map(),
      newsCategoriesById: new Map(),
      newsCategoriesByAlias: new Map(),
      loadedAt: 0,
      inflight: null,
    };
  }
  return globalThis.__cicLegacyTaxonomyCache;
}

async function getLegacyTaxonomy(): Promise<LegacyTaxonomyCache> {
  const state = getTaxonomyCacheState();
  const now = Date.now();
  if (state.loadedAt > 0 && now - state.loadedAt < TAXONOMY_CACHE_TTL_MS) {
    return state;
  }
  if (state.inflight) {
    return state.inflight;
  }

  state.inflight = (async () => {
    const sql = getPostgresClient();
    const [prodCats, newsCats] = await Promise.all([
      sql<{ id: number; name: string | null; name_en: string | null; alias: string | null; alias_en: string | null }[]>`
        SELECT id, name, name_en, alias, alias_en
        FROM cic_products_categories
        WHERE published = true
      `,
      sql<{ id: number; alias: string | null; alias_en: string | null }[]>`
        SELECT id, alias, alias_en
        FROM cic_news_categories
        WHERE published = true
      `,
    ]);

    const productCategoriesById = new Map<number, CachedProductCategory>();
    const productCategoriesByKey = new Map<string, CachedProductCategory>();
    for (const row of prodCats) {
      const name = (row.name ?? '').trim();
      const nameEn = (row.name_en ?? '').trim() || name;
      const alias = (row.alias ?? '').trim();
      const aliasEn = (row.alias_en ?? '').trim() || alias;
      const entry: CachedProductCategory = { id: row.id, name, nameEn, alias, aliasEn };
      productCategoriesById.set(row.id, entry);
      for (const key of [alias, aliasEn, name, nameEn]) {
        const norm = key.toLowerCase().trim();
        if (norm) productCategoriesByKey.set(norm, entry);
      }
    }

    const newsCategoriesById = new Map<number, CachedNewsCategory>();
    const newsCategoriesByAlias = new Map<string, CachedNewsCategory>();
    for (const row of newsCats) {
      const alias = (row.alias ?? '').trim();
      const aliasEn = (row.alias_en ?? '').trim() || alias;
      const entry: CachedNewsCategory = { id: row.id, alias, aliasEn };
      newsCategoriesById.set(row.id, entry);
      for (const key of [alias, aliasEn]) {
        const norm = key.toLowerCase().trim();
        if (norm) newsCategoriesByAlias.set(norm, entry);
      }
    }

    state.productCategoriesById = productCategoriesById;
    state.productCategoriesByKey = productCategoriesByKey;
    state.newsCategoriesById = newsCategoriesById;
    state.newsCategoriesByAlias = newsCategoriesByAlias;
    state.loadedAt = Date.now();
    return state;
  })()
    .catch((err) => {
      console.warn('[legacyUrlResolver] Failed to load legacy taxonomies:', err);
      return state;
    })
    .finally(() => {
      state.inflight = null;
    });

  return state.inflight;
}

function appendPageParam(target: string, pageNum: string | null): string {
  if (!pageNum) return target;
  const page = Number.parseInt(pageNum, 10);
  if (!Number.isFinite(page) || page <= 1) return target;
  const sep = target.includes('?') ? '&' : '?';
  return `${target}${sep}page=${page}`;
}

async function resolveLinhVucTarget(
  rawLinhVuc: string,
  isEn: boolean,
  pageNum: string | null,
): Promise<string> {
  const taxonomy = await getLegacyTaxonomy();
  const tokens = rawLinhVuc
    .split(',')
    .map((item) => safeDecode(item).trim())
    .filter(Boolean);

  const matchedNames: string[] = [];
  for (const token of tokens) {
    const entry = taxonomy.productCategoriesByKey.get(token.toLowerCase());
    if (entry) {
      const localized = isEn ? entry.nameEn : entry.name;
      if (localized && !matchedNames.includes(localized)) {
        matchedNames.push(localized);
      }
    }
  }

  const base = isEn ? '/en/products' : '/products';
  if (matchedNames.length > 0) {
    const qs = new URLSearchParams();
    qs.set('category', matchedNames.join(','));
    if (pageNum && Number.parseInt(pageNum, 10) > 1) {
      qs.set('page', String(Number.parseInt(pageNum, 10)));
    }
    return `${base}?${qs.toString()}`;
  }

  return appendPageParam(base, pageNum);
}

async function resolveProductById(id: number, isEn: boolean): Promise<string> {
  const sql = getPostgresClient();
  const rows = await sql<
    {
      alias: string | null;
      alias_en: string | null;
      name: string | null;
      name_en: string | null;
      landing_page: string | null;
    }[]
  >`
    SELECT alias, alias_en, name, name_en, landing_page
    FROM cic_products
    WHERE id = ${id}
      AND published = true
      AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return isEn ? '/en/products' : '/products';

  const externalUrl = normalizeExternalProductUrl(row.landing_page);
  if (externalUrl) return externalUrl;

  const viSlug = (row.alias ?? '').trim();
  const enSlug = (row.alias_en ?? '').trim() || viSlug;
  const hasEnName = Boolean(row.name_en?.trim());
  const hasViName = Boolean(row.name?.trim());

  if (isEn) {
    if (hasEnName && enSlug) return `/en/products/${encodeURIComponent(enSlug)}`;
    if (hasViName && viSlug) return `/products/${encodeURIComponent(viSlug)}`;
    return '/en/products';
  }
  if (hasViName && viSlug) return `/products/${encodeURIComponent(viSlug)}`;
  if (hasEnName && enSlug) return `/en/products/${encodeURIComponent(enSlug)}`;
  return '/products';
}

async function resolveNewsById(id: number, isEn: boolean, slugHint?: string): Promise<string> {
  const sql = getPostgresClient();
  const cleanHint = slugHint?.trim() || '';

  if (isEn) {
    // Legacy PHP CMS used a separate ID sequence for EN articles (`-ne{id}`),
    // so resolve EN by slug first and never fall back to an unrelated VI row.
    if (cleanHint) {
      const bySlug = await sql<
        { id: number; alias: string | null; alias_en: string | null; title_en: string | null }[]
      >`
        SELECT n.id, n.alias, n.alias_en, n.title_en
        FROM cic_news n
        LEFT JOIN cic_news_categories c ON c.id = n.category_id
        WHERE n.published = true
          AND (n.start_time IS NULL OR n.start_time <= NOW())
          AND (c.id IS NULL OR c.published = true)
          AND NULLIF(btrim(n.title_en), '') IS NOT NULL
          AND lower(btrim(n.alias_en)) = lower(btrim(${cleanHint}))
        ORDER BY coalesce(n.start_time, n.created_time) DESC, n.id DESC
        LIMIT 1
      `;
      const slugRow = bySlug[0];
      if (slugRow) {
        const enSlug = (slugRow.alias_en ?? '').trim() || (slugRow.alias ?? '').trim() || String(slugRow.id);
        return `/en/news/${encodeURIComponent(enSlug)}`;
      }
    }

    const byId = await sql<
      { id: number; alias: string | null; alias_en: string | null; title_en: string | null }[]
    >`
      SELECT n.id, n.alias, n.alias_en, n.title_en
      FROM cic_news n
      LEFT JOIN cic_news_categories c ON c.id = n.category_id
      WHERE n.id = ${id}
        AND n.published = true
        AND (n.start_time IS NULL OR n.start_time <= NOW())
        AND (c.id IS NULL OR c.published = true)
        AND NULLIF(btrim(n.title_en), '') IS NOT NULL
      LIMIT 1
    `;
    const idRow = byId[0];
    if (idRow) {
      const enAlias = (idRow.alias_en ?? '').trim();
      const aliasMatches =
        !cleanHint ||
        enAlias.toLowerCase() === cleanHint.toLowerCase() ||
        sharesSignificantWords(cleanHint, enAlias);
      if (aliasMatches) {
        const enSlug = enAlias || (idRow.alias ?? '').trim() || String(idRow.id);
        return `/en/news/${encodeURIComponent(enSlug)}`;
      }
    }
    return '/en/news';
  }

  // VI `-n{id}` resolution: match by ID first, fallback by Vietnamese alias.
  let rows = await sql<{ id: number; alias: string | null; title: string | null }[]>`
    SELECT n.id, n.alias, n.title
    FROM cic_news n
    LEFT JOIN cic_news_categories c ON c.id = n.category_id
    WHERE n.id = ${id}
      AND n.published = true
      AND (n.start_time IS NULL OR n.start_time <= NOW())
      AND (c.id IS NULL OR c.published = true)
      AND NULLIF(btrim(n.title), '') IS NOT NULL
    LIMIT 1
  `;

  if (!rows[0] && cleanHint) {
    rows = await sql<{ id: number; alias: string | null; title: string | null }[]>`
      SELECT n.id, n.alias, n.title
      FROM cic_news n
      LEFT JOIN cic_news_categories c ON c.id = n.category_id
      WHERE n.published = true
        AND (n.start_time IS NULL OR n.start_time <= NOW())
        AND (c.id IS NULL OR c.published = true)
        AND NULLIF(btrim(n.title), '') IS NOT NULL
        AND lower(btrim(n.alias)) = lower(btrim(${cleanHint}))
      ORDER BY coalesce(n.start_time, n.created_time) DESC, n.id DESC
      LIMIT 1
    `;
  }

  const row = rows[0];
  if (!row) return '/news';

  const viSlug = (row.alias ?? '').trim() || String(row.id);
  return `/news/${encodeURIComponent(viSlug)}`;
}

async function resolveServiceById(id: number, isEn: boolean, slugHint?: string): Promise<string> {
  const sql = getPostgresClient();
  const rows = await sql<
    { alias: string | null; alias_en: string | null; title: string | null; title_en: string | null }[]
  >`
    SELECT alias, alias_en, title, title_en
    FROM cic_services
    WHERE id = ${id} AND published = 1
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return isEn ? '/en/services' : '/services';

  const viSlug = (row.alias ?? '').trim();
  const enSlug = (row.alias_en ?? '').trim() || viSlug;
  const hasEnTitle = Boolean(row.title_en?.trim());
  const hasViTitle = Boolean(row.title?.trim());
  const looksLikeEnSlug =
    Boolean(slugHint) && Boolean(row.alias_en?.trim()) && slugHint!.toLowerCase() === row.alias_en!.trim().toLowerCase();

  if (isEn || looksLikeEnSlug) {
    if (hasEnTitle && enSlug) return `/en/services/${encodeURIComponent(enSlug)}`;
    if (hasViTitle && viSlug) return `/services/${encodeURIComponent(viSlug)}`;
    return '/en/services';
  }
  if (hasViTitle && viSlug) return `/services/${encodeURIComponent(viSlug)}`;
  return '/services';
}

async function resolveEventById(id: number, isEn: boolean, slugHint?: string): Promise<string> {
  const sql = getPostgresClient();
  const cleanHint = slugHint?.trim() || '';

  if (isEn) {
    if (cleanHint) {
      const bySlug = await sql<{ id: number; alias: string | null; alias_en: string | null }[]>`
        SELECT id, alias, alias_en
        FROM cic_event
        WHERE published = true
          AND NULLIF(btrim(title_en), '') IS NOT NULL
          AND lower(btrim(alias_en)) = lower(btrim(${cleanHint}))
        LIMIT 1
      `;
      if (bySlug[0]) {
        const enSlug = (bySlug[0].alias_en ?? '').trim() || (bySlug[0].alias ?? '').trim() || String(bySlug[0].id);
        return `/en/events/${encodeURIComponent(enSlug)}`;
      }
    }

    const byId = await sql<{ id: number; alias: string | null; alias_en: string | null }[]>`
      SELECT id, alias, alias_en
      FROM cic_event
      WHERE id = ${id}
        AND published = true
        AND NULLIF(btrim(title_en), '') IS NOT NULL
      LIMIT 1
    `;
    const idRow = byId[0];
    if (idRow) {
      const enAlias = (idRow.alias_en ?? '').trim();
      const aliasMatches =
        !cleanHint ||
        enAlias.toLowerCase() === cleanHint.toLowerCase() ||
        sharesSignificantWords(cleanHint, enAlias);
      if (aliasMatches) {
        const enSlug = enAlias || (idRow.alias ?? '').trim() || String(idRow.id);
        return `/en/events/${encodeURIComponent(enSlug)}`;
      }
    }
    return '/en/events';
  }

  let rows = await sql<{ id: number; alias: string | null }[]>`
    SELECT id, alias
    FROM cic_event
    WHERE id = ${id}
      AND published = true
      AND NULLIF(btrim(title), '') IS NOT NULL
    LIMIT 1
  `;

  if (!rows[0] && cleanHint) {
    rows = await sql<{ id: number; alias: string | null }[]>`
      SELECT id, alias
      FROM cic_event
      WHERE published = true
        AND NULLIF(btrim(title), '') IS NOT NULL
        AND lower(btrim(alias)) = lower(btrim(${cleanHint}))
      LIMIT 1
    `;
  }

  const row = rows[0];
  if (!row) return '/events';
  const viSlug = (row.alias ?? '').trim() || String(row.id);
  return `/events/${encodeURIComponent(viSlug)}`;
}

async function resolveProjectById(id: number, isEn: boolean): Promise<string> {
  const sql = getPostgresClient();
  const rows = await sql<
    { alias: string | null; alias_en: string | null; title: string | null; title_en: string | null }[]
  >`
    SELECT alias, alias_en, title, title_en
    FROM cic_projects
    WHERE id = ${id} AND published = 1
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return isEn ? '/en/projects' : '/projects';

  const viSlug = (row.alias ?? '').trim();
  const enSlug = (row.alias_en ?? '').trim() || viSlug;
  const hasEnTitle = Boolean(row.title_en?.trim());
  const hasViTitle = Boolean(row.title?.trim());

  if (isEn) {
    if (hasEnTitle && enSlug) return `/en/projects/${encodeURIComponent(enSlug)}`;
    if (hasViTitle && viSlug) return `/projects/${encodeURIComponent(viSlug)}`;
    return '/en/projects';
  }
  if (hasViTitle && viSlug) return `/projects/${encodeURIComponent(viSlug)}`;
  return '/projects';
}

async function resolveIndexPhp(searchParams: URLSearchParams): Promise<string> {
  const mod = (searchParams.get('module') ?? '').trim().toLowerCase();
  const lang = (searchParams.get('lang') ?? '').trim().toLowerCase();
  const isEn = lang === 'en' || lang === 'english';
  const idParam = searchParams.get('id');
  const id = idParam ? Number.parseInt(idParam, 10) : NaN;
  const linhvuc = (searchParams.get('linhvuc') ?? '').trim();
  const pageNum = searchParams.get('page');

  if (mod === 'services' || mod === 'service') {
    return Number.isFinite(id) && id > 0 ? resolveServiceById(id, isEn) : isEn ? '/en/services' : '/services';
  }
  if (mod === 'products' || mod === 'product') {
    if (Number.isFinite(id) && id > 0) return resolveProductById(id, isEn);
    if (linhvuc) return resolveLinhVucTarget(linhvuc, isEn, pageNum);
    const catIdParam = searchParams.get('catid') ?? searchParams.get('cid');
    const catId = catIdParam ? Number.parseInt(catIdParam, 10) : NaN;
    if (Number.isFinite(catId) && catId > 0) {
      const taxonomy = await getLegacyTaxonomy();
      const cat = taxonomy.productCategoriesById.get(catId);
      if (cat) {
        return `${isEn ? '/en/products' : '/products'}?category=${encodeURIComponent(isEn ? cat.nameEn : cat.name)}`;
      }
    }
    const q = (searchParams.get('keyword') ?? searchParams.get('q') ?? '').trim();
    if (q) {
      return `${isEn ? '/en/search' : '/search'}?q=${encodeURIComponent(q)}`;
    }
    return isEn ? '/en/products' : '/products';
  }
  if (mod === 'news') {
    if (Number.isFinite(id) && id > 0) return resolveNewsById(id, isEn);
    const catIdParam = searchParams.get('catid') ?? searchParams.get('cid');
    const catId = catIdParam ? Number.parseInt(catIdParam, 10) : NaN;
    if (Number.isFinite(catId) && catId > 0) {
      const taxonomy = await getLegacyTaxonomy();
      const cat = taxonomy.newsCategoriesById.get(catId);
      if (cat) {
        return `${isEn ? '/en/news' : '/news'}?category=${encodeURIComponent(isEn ? cat.aliasEn : cat.alias)}`;
      }
    }
    return isEn ? '/en/news' : '/news';
  }
  if (mod === 'events' || mod === 'event') {
    return Number.isFinite(id) && id > 0 ? resolveEventById(id, isEn) : isEn ? '/en/events' : '/events';
  }
  if (mod === 'projects' || mod === 'project') {
    return Number.isFinite(id) && id > 0 ? resolveProjectById(id, isEn) : isEn ? '/en/projects' : '/projects';
  }
  if (mod === 'contact') {
    return isEn ? '/en/contact' : '/contact';
  }
  if (mod === 'contents' || mod === 'content') {
    if (Number.isFinite(id) && LEGACY_CONTENT_TARGETS[id]) {
      return isEn ? LEGACY_CONTENT_TARGETS[id].en : LEGACY_CONTENT_TARGETS[id].vi;
    }
    return isEn ? '/en/about' : '/gioi-thieu';
  }
  return isEn ? '/en' : '/';
}

/**
 * Resolve any legacy https://www.cic.com.vn/ query-param route (`/index.php`, `?linhvuc=...`)
 * cleanly in a single hop. Runs BEFORE static cic_redirects so query-bearing hubs never lose filters.
 */
export async function resolveLegacyQueryRedirect(
  pathname: string,
  searchParams: URLSearchParams,
): Promise<string | null> {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (normalized === '/index.php') {
    return resolveIndexPhp(searchParams);
  }

  if (normalized === '/flipbooks' || normalized.startsWith('/flipbooks/')) {
    const pdf = (searchParams.get('pdf') ?? '').toLowerCase();
    return pdf.includes('bim') ? '/services/tu-van-bim' : '/gioi-thieu/nang-luc-kinh-nghiem';
  }

  const linhvuc = (searchParams.get('linhvuc') ?? '').trim();
  if (
    linhvuc &&
    (normalized === '/san-pham.html' ||
      normalized === '/san-pham' ||
      normalized === '/products.html' ||
      normalized === '/products' ||
      normalized === '/en/products')
  ) {
    const isEn = normalized === '/products.html' || normalized.startsWith('/en/');
    return resolveLinhVucTarget(linhvuc, isEn, searchParams.get('page'));
  }

  return null;
}

/**
 * Resolve dynamic legacy https://www.cic.com.vn/ path patterns in a single HTTP 301 hop:
 * - `-n{id}` / `-ne{id}` (news)
 * - `-p{id}` / `-pe{id}` (products)
 * - `-s{id}` / `-se{id}` (services)
 * - `-k{id}` / `-ke{id}` (events)
 * - `-cn{id}` / `-cne{id}` (news categories)
 * - `-cp{id}` / `-cpe{id}` (product categories)
 * - `-c{id}` / `-ce{id}` (static content pages)
 * - `-page{n}` pagination suffixes
 * - Legacy folder prefixes (`/san-pham/*`, `/tin-tuc/*`, `/dich-vu/*`, `/du-an/*`, `/su-kien/*`)
 * - Generic `.html` suffix stripping for any remaining legacy URLs
 */
export async function resolveLegacyPathRedirect(
  pathname: string,
  searchParams: URLSearchParams,
): Promise<string | null> {
  const decoded = safeDecode(pathname).trim();
  if (!decoded || decoded === '/') return null;

  const lower = decoded.toLowerCase();
  if (
    BYPASS_EXACT.has(lower) ||
    BYPASS_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`))
  ) {
    return null;
  }

  const withoutTrailing = decoded.replace(/\/+$/, '') || '/';
  const hadHtml = /\.html$/i.test(withoutTrailing);
  let stripped = hadHtml ? withoutTrailing.slice(0, -5) : withoutTrailing;

  let pageNum: string | null = searchParams.get('page');
  const pageMatch = stripped.match(/-page(\d+)$/i);
  if (pageMatch) {
    pageNum = pageMatch[1];
    stripped = stripped.slice(0, pageMatch.index);
  }

  const strippedLower = stripped.toLowerCase();

  // Check static hubs first (handles `-page2.html` variants like `/su-kien-page2.html`)
  if (LEGACY_ALWAYS_REDIRECT_HUBS[strippedLower]) {
    return appendPageParam(LEGACY_ALWAYS_REDIRECT_HUBS[strippedLower], pageNum);
  }
  if ((hadHtml || Boolean(pageMatch)) && LEGACY_HTML_ONLY_EN_HUBS[strippedLower]) {
    return appendPageParam(LEGACY_HTML_ONLY_EN_HUBS[strippedLower], pageNum);
  }

  // Match legacy ID suffix on the final path segment (for .html, -pageN, root-level slugs, or legacy folders)
  const segments = stripped.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? '';
  const canMatchLegacySuffix =
    hadHtml ||
    Boolean(pageMatch) ||
    segments.length <= 1 ||
    /^\/(san-pham|tin-tuc|dich-vu|du-an|su-kien|products|news)\//i.test(lower);
  const suffixMatch = canMatchLegacySuffix
    ? lastSegment.match(/^(.+?)-(cne|cpe|ne|pe|se|ke|ce|cn|cp|n|p|s|k|c)(\d+)$/i)
    : null;

  if (suffixMatch) {
    const slugHint = suffixMatch[1];
    const kind = suffixMatch[2].toLowerCase();
    const id = Number.parseInt(suffixMatch[3], 10);
    const isEnKind =
      kind.endsWith('e') ||
      lower.startsWith('/products/') ||
      lower.startsWith('/news/') ||
      lower.startsWith('/en/');

    if (Number.isFinite(id) && id > 0) {
      if (kind === 'c' || kind === 'ce') {
        const mapped = LEGACY_CONTENT_TARGETS[id];
        if (mapped) return isEnKind ? mapped.en : mapped.vi;
        return isEnKind ? '/en/about' : '/gioi-thieu';
      }

      if (kind === 'cn' || kind === 'cne') {
        const taxonomy = await getLegacyTaxonomy();
        const cat = taxonomy.newsCategoriesById.get(id);
        const base = isEnKind ? '/en/news' : '/news';
        if (!cat) return appendPageParam(base, pageNum);
        const alias = isEnKind ? cat.aliasEn : cat.alias;
        return appendPageParam(`${base}?category=${encodeURIComponent(alias)}`, pageNum);
      }

      if (kind === 'cp' || kind === 'cpe') {
        const taxonomy = await getLegacyTaxonomy();
        const cat = taxonomy.productCategoriesById.get(id);
        const base = isEnKind ? '/en/products' : '/products';
        if (!cat) return appendPageParam(base, pageNum);
        const catName = isEnKind ? cat.nameEn : cat.name;
        return appendPageParam(`${base}?category=${encodeURIComponent(catName)}`, pageNum);
      }

      if (kind === 'p' || kind === 'pe') {
        return resolveProductById(id, isEnKind);
      }

      if (kind === 'n' || kind === 'ne') {
        return resolveNewsById(id, isEnKind, slugHint);
      }

      if (kind === 's' || kind === 'se') {
        return resolveServiceById(id, isEnKind, slugHint);
      }

      if (kind === 'k' || kind === 'ke') {
        return resolveEventById(id, isEnKind, slugHint);
      }
    }
  }

  // Legacy search query paths (`/tim-kiem/bim.html` -> `/search?q=bim`, `/search/bim.html` -> `/en/search?q=bim`)
  const searchMatch = stripped.match(/^\/(tim-kiem|search)\/(.+)$/i);
  if (searchMatch) {
    const isEnSearch = searchMatch[1].toLowerCase() === 'search';
    const rawKw = searchMatch[2].replace(/^\/+/, '').replace(/-/g, ' ').trim();
    const target = isEnSearch ? '/en/search' : '/search';
    return rawKw ? `${target}?q=${encodeURIComponent(rawKw)}` : target;
  }

  // Legacy folder prefix normalization (e.g. /san-pham/xyz.html -> /products/xyz, /tin-tuc/xyz -> /news/xyz)
  const folderMappings: Array<[RegExp, string, 'products' | 'news' | null]> = [
    [/^\/en\/san-pham\/(.+)$/i, '/en/products', 'products'],
    [/^\/en\/tin-tuc\/(.+)$/i, '/en/news', 'news'],
    [/^\/en\/dich-vu\/(.+)$/i, '/en/services', null],
    [/^\/en\/du-an\/(.+)$/i, '/en/projects', null],
    [/^\/en\/su-kien\/(.+)$/i, '/en/events', null],
    [/^\/san-pham\/(.+)$/i, '/products', 'products'],
    [/^\/tin-tuc\/(.+)$/i, '/news', 'news'],
    [/^\/dich-vu\/(.+)$/i, '/services', null],
    [/^\/du-an\/(.+)$/i, '/projects', null],
    [/^\/su-kien\/(.+)$/i, '/events', null],
  ];

  for (const [pattern, targetPrefix, taxonomyKind] of folderMappings) {
    const m = stripped.match(pattern);
    if (m) {
      const rest = m[1].replace(/^\/+/, '');
      const isEnTarget = targetPrefix.startsWith('/en/');
      if (taxonomyKind === 'products' && !rest.includes('/')) {
        const taxonomy = await getLegacyTaxonomy();
        const cat = taxonomy.productCategoriesByKey.get(rest.toLowerCase());
        if (cat) {
          return appendPageParam(
            `${targetPrefix}?category=${encodeURIComponent(isEnTarget ? cat.nameEn : cat.name)}`,
            pageNum,
          );
        }
      }
      if (taxonomyKind === 'news' && !rest.includes('/')) {
        const taxonomy = await getLegacyTaxonomy();
        const cat = taxonomy.newsCategoriesByAlias.get(rest.toLowerCase());
        if (cat) {
          return appendPageParam(
            `${targetPrefix}?category=${encodeURIComponent(isEnTarget ? cat.aliasEn : cat.alias)}`,
            pageNum,
          );
        }
      }
      const encodedRest = rest
        .split('/')
        .filter(Boolean)
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      return appendPageParam(`${targetPrefix}/${encodedRest}`, pageNum);
    }
  }

  // Fallback for any other `.html` legacy URL or `-page{n}` URL
  if (hadHtml || pageMatch) {
    const cleanTarget = stripped.startsWith('/') ? stripped : `/${stripped}`;
    return appendPageParam(cleanTarget || '/', pageNum);
  }

  return null;
}

/**
 * Resolve direct `/products/:slug` or `/en/products/:slug` requests whose
 * published product configures an external `landing_page` URL so proxy.ts can
 * return a true HTTP 301 (bypassing loading.tsx streaming meta-refresh).
 */
export async function resolveProductExternalRedirect(pathname: string): Promise<string | null> {
  const match = pathname.match(/^\/(?:en\/)?products\/([^/]+)\/?$/i);
  if (!match) return null;

  const rawSlug = match[1]?.trim() ?? '';
  if (!rawSlug) return null;

  const decoded = safeDecode(rawSlug).trim();
  if (!decoded) return null;

  try {
    const sql = getPostgresClient();
    const rows = await sql<{ landing_page: string | null }[]>`
      SELECT landing_page
      FROM cic_products
      WHERE published = true
        AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
        AND COALESCE(btrim(landing_page), '') ~* '^https?://'
        AND (
          lower(btrim(alias)) = lower(btrim(${rawSlug}))
          OR lower(btrim(alias)) = lower(btrim(${decoded}))
          OR lower(btrim(alias_en)) = lower(btrim(${rawSlug}))
          OR lower(btrim(alias_en)) = lower(btrim(${decoded}))
          OR id::text = ${rawSlug}
          OR id::text = ${decoded}
        )
      LIMIT 1
    `;
    return normalizeExternalProductUrl(rows[0]?.landing_page);
  } catch (err) {
    console.warn('[legacyUrlResolver] Failed to check external product redirect:', err);
    return null;
  }
}
