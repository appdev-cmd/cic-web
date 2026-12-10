'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { sendPasswordResetEmail } from '@/lib/email/templates/auth-emails';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import type { CmsPrincipal } from '@/server/auth/guards';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import { getPostgresClient } from '@/server/db/postgres';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { generateCmsPasswordLink } from '@/features/users/server/recoveryLink';

export type ForgotPasswordState = {
  sent?: boolean;
  error?: string;
  message?: string;
} | null;

const emailSchema = z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ.');
const NEUTRAL_SENT_MESSAGE =
  'Nếu email tồn tại trong hệ thống quản trị, liên kết đặt lại mật khẩu đã được gửi tới hộp thư của bạn.';

export async function requestCmsForgotPasswordAction(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const ipLimit = checkRateLimit(`forgot_pw:${ip}`, { maxRequests: 5, windowSeconds: 300 });
  if (!ipLimit.success) {
    return { error: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau vài phút.' };
  }

  const parsed = emailSchema.safeParse(formData.get('email'));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Vui lòng nhập email hợp lệ.' };
  }

  const normalizedEmail = parsed.data.toLowerCase();
  const emailLimit = checkRateLimit(`forgot_pw:email:${normalizedEmail}`, {
    maxRequests: 3,
    windowSeconds: 300,
  });
  if (!emailLimit.success) {
    // Return identical neutral response to prevent account enumeration
    return { sent: true, message: NEUTRAL_SENT_MESSAGE };
  }

  try {
    const sql = getPostgresClient();
    const [dbUser] = await sql`
      SELECT id, auth_user_id, email, username, full_name, account_status
      FROM cic_users u
      WHERE lower(u.email) = ${normalizedEmail}
        AND NOT EXISTS (
          SELECT 1 FROM cic_trash_items ti
          WHERE ti.entity_type = 'user' AND ti.entity_id = u.id::text AND ti.status = 'trashed'
        )
      LIMIT 1
    `;

    if (dbUser && !['suspended', 'deactivated'].includes(String(dbUser.account_status ?? ''))) {
      const admin = createSupabaseAdminClient();
      let targetAuthUser = null;

      if (dbUser.auth_user_id) {
        const res = await admin.auth.admin.getUserById(String(dbUser.auth_user_id));
        if (!res.error && res.data.user) targetAuthUser = res.data.user;
      }

      if (!targetAuthUser) {
        for (let page = 1; page <= 50; page += 1) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
          if (error) break;
          const match = data.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
          if (match) {
            targetAuthUser = match;
            break;
          }
          if (data.users.length < 100) break;
        }
      }

      if (targetAuthUser?.email) {
        const resetUrl = await generateCmsPasswordLink(admin, targetAuthUser.email, 'reset');
        const fullName = String(
          dbUser.full_name || targetAuthUser.user_metadata?.full_name || dbUser.username || targetAuthUser.email
        );
        const username = String(
          dbUser.username || targetAuthUser.user_metadata?.username || targetAuthUser.email
        );

        await sendPasswordResetEmail({
          to: targetAuthUser.email,
          fullName,
          username,
          resetUrl,
        });

        const selfPrincipal: CmsPrincipal = {
          authUser: targetAuthUser,
          legacyUserId: Number(dbUser.id),
          email: String(dbUser.email ?? targetAuthUser.email),
          username,
          fullName,
          avatar: '',
          lastVisitTime: null,
          roleCodes: [],
          permissions: [],
          isAdministrator: false,
        };
        await writeAuditEvent(selfPrincipal, {
          action: AUDIT_ACTIONS.USER_PASSWORD_RESET_REQUESTED,
          entityType: AUDIT_ENTITY_TYPES.USER,
          entityId: String(dbUser.id),
          entityTitle: username,
          module: 'users',
          workspace: 'global',
          result: 'success',
          metadata: { delivery: 'cic_smtp_first_party', source: 'self_service_forgot_password' },
        });
      }
    }
  } catch (err) {
    console.warn('[requestCmsForgotPasswordAction] Failed silently to prevent enumeration:', err);
  }

  return { sent: true, message: NEUTRAL_SENT_MESSAGE };
}
