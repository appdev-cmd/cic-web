import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { SelfAccountAgency, SelfAccountProfile } from '../schemas/selfAccount';

const toStr = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const toIsoDate = (value: unknown): string | null => {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() <= 1971) return null;
  return parsed.toISOString();
};

const parseNumericCsv = (value: unknown): number[] =>
  toStr(value)
    .split(',')
    .map((item) => Number.parseInt(item.trim(), 10))
    .filter((id) => Number.isSafeInteger(id) && id > 0);

export async function getShellUserSummary(
  legacyUserId: number
): Promise<{ avatar: string; lastVisitTime: string | null }> {
  if (!Number.isSafeInteger(legacyUserId) || legacyUserId <= 0) {
    return { avatar: '', lastVisitTime: null };
  }
  const sql = getPostgresClient();
  const [row] = await sql<Array<{ image: string | null; last_visit_time: Date | string | null }>>`
    SELECT image, last_visit_time
    FROM cic_users
    WHERE id = ${legacyUserId}
    LIMIT 1
  `;
  return {
    avatar: toStr(row?.image),
    lastVisitTime: toIsoDate(row?.last_visit_time),
  };
}

export async function getMyAccountProfileRecord(
  legacyUserId: number
): Promise<SelfAccountProfile | null> {
  if (!Number.isSafeInteger(legacyUserId) || legacyUserId <= 0) {
    return null;
  }

  const sql = getPostgresClient();
  const [userRows, roleRows] = await Promise.all([
    sql<
      Array<{
        id: number;
        username: string | null;
        email: string | null;
        full_name: string | null;
        fname: string | null;
        lname: string | null;
        phone: string | null;
        address: string | null;
        summary: string | null;
        image: string | null;
        agencies: string | null;
        account_status: string | null;
        last_visit_time: Date | string | null;
        password_changed_at: Date | string | null;
      }>
    >`
      SELECT
        id, username, email, full_name, fname, lname,
        phone, address, summary, image, agencies,
        account_status, last_visit_time, password_changed_at
      FROM cic_users
      WHERE id = ${legacyUserId}
      LIMIT 1
    `,
    sql<Array<{ name: string | null }>>`
      SELECT r.name
      FROM cic_user_roles ur
      JOIN cic_roles r ON r.id = ur.role_id
      WHERE ur.user_id = ${legacyUserId}
        AND ur.status = 'active'
        AND r.status = 'active'
      ORDER BY ur.assigned_at DESC NULLS LAST, ur.id DESC
      LIMIT 1
    `,
  ]);

  const row = userRows[0];
  if (!row) return null;

  const agencyIds = [...new Set(parseNumericCsv(row.agencies))];
  let agencies: SelfAccountAgency[] = [];
  if (agencyIds.length > 0) {
    const branchRows = await sql<Array<{ id: number; code: string | null; name: string | null }>>`
      SELECT id, code, name
      FROM cic_branches
      WHERE workspace = 'vi'
        AND published = true
        AND id IN ${sql(agencyIds)}
      ORDER BY ordering NULLS LAST, id ASC
    `;
    agencies = branchRows.map((branch) => ({
      id: String(branch.id),
      code: toStr(branch.code),
      name: toStr(branch.name) || toStr(branch.code),
    }));
  }

  const combinedName = `${toStr(row.lname)} ${toStr(row.fname)}`.trim();
  const statusRaw = toStr(row.account_status);
  const accountStatus: SelfAccountProfile['accountStatus'] =
    statusRaw === 'suspended'
      ? 'suspended'
      : statusRaw === 'deactivated'
      ? 'deactivated'
      : 'active';

  return {
    id: String(row.id),
    username: toStr(row.username),
    email: toStr(row.email),
    fullName: toStr(row.full_name) || combinedName || toStr(row.username),
    phone: toStr(row.phone),
    address: toStr(row.address),
    summary: toStr(row.summary),
    avatar: toStr(row.image),
    accountStatus,
    roleLabel: toStr(roleRows[0]?.name) || 'Quản trị viên',
    agencies,
    lastVisitTime: toIsoDate(row.last_visit_time),
    passwordChangedAt: toIsoDate(row.password_changed_at),
  };
}
