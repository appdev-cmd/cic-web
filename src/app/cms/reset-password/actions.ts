'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { invalidateAllAuthCaches, type CmsPrincipal } from '@/server/auth/guards';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import { getServerEnv } from '@/server/config/env';
import { getPostgresClient } from '@/server/db/postgres';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { createSupabaseRoutedFetch } from '@/server/supabase/fetch';
import { createSupabaseServerClient } from '@/server/supabase/server';

export type ResetPasswordState = { error?: string } | null;

const resetPasswordSchema = z
  .object({
    tokenHash: z.string().trim().min(1, 'Liên kết thiết lập mật khẩu thiếu mã xác thực.'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự.')
      .max(128, 'Mật khẩu tối đa 128 ký tự.'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu xác nhận.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận chưa trùng khớp.',
    path: ['confirmPassword'],
  });

export async function completeCmsPasswordResetAction(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const rateLimit = checkRateLimit(`reset_pw:${ip}`, { maxRequests: 8, windowSeconds: 300 });
  if (!rateLimit.success) {
    return { error: 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau vài phút.' };
  }

  const parsed = resetPasswordSchema.safeParse({
    tokenHash: formData.get('tokenHash'),
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || 'Thông tin mật khẩu chưa hợp lệ.',
    };
  }

  const { tokenHash, newPassword } = parsed.data;
  const env = getServerEnv();
  const routedFetch = createSupabaseRoutedFetch(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_AUTH_URL);
  const verifier = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      ...(routedFetch ? { global: { fetch: routedFetch } } : {}),
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );

  const { data, error: otpError } = await verifier.auth.verifyOtp({
    token_hash: tokenHash,
    type: 'recovery',
  });
  if (otpError || !data.user) {
    return {
      error:
        'Liên kết thiết lập mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại liên kết mới.',
    };
  }

  const sql = getPostgresClient();
  const authUser = data.user;
  const authEmail = (authUser.email ?? '').trim();

  const [dbUser] = await sql`
    SELECT id, username, email, full_name, account_status, auth_user_id
    FROM cic_users u
    WHERE (u.auth_user_id = ${authUser.id} OR lower(u.email) = lower(${authEmail}))
      AND NOT EXISTS (
        SELECT 1 FROM cic_trash_items ti
        WHERE ti.entity_type = 'user' AND ti.entity_id = u.id::text AND ti.status = 'trashed'
      )
    LIMIT 1
  `;

  if (!dbUser || ['suspended', 'deactivated'].includes(String(dbUser.account_status ?? ''))) {
    return {
      error: 'Tài khoản quản trị hiện không ở trạng thái hoạt động. Vui lòng liên hệ quản trị viên.',
    };
  }

  const admin = createSupabaseAdminClient();
  const { error: updateErr } = await admin.auth.admin.updateUserById(authUser.id, {
    password: newPassword,
    email_confirm: true,
  });
  if (updateErr) {
    return { error: 'Không thể lưu mật khẩu mới. Vui lòng thử lại sau.' };
  }

  const legacyUserId = Number(dbUser.id);
  const nextStatus = String(dbUser.account_status) === 'pending_invite' ? 'active' : String(dbUser.account_status);
  await sql`
    UPDATE cic_users
    SET password_changed_at = now(),
        updated_time = now(),
        account_status = ${nextStatus},
        published = ${nextStatus === 'active'},
        auth_user_id = COALESCE(auth_user_id, ${authUser.id})
    WHERE id = ${legacyUserId}
  `;

  try {
    const selfPrincipal: CmsPrincipal = {
      authUser,
      legacyUserId,
      email: String(dbUser.email ?? authEmail),
      username: String(dbUser.username ?? authEmail),
      fullName: String(dbUser.full_name ?? dbUser.username ?? authEmail),
      avatar: '',
      lastVisitTime: null,
      roleCodes: [],
      permissions: [],
      isAdministrator: false,
    };
    await writeAuditEvent(selfPrincipal, {
      action: AUDIT_ACTIONS.USER_PASSWORD_CHANGED,
      entityType: AUDIT_ENTITY_TYPES.USER,
      entityId: String(legacyUserId),
      entityTitle: selfPrincipal.username,
      module: 'users',
      workspace: 'global',
      result: 'success',
      metadata: { method: 'recovery_token' },
    });
  } catch {
    // Non-blocking audit write
  }

  invalidateAllAuthCaches();
  try {
    const sessionClient = await createSupabaseServerClient();
    await sessionClient.auth.signOut();
  } catch {
    // Best-effort cleanup of any existing session cookies
  }

  redirect('/cms/login?notice=password_updated');
}
