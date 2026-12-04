import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { CmsPrincipal } from '@/server/auth/guards';
import type {
  CreateNotificationInput,
  CmsNotificationItem,
  GetNotificationsOptions,
  GetNotificationsResult,
} from './types';

const NOTIFICATION_CACHE_TTL_MS = 15_000;
const MAX_NOTIFICATION_CACHE_ENTRIES = 200;

declare global {
  var __cicNotificationsCache: Map<string, { data: GetNotificationsResult; expiresAt: number }> | undefined;
}

const notificationsCache =
  globalThis.__cicNotificationsCache ?? (globalThis.__cicNotificationsCache = new Map());

export function invalidateCmsNotificationsCache(userId?: number): void {
  if (userId == null) {
    notificationsCache.clear();
    return;
  }
  const prefix = `${userId}:`;
  for (const key of notificationsCache.keys()) {
    if (key.startsWith(prefix)) {
      notificationsCache.delete(key);
    }
  }
}

/**
 * Creates a CMS notification safely.
 * Non-blocking: catches any internal database error to ensure caller operations succeed.
 */
export async function createCmsNotification(input: CreateNotificationInput): Promise<number | null> {
  try {
    const sql = getPostgresClient();
    const [row] = await sql`
      INSERT INTO cms_notifications (
        title,
        description,
        type,
        target_module,
        target_action,
        target_user_id,
        link_url,
        metadata
      ) VALUES (
        ${input.title.trim()},
        ${input.description?.trim() || null},
        ${input.type},
        ${input.targetModule || null},
        ${input.targetAction || 'view'},
        ${input.targetUserId || null},
        ${input.linkUrl || null},
        ${sql.json((input.metadata || {}) as never)}
      )
      RETURNING id
    `;
    invalidateCmsNotificationsCache(input.targetUserId ?? undefined);
    return row?.id ? Number(row.id) : null;
  } catch (error) {
    console.error('[createCmsNotification Error]:', error);
    return null;
  }
}

/**
 * Retrieves visible notifications for the given CMS principal in a single SQL round-trip,
 * enforcing RBAC and independent read tracking.
 */
export async function getCmsNotifications(
  principal: CmsPrincipal,
  options: GetNotificationsOptions = {}
): Promise<GetNotificationsResult> {
  const limit = Math.min(Math.max(options.limit || 20, 1), 100);
  const offset = Math.max(options.offset || 0, 0);
  const userId = principal.legacyUserId;
  const typeKey = options.type || 'all';
  const unreadKey = options.unreadOnly ? '1' : '0';
  const cacheKey = `${userId}:${limit}:${offset}:${typeKey}:${unreadKey}`;

  const cached = notificationsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const sql = getPostgresClient();
  const isAdministrator = principal.isAdministrator;
  const allowedModules = Array.from(new Set(principal.permissions.map((p) => p.module.toLowerCase())));

  const rbacFilter = isAdministrator
    ? sql`(n.target_user_id IS NULL OR n.target_user_id = ${userId})`
    : allowedModules.length > 0
    ? sql`(n.target_user_id = ${userId} OR (n.target_user_id IS NULL AND LOWER(n.target_module) IN ${sql(allowedModules)}))`
    : sql`n.target_user_id = ${userId}`;

  const typeFilter = options.type && options.type !== 'all'
    ? sql`AND n.type = ${options.type}`
    : sql``;

  const unreadPageFilter = options.unreadOnly
    ? sql`WHERE unread = true`
    : sql``;

  // Single-query CTE: computes total, unread_count, and paginated items in 1 DB round-trip.
  const [summaryRow] = await sql<
    Array<{
      total: number;
      unread_count: number;
      items: Array<Record<string, unknown>> | null;
    }>
  >`
    WITH matched AS (
      SELECT
        n.id,
        n.title,
        n.description,
        n.type,
        n.target_module,
        n.target_action,
        n.target_user_id,
        n.link_url,
        n.metadata,
        n.created_at,
        (nr.read_at IS NULL) AS unread
      FROM cms_notifications n
      LEFT JOIN cms_notification_reads nr
        ON nr.notification_id = n.id AND nr.user_id = ${userId}
      WHERE ${rbacFilter}
        ${typeFilter}
    ),
    counts AS (
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE unread)::int AS unread_count
      FROM matched
    ),
    page AS (
      SELECT *
      FROM matched
      ${unreadPageFilter}
      ORDER BY created_at DESC, id DESC
      LIMIT ${limit}
      OFFSET ${offset}
    )
    SELECT
      (SELECT total FROM counts) AS total,
      (SELECT unread_count FROM counts) AS unread_count,
      COALESCE((SELECT jsonb_agg(p ORDER BY p.created_at DESC, p.id DESC) FROM page p), '[]'::jsonb) AS items
  `;

  const rawItems = Array.isArray(summaryRow?.items) ? summaryRow.items : [];
  const notifications: CmsNotificationItem[] = rawItems.map((r) => ({
    id: String(r.id),
    title: String(r.title || ''),
    description: String(r.description || ''),
    type: r.type as CmsNotificationItem['type'],
    targetModule: r.target_module ? String(r.target_module) : null,
    targetAction: r.target_action ? String(r.target_action) : null,
    targetUserId: r.target_user_id ? Number(r.target_user_id) : null,
    linkUrl: r.link_url ? String(r.link_url) : null,
    metadata: (r.metadata as Record<string, unknown>) || {},
    unread: Boolean(r.unread),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at || ''),
  }));

  const result: GetNotificationsResult = {
    notifications,
    total: Number(summaryRow?.total || 0),
    unreadCount: Number(summaryRow?.unread_count || 0),
  };

  if (notificationsCache.size >= MAX_NOTIFICATION_CACHE_ENTRIES) {
    const oldestKey = notificationsCache.keys().next().value;
    if (oldestKey !== undefined) notificationsCache.delete(oldestKey);
  }
  notificationsCache.set(cacheKey, {
    data: result,
    expiresAt: Date.now() + NOTIFICATION_CACHE_TTL_MS,
  });

  return result;
}

/**
 * Marks a single notification as read for the current user.
 */
export async function markNotificationAsRead(
  principal: CmsPrincipal,
  notificationId: number
): Promise<boolean> {
  try {
    const sql = getPostgresClient();
    const userId = principal.legacyUserId;

    await sql`
      INSERT INTO cms_notification_reads (notification_id, user_id, read_at)
      VALUES (${notificationId}, ${userId}, NOW())
      ON CONFLICT (notification_id, user_id)
      DO UPDATE SET read_at = NOW()
    `;
    invalidateCmsNotificationsCache(userId);
    return true;
  } catch (error) {
    console.error('[markNotificationAsRead Error]:', error);
    return false;
  }
}

/**
 * Marks all visible notifications as read for the current user.
 */
export async function markAllNotificationsAsRead(principal: CmsPrincipal): Promise<boolean> {
  try {
    const sql = getPostgresClient();
    const userId = principal.legacyUserId;

    const isAdministrator = principal.isAdministrator;
    const allowedModules = Array.from(new Set(principal.permissions.map((p) => p.module.toLowerCase())));

    const rbacFilter = isAdministrator
      ? sql`(n.target_user_id IS NULL OR n.target_user_id = ${userId})`
      : allowedModules.length > 0
      ? sql`(n.target_user_id = ${userId} OR (n.target_user_id IS NULL AND LOWER(n.target_module) IN ${sql(allowedModules)}))`
      : sql`n.target_user_id = ${userId}`;

    await sql`
      INSERT INTO cms_notification_reads (notification_id, user_id, read_at)
      SELECT n.id, ${userId}, NOW()
      FROM cms_notifications n
      LEFT JOIN cms_notification_reads nr
        ON nr.notification_id = n.id AND nr.user_id = ${userId}
      WHERE ${rbacFilter} AND nr.read_at IS NULL
      ON CONFLICT (notification_id, user_id)
      DO UPDATE SET read_at = NOW()
    `;
    invalidateCmsNotificationsCache(userId);
    return true;
  } catch (error) {
    console.error('[markAllNotificationsAsRead Error]:', error);
    return false;
  }
}

/**
 * Deletes a notification (allowed for administrators or author of target).
 */
export async function deleteNotification(
  principal: CmsPrincipal,
  notificationId: number
): Promise<boolean> {
  try {
    const sql = getPostgresClient();
    if (!principal.isAdministrator) {
      const result = await sql`
        DELETE FROM cms_notifications
        WHERE id = ${notificationId} AND target_user_id = ${principal.legacyUserId}
      `;
      if (result.count > 0) invalidateCmsNotificationsCache(principal.legacyUserId);
      return result.count > 0;
    }

    const result = await sql`
      DELETE FROM cms_notifications
      WHERE id = ${notificationId}
    `;
    if (result.count > 0) invalidateCmsNotificationsCache();
    return result.count > 0;
  } catch (error) {
    console.error('[deleteNotification Error]:', error);
    return false;
  }
}
