import 'server-only';
import { createHash } from 'node:crypto';
import { getPostgresClient } from '@/server/db/postgres';
import { checkRateLimit } from '@/server/auth/rate-limit';
import type { TrackablePagePath } from '../pathGuard';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const VISITOR_RETENTION_DAYS = 90;

export interface RecordPageViewInput {
  target: TrackablePagePath;
  clientIp: string;
  userAgent: string;
}

export interface RecordPageViewResult {
  recorded: boolean;
  reason?: 'rate_limited' | 'path_cooldown';
}

function getVietnamDateKey(nowMs: number): string {
  const vn = new Date(nowMs + VN_OFFSET_MS);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getUtcHourBucketIso(nowMs: number): string {
  const d = new Date(nowMs);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
}

/**
 * Generates an irreversible daily anonymous visitor hash (no raw IP stored).
 * Rotating by Vietnam date ensures daily uniqueness without long-term cross-day tracking.
 */
function buildDailyVisitorHash(clientIp: string, userAgent: string, vnDateKey: string): string {
  const secretSalt = process.env.ANALYTICS_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'cic-first-party-salt';
  return createHash('sha256')
    .update(`${vnDateKey}|${clientIp}|${userAgent.slice(0, 180)}|${secretSalt}`)
    .digest('hex')
    .slice(0, 32);
}

/**
 * Persists a single validated public page view into:
 * 1. `cic_page_views_hourly` (hourly aggregated page views per normalized path & locale)
 * 2. `cic_daily_visitors` (site-wide deduplicated anonymous daily visitor hashes)
 * 3. `cic_news.hits` (when reading a published news article)
 */
export async function recordPageView({
  target,
  clientIp,
  userAgent,
}: RecordPageViewInput): Promise<RecordPageViewResult> {
  // 1. Global per-IP rate limit (max 60 views/minute)
  const ipLimit = checkRateLimit(`pv:ip:${clientIp}`, {
    windowSeconds: 60,
    maxRequests: 60,
  });
  if (!ipLimit.success) {
    return { recorded: false, reason: 'rate_limited' };
  }

  // 2. Per-IP + per-path F5 cooldown (ignore repeated reloads of the exact same URL within 30s)
  const pathCooldown = checkRateLimit(`pv:path:${clientIp}:${target.path}`, {
    windowSeconds: 30,
    maxRequests: 1,
  });
  if (!pathCooldown.success) {
    return { recorded: false, reason: 'path_cooldown' };
  }

  const nowMs = Date.now();
  const viewHourIso = getUtcHourBucketIso(nowMs);
  const vnDateKey = getVietnamDateKey(nowMs);
  const visitorHash = buildDailyVisitorHash(clientIp, userAgent, vnDateKey);
  const sql = getPostgresClient();

  const tasks: Promise<unknown>[] = [
    sql`
      INSERT INTO cic_page_views_hourly (view_hour, path, locale, views)
      VALUES (${viewHourIso}::timestamptz, ${target.path}, ${target.locale}, 1)
      ON CONFLICT (view_hour, path, locale)
      DO UPDATE SET views = cic_page_views_hourly.views + 1
    `,
    sql`
      INSERT INTO cic_daily_visitors (view_date, visitor_hash, locale)
      VALUES (${vnDateKey}::date, ${visitorHash}, ${target.locale})
      ON CONFLICT (view_date, visitor_hash) DO NOTHING
    `,
  ];

  if (target.newsSlug) {
    tasks.push(
      sql`
        UPDATE cic_news
        SET hits = COALESCE(hits, 0) + 1
        WHERE published = true
          AND (start_time IS NULL OR start_time <= NOW())
          AND (lower(btrim(alias)) = lower(btrim(${target.newsSlug}))
            OR lower(btrim(alias_en)) = lower(btrim(${target.newsSlug})))
      `
    );
  }

  // Opportunistic low-frequency retention cleanup (~1% of requests) for daily visitor hashes
  if (Math.random() < 0.01) {
    tasks.push(
      sql`
        DELETE FROM cic_daily_visitors
        WHERE view_date < (CURRENT_DATE - ${VISITOR_RETENTION_DAYS}::int)
      `.catch(() => undefined)
    );
  }

  await Promise.all(tasks);
  return { recorded: true };
}
