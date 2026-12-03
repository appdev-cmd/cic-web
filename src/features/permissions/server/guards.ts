import 'server-only';
import type { Sql } from 'postgres';
import type { CmsPrincipal } from '@/server/auth/guards';
import { AppError } from '@/server/errors';

const PRIVILEGED_ROLE_CODES = new Set(['admin', 'superadmin']);

export function isPrivilegedRole(role: { code?: unknown; is_protected?: unknown }): boolean {
  if (role.is_protected === true) return true;
  const code = typeof role.code === 'string' ? role.code.trim().toLowerCase() : '';
  return PRIVILEGED_ROLE_CODES.has(code);
}

export function assertActorCanManageRole(
  actor: CmsPrincipal,
  role: { code?: unknown; is_protected?: unknown },
  actionLabel: string
): void {
  if (actor.isAdministrator) return;
  if (isPrivilegedRole(role)) {
    throw new AppError(
      `Chỉ Quản trị viên cấp cao mới có quyền ${actionLabel} vai trò Quản trị hoặc vai trò hệ thống.`,
      'FORBIDDEN'
    );
  }
}

export async function assertActorCanGrantPermissions(
  sql: Sql,
  actor: CmsPrincipal,
  requestedPermissions: ReadonlyArray<{ taskId: number; action: string }>
): Promise<void> {
  if (actor.isAdministrator || requestedPermissions.length === 0) return;

  const taskIds = [...new Set(requestedPermissions.map((item) => item.taskId))];
  const taskRows = await sql<Array<{ id: number; module: string | null }>>`
    SELECT id, module
    FROM cic_permission_tasks
    WHERE published = true AND id IN ${sql(taskIds)}
  `;
  const moduleByTaskId = new Map<number, string>(
    taskRows.map((row) => [Number(row.id), String(row.module ?? '').trim().toLowerCase()])
  );

  const actorGrants = new Set(
    actor.permissions.map((perm) => `${perm.module.trim().toLowerCase()}:${perm.action.trim().toLowerCase()}`)
  );

  for (const perm of requestedPermissions) {
    const taskModule = moduleByTaskId.get(perm.taskId);
    const action = perm.action.trim().toLowerCase();
    if (!taskModule || !actorGrants.has(`${taskModule}:${action}`)) {
      throw new AppError(
        'Bạn không thể cấp quyền vượt quá phạm vi quyền hiện tại của tài khoản mình.',
        'FORBIDDEN'
      );
    }
  }
}

export async function assertActorCanManageAssignmentTarget(
  sql: Sql,
  actor: CmsPrincipal,
  targetUserId: number,
  actionLabel: string
): Promise<void> {
  if (actor.isAdministrator) return;
  const [targetAdmin] = await sql`
    SELECT 1
    FROM cic_user_roles ur
    JOIN cic_roles r ON r.id = ur.role_id
    WHERE ur.user_id = ${targetUserId}
      AND ur.status = 'active'
      AND r.status = 'active'
      AND (r.is_protected = true OR lower(r.code) IN ('admin', 'superadmin'))
    LIMIT 1
  `;
  if (targetAdmin) {
    throw new AppError(
      `Chỉ Quản trị viên cấp cao mới có quyền ${actionLabel} tài khoản Quản trị.`,
      'FORBIDDEN'
    );
  }
}

export async function assertNotRevokingLastAdministrator(
  sql: Sql,
  targetUserId: number,
  role: { code?: unknown; is_protected?: unknown }
): Promise<void> {
  const code = typeof role.code === 'string' ? role.code.trim().toLowerCase() : '';
  if (!PRIVILEGED_ROLE_CODES.has(code)) return;

  const [otherAdmin] = await sql`
    SELECT 1
    FROM cic_users u
    JOIN cic_user_roles ur ON ur.user_id = u.id AND ur.status = 'active'
    JOIN cic_roles r ON r.id = ur.role_id AND r.status = 'active'
    WHERE u.id <> ${targetUserId}
      AND u.account_status = 'active'
      AND u.published IS DISTINCT FROM false
      AND lower(r.code) IN ('admin', 'superadmin')
    LIMIT 1
  `;
  if (!otherAdmin) {
    throw new AppError(
      'Không thể thu hồi vai trò Quản trị của quản trị viên đang hoạt động cuối cùng.',
      'CONFLICT'
    );
  }
}
