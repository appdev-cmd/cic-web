import 'server-only';
import { cache } from 'react';
import { revalidateTag, unstable_cache } from 'next/cache';
import type { User } from '@supabase/supabase-js';
import { getDatabaseClient } from '@/server/db/foundation';
import { getPostgresClient } from '@/server/db/postgres';
import { AppError } from '@/server/errors';

import { cookies } from 'next/headers';

export type CmsPermission = Readonly<{ module: string; action: string }>;
export type CmsPrincipal = Readonly<{
  authUser: User;
  legacyUserId: number;
  email: string;
  username: string;
  fullName: string;
  avatar: string;
  lastVisitTime: string | null;
  roleCodes: readonly string[];
  permissions: readonly CmsPermission[];
  isAdministrator: boolean;
}>;
const normalize = (value: string) => value.trim().toLowerCase();

const CMS_RBAC_CACHE_TAG = 'cms-rbac';
const MAX_AUTH_CACHE_ENTRIES = 500;
const USER_CACHE_TTL_MS = 60_000;
const PRINCIPAL_CACHE_TTL_MS = 120_000;

type CachedPrincipalData = Readonly<{
  legacyUserId: number;
  email: string;
  username: string;
  fullName: string;
  avatar: string;
  lastVisitTime: string | null;
  roleCodes: readonly string[];
  permissions: readonly CmsPermission[];
  isAdministrator: boolean;
}>;

declare global {
  var __cicUserAuthCache: Map<string, { user: User; expiresAt: number }> | undefined;
  var __cicPrincipalCache: Map<string, { data: CachedPrincipalData; expiresAt: number }> | undefined;
}

const userAuthCache =
  globalThis.__cicUserAuthCache ?? (globalThis.__cicUserAuthCache = new Map());
const principalCache =
  globalThis.__cicPrincipalCache ?? (globalThis.__cicPrincipalCache = new Map());

function setBoundedCache<T>(map: Map<string, T>, key: string, value: T): void {
  if (map.size >= MAX_AUTH_CACHE_ENTRIES && !map.has(key)) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, value);
}

function toIsoDateOrNull(value: unknown): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() <= 1971) return null;
  return parsed.toISOString();
}

function revalidateCmsRbacTag(): void {
  try {
    revalidateTag(CMS_RBAC_CACHE_TAG, 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

export function invalidateAllAuthCaches(): void {
  userAuthCache.clear();
  principalCache.clear();
  revalidateCmsRbacTag();
}

export const requireAuthenticatedUser = cache(async function requireAuthenticatedUser() {
  const cookieStore = await cookies();
  const authKey = cookieStore
    .getAll()
    .filter((c) => c.name.startsWith('sb-'))
    .map((c) => `${c.name}=${c.value}`)
    .join(';');

  // Fast-path: no Supabase auth cookies at all means definitely unauthenticated.
  if (!authKey) {
    throw new AppError('Authentication required.', 'UNAUTHENTICATED');
  }

  const cached = userAuthCache.get(authKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.user;
  }

  const client = await getDatabaseClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new AppError('Authentication required.', 'UNAUTHENTICATED', error);

  setBoundedCache(userAuthCache, authKey, {
    user: data.user,
    expiresAt: Date.now() + USER_CACHE_TTL_MS,
  });

  return data.user;
});

export function invalidateCmsPrincipalCache(authUserId?: string): void {
  if (authUserId) {
    principalCache.delete(authUserId);
  } else {
    principalCache.clear();
  }
  revalidateCmsRbacTag();
}

const loadCachedPrincipalData = unstable_cache(
  async (authUserId: string, fallbackEmail: string): Promise<CachedPrincipalData | null> => {
    // Single-query RBAC + shell profile projection in 1 DB round-trip.
    const sql = getPostgresClient();
    const [row] = await sql<
      Array<{
        id: number;
        email: string | null;
        username: string | null;
        full_name: string | null;
        image: string | null;
        last_visit_time: Date | string | null;
        account_status: string | null;
        published: boolean | null;
        role_codes: string[] | null;
        raw_permissions: Array<{ action: string; module: string; task: string | null }> | null;
      }>
    >`
      WITH target_user AS (
        SELECT id, email, username, full_name, image, last_visit_time, account_status, published
        FROM cic_users
        WHERE auth_user_id = ${authUserId}::uuid
        LIMIT 1
      ),
      active_roles AS (
        SELECT ur.role_id, r.code
        FROM cic_user_roles ur
        JOIN cic_roles r ON r.id = ur.role_id
        JOIN target_user u ON u.id = ur.user_id
        WHERE ur.status = 'active' AND r.status = 'active'
      )
      SELECT
        u.id,
        u.email,
        u.username,
        u.full_name,
        u.image,
        u.last_visit_time,
        u.account_status,
        u.published,
        COALESCE((SELECT array_agg(ar.code) FROM active_roles ar), ARRAY[]::text[]) AS role_codes,
        COALESCE(
          (
            SELECT jsonb_agg(jsonb_build_object('action', rp.action, 'module', pt.module, 'task', pt._task))
            FROM cic_role_permissions rp
            JOIN cic_permission_tasks pt ON pt.id = rp.permission_task_id
            WHERE rp.role_id IN (SELECT role_id FROM active_roles)
              AND rp.allowed = true
          ),
          '[]'::jsonb
        ) AS raw_permissions
      FROM target_user u
    `;

    if (!row || row.account_status !== 'active' || row.published === false) {
      return null;
    }

    const roleCodes = (Array.isArray(row.role_codes) ? row.role_codes : []).map((code) => normalize(String(code)));
    const isAdministrator = roleCodes.some((code) => code === 'admin' || code === 'superadmin');

    let permissions: CmsPermission[] = [];
    if (!isAdministrator && Array.isArray(row.raw_permissions)) {
      permissions = row.raw_permissions.flatMap((perm) => {
        const mod = normalize(String(perm.module ?? ''));
        const act = normalize(String(perm.action ?? ''));
        const task = perm.task ? normalize(String(perm.task)) : '';
        return [
          { module: mod, action: act },
          ...(task ? [{ module: task, action: act }] : []),
          ...(mod === 'roles' ? [{ module: 'permissions', action: act }] : []),
          ...(mod === 'permissions' ? [{ module: 'roles', action: act }] : []),
        ];
      });
    }

    return {
      legacyUserId: Number(row.id),
      email: String(row.email ?? fallbackEmail ?? ''),
      username: String(row.username ?? ''),
      fullName: String(row.full_name ?? row.username ?? fallbackEmail ?? ''),
      avatar: typeof row.image === 'string' ? row.image.trim() : '',
      lastVisitTime: toIsoDateOrNull(row.last_visit_time),
      roleCodes,
      permissions,
      isAdministrator,
    };
  },
  ['cms-principal-v2'],
  { revalidate: 120, tags: [CMS_RBAC_CACHE_TAG] }
);

/** Resolves the request session to the active CMS profile and effective RBAC projection. */
export const getCurrentCmsPrincipal = cache(async function getCurrentCmsPrincipal(): Promise<CmsPrincipal> {
  const authUser = await requireAuthenticatedUser();

  const cached = principalCache.get(authUser.id);
  if (cached && Date.now() < cached.expiresAt) {
    return { authUser, ...cached.data };
  }

  const principalData = await loadCachedPrincipalData(authUser.id, authUser.email ?? '');
  if (!principalData) {
    throw new AppError('CMS access denied.', 'FORBIDDEN');
  }

  setBoundedCache(principalCache, authUser.id, {
    data: principalData,
    expiresAt: Date.now() + PRINCIPAL_CACHE_TTL_MS,
  });

  return { authUser, ...principalData };
});

export const requireCmsAccess = getCurrentCmsPrincipal;
export function can(principal: CmsPrincipal, module: string, action: string): boolean {
  if (principal.isAdministrator) return true;
  const expectedModule = normalize(module);
  const expectedAction = normalize(action);
  return principal.permissions.some((permission) => permission.module === expectedModule && permission.action === expectedAction);
}
export async function requirePermission(module: string, action: string): Promise<CmsPrincipal> {
  const principal = await getCurrentCmsPrincipal();
  if (!can(principal, module, action)) {
    try {
      const { writeAuditEvent } = await import('@/server/audit/writer');
      const { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } = await import('@/server/audit/registry');
      await writeAuditEvent(principal, {
        action: AUDIT_ACTIONS.SECURITY_ACCESS_DENIED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: `${module}:${action}`,
        entityTitle: `Từ chối truy cập quyền [${module}.${action}]`,
        module: 'permissions',
        workspace: 'global',
        result: 'denied',
        resultMessage: `Tài khoản ${principal.fullName || principal.username} (ID: ${principal.legacyUserId}) không có quyền thực hiện thao tác [${action}] trên phân hệ [${module}].`,
        metadata: { attemptedModule: module, attemptedAction: action, roleCodes: principal.roleCodes },
      });
    } catch {
      // Do not allow audit recording failure to bypass the permission barrier
    }
    throw new AppError('Permission denied.', 'FORBIDDEN');
  }
  return principal;
}

export async function requireAdministrator(contextLabel = 'system.integrations'): Promise<CmsPrincipal> {
  const principal = await getCurrentCmsPrincipal();
  if (!principal.isAdministrator) {
    try {
      const { writeAuditEvent } = await import('@/server/audit/writer');
      const { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } = await import('@/server/audit/registry');
      await writeAuditEvent(principal, {
        action: AUDIT_ACTIONS.SECURITY_ACCESS_DENIED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: contextLabel,
        entityTitle: `Từ chối truy cập quyền quản trị [${contextLabel}]`,
        module: 'settings',
        workspace: 'global',
        result: 'denied',
        resultMessage: `Tài khoản ${principal.fullName || principal.username} (ID: ${principal.legacyUserId}) không có quyền Quản trị viên để truy cập [${contextLabel}].`,
        metadata: { contextLabel, roleCodes: principal.roleCodes },
      });
    } catch {
      // Do not allow audit recording failure to bypass the permission barrier
    }
    throw new AppError('Administrator privileges required.', 'FORBIDDEN');
  }
  return principal;
}
