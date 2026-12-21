import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';

export interface CachedRedirectRule {
  id: number | string;
  targetPath: string;
  statusCode: 301 | 302;
}

const REDIRECT_CACHE_TTL_MS = 30_000;

interface RedirectCacheState {
  cachedMap: Map<string, CachedRedirectRule> | null;
  cacheLoadedAt: number;
  inflightLoad: Promise<Map<string, CachedRedirectRule>> | null;
}

declare global {
  var __cicRedirectCacheState: RedirectCacheState | undefined;
}

function getCacheState(): RedirectCacheState {
  if (!globalThis.__cicRedirectCacheState) {
    globalThis.__cicRedirectCacheState = {
      cachedMap: null,
      cacheLoadedAt: 0,
      inflightLoad: null,
    };
  }
  return globalThis.__cicRedirectCacheState;
}

/**
 * Normalize a redirect source/target pathname for case-insensitive matching
 * and consistent trailing-slash handling (preserving '/' as root).
 */
export function normalizeRedirectPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const lowered = trimmed.toLowerCase();
  if (lowered === '/') return '/';
  const withoutTrailing = lowered.replace(/\/+$/, '');
  return withoutTrailing || '/';
}

async function loadActiveRedirectsFromDb(): Promise<Map<string, CachedRedirectRule>> {
  const sql = getPostgresClient();
  const [erpRows, localRows] = await Promise.all([
    sql<{ id: string; source_path: string; target_path: string; status_code: number }[]>`
      SELECT id::text AS id, source_path, target_url AS target_path, status_code
      FROM public.mkt_web_redirects
      WHERE asset_id = '337832b9-0e71-498b-8f3a-a0b687dccb8e'::uuid
        AND is_active = true
      ORDER BY updated_at DESC
    `.catch(() => []),
    sql<{ id: number; source_path: string; target_path: string; status_code: number }[]>`
      SELECT id, source_path, target_path, status_code
      FROM cic_redirects
      WHERE is_active = true
      ORDER BY id DESC
    `,
  ]);

  const nextMap = new Map<string, CachedRedirectRule>();
  for (const row of erpRows) {
    const normalizedSource = normalizeRedirectPath(row.source_path);
    if (!normalizedSource) continue;
    if (!nextMap.has(normalizedSource)) {
      nextMap.set(normalizedSource, {
        id: row.id,
        targetPath: row.target_path.trim(),
        statusCode: row.status_code === 302 ? 302 : 301,
      });
    }
  }
  for (const row of localRows) {
    const normalizedSource = normalizeRedirectPath(row.source_path);
    if (!normalizedSource) continue;
    if (!nextMap.has(normalizedSource)) {
      nextMap.set(normalizedSource, {
        id: row.id,
        targetPath: row.target_path.trim(),
        statusCode: row.status_code === 302 ? 302 : 301,
      });
    }
  }
  return nextMap;
}

/**
 * Return cached active redirects with a 30s TTL and in-flight deduplication.
 * Falls back gracefully if PostgreSQL is temporarily unavailable so public routes never crash.
 */
export async function getActiveRedirectMap(): Promise<Map<string, CachedRedirectRule>> {
  const state = getCacheState();
  const now = Date.now();
  if (state.cachedMap && now - state.cacheLoadedAt < REDIRECT_CACHE_TTL_MS) {
    return state.cachedMap;
  }
  if (state.inflightLoad) {
    return state.inflightLoad;
  }

  state.inflightLoad = loadActiveRedirectsFromDb()
    .then((nextMap) => {
      state.cachedMap = nextMap;
      state.cacheLoadedAt = Date.now();
      return nextMap;
    })
    .catch((err) => {
      console.warn('[redirectCache] Failed to load cic_redirects:', err);
      return state.cachedMap ?? new Map<string, CachedRedirectRule>();
    })
    .finally(() => {
      state.inflightLoad = null;
    });

  return state.inflightLoad;
}

/**
 * Invalidate the in-memory redirect map immediately after CMS mutations.
 */
export function invalidateRedirectCache(): void {
  const state = getCacheState();
  state.cachedMap = null;
  state.cacheLoadedAt = 0;
}

function recordRedirectHit(id: number | string): void {
  try {
    const sql = getPostgresClient();
    if (typeof id === 'string') {
      void sql`UPDATE public.mkt_web_redirects SET hit_count = COALESCE(hit_count, 0) + 1 WHERE id = ${id}::uuid`.catch(() => {});
    } else {
      void sql`UPDATE cic_redirects SET hit_count = hit_count + 1 WHERE id = ${id}`.catch(() => {});
    }
  } catch {
    // Non-blocking hit counter
  }
}

/**
 * Look up an active redirect rule for an incoming pathname.
 */
export async function matchActiveRedirect(pathname: string): Promise<CachedRedirectRule | null> {
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    decodedPath = pathname;
  }

  const normalized = normalizeRedirectPath(decodedPath);
  if (!normalized || normalized === '/') {
    return null;
  }

  const map = await getActiveRedirectMap();
  const match = map.get(normalized);

  if (!match) return null;

  recordRedirectHit(match.id);
  return match;
}

/**
 * Build a validated redirect destination URL for relative or http(s) targets,
 * blocking protocol-relative (`//`), dangerous schemes, and self-redirect loops.
 */
export function buildSafeRedirectDestination(targetPath: string, requestUrl: string): URL | null {
  const target = targetPath.trim();
  if (!target || target.startsWith('//')) {
    return null;
  }

  let currentUrl: URL;
  try {
    currentUrl = new URL(requestUrl);
  } catch {
    return null;
  }

  if (target.startsWith('/')) {
    try {
      const destination = new URL(target, currentUrl.origin);
      if (!destination.search && currentUrl.search) {
        destination.search = currentUrl.search;
      }
      if (
        normalizeRedirectPath(destination.pathname) === normalizeRedirectPath(currentUrl.pathname) &&
        destination.search === currentUrl.search
      ) {
        return null;
      }
      return destination;
    } catch {
      return null;
    }
  }

  if (/^https?:\/\//i.test(target)) {
    try {
      const destination = new URL(target);
      if (destination.protocol !== 'http:' && destination.protocol !== 'https:') {
        return null;
      }
      if (destination.href === currentUrl.href) {
        return null;
      }
      return destination;
    } catch {
      return null;
    }
  }

  return null;
}
