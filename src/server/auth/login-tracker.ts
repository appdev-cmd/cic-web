import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';

/**
 * Records a successful CMS login timestamp and increments visit count on cic_users.
 * Never throws so authentication flow is never blocked by telemetry updates.
 */
export async function recordCmsUserLogin(authUserId: string, email: string): Promise<void> {
  try {
    const sql = getPostgresClient();
    await sql`
      UPDATE cic_users
      SET
        last_visit_time = NOW(),
        nums_visit = COALESCE(nums_visit, 0) + 1,
        status_online = true
      WHERE auth_user_id = ${authUserId}::uuid
         OR LOWER(email) = LOWER(${email})
    `;
  } catch (error) {
    console.error('[recordCmsUserLogin Error]:', error);
  }
}

/**
 * Marks the signed-out CMS user offline without blocking logout.
 */
export async function recordCmsUserLogout(authUserId: string): Promise<void> {
  try {
    const sql = getPostgresClient();
    await sql`
      UPDATE cic_users
      SET status_online = false
      WHERE auth_user_id = ${authUserId}::uuid
    `;
  } catch (error) {
    console.error('[recordCmsUserLogout Error]:', error);
  }
}
