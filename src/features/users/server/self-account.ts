'use server';

import { revalidatePath } from 'next/cache';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { getCurrentCmsPrincipal, invalidateCmsPrincipalCache } from '@/server/auth/guards';
import { checkRateLimit } from '@/server/auth/rate-limit';
import { getPostgresClient } from '@/server/db/postgres';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import {
  splitVietnameseFullName,
  updateMyAccountProfileSchema,
  type SelfAccountProfile,
} from '../schemas/selfAccount';
import { getMyAccountProfileRecord } from './self-account-queries';

export type GetMyAccountProfileResult =
  | { ok: true; profile: SelfAccountProfile }
  | { ok: false; message: string };

export type UpdateMyAccountProfileResult =
  | { ok: true; profile: SelfAccountProfile }
  | { ok: false; field?: 'fullName' | 'phone' | 'address' | 'summary' | 'avatar' | 'form'; message: string };

export async function getMyAccountProfileAction(): Promise<GetMyAccountProfileResult> {
  let actor;
  try {
    actor = await getCurrentCmsPrincipal();
  } catch {
    return { ok: false, message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
  }

  try {
    const profile = await getMyAccountProfileRecord(actor.legacyUserId);
    if (!profile) {
      return { ok: false, message: 'Không tìm thấy hồ sơ tài khoản trong hệ thống.' };
    }
    return { ok: true, profile };
  } catch (error) {
    console.error('[getMyAccountProfileAction] Lỗi tải hồ sơ cá nhân:', error);
    return { ok: false, message: 'Không thể tải thông tin tài khoản. Vui lòng thử lại.' };
  }
}

export async function updateMyAccountProfileAction(
  payload: unknown
): Promise<UpdateMyAccountProfileResult> {
  let actor;
  try {
    actor = await getCurrentCmsPrincipal();
  } catch {
    return { ok: false, field: 'form', message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
  }

  const rateLimit = checkRateLimit(`update-profile:${actor.authUser.id}`, {
    maxRequests: 15,
    windowSeconds: 60,
  });
  if (!rateLimit.success) {
    return {
      ok: false,
      field: 'form',
      message: 'Bạn đã cập nhật quá nhiều lần. Vui lòng thử lại sau 1 phút.',
    };
  }

  const parsed = updateMyAccountProfileSchema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const pathKey = issue?.path?.[0];
    const field =
      pathKey === 'fullName' ||
      pathKey === 'phone' ||
      pathKey === 'address' ||
      pathKey === 'summary' ||
      pathKey === 'avatar'
        ? pathKey
        : 'form';
    return {
      ok: false,
      field,
      message: issue?.message || 'Dữ liệu hồ sơ không hợp lệ.',
    };
  }

  const input = parsed.data;
  const { lname, fname } = splitVietnameseFullName(input.fullName);

  try {
    const before = await getMyAccountProfileRecord(actor.legacyUserId);
    if (!before) {
      return { ok: false, field: 'form', message: 'Không tìm thấy tài khoản để cập nhật.' };
    }

    const sql = getPostgresClient();
    await sql`
      UPDATE cic_users
      SET
        full_name = ${input.fullName},
        lname = ${lname},
        fname = ${fname},
        phone = ${input.phone},
        address = ${input.address},
        summary = ${input.summary},
        image = ${input.avatar},
        updated_time = NOW()
      WHERE id = ${actor.legacyUserId}
    `;

    // Best-effort sync to Supabase Auth user_metadata so session metadata matches DB
    try {
      const admin = createSupabaseAdminClient();
      const currentMeta =
        actor.authUser.user_metadata && typeof actor.authUser.user_metadata === 'object'
          ? actor.authUser.user_metadata
          : {};
      await admin.auth.admin.updateUserById(actor.authUser.id, {
        user_metadata: {
          ...currentMeta,
          full_name: input.fullName,
          avatar_url: input.avatar || null,
        },
      });
    } catch (syncError) {
      console.warn('[updateMyAccountProfileAction] Không thể đồng bộ metadata Auth:', syncError);
    }

    const after = await getMyAccountProfileRecord(actor.legacyUserId);
    if (!after) {
      return { ok: false, field: 'form', message: 'Đã lưu nhưng không thể đọc lại hồ sơ.' };
    }

    try {
      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.USER_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.USER,
        entityId: String(actor.legacyUserId),
        entityTitle: actor.username || actor.email,
        module: 'users',
        workspace: 'global',
        result: 'success',
        before: {
          fullName: before.fullName,
          phone: before.phone,
          address: before.address,
          summary: before.summary,
          avatar: before.avatar,
        },
        after: {
          fullName: after.fullName,
          phone: after.phone,
          address: after.address,
          summary: after.summary,
          avatar: after.avatar,
        },
        metadata: { selfService: true },
      });
    } catch (auditError) {
      console.warn('[updateMyAccountProfileAction] Không thể ghi nhật ký cập nhật hồ sơ:', auditError);
    }

    invalidateCmsPrincipalCache(actor.authUser.id);
    revalidatePath('/cms', 'layout');

    return { ok: true, profile: after };
  } catch (error) {
    console.error('[updateMyAccountProfileAction] Lỗi lưu hồ sơ cá nhân:', error);
    return {
      ok: false,
      field: 'form',
      message: 'Không thể lưu thay đổi hồ sơ. Vui lòng thử lại sau.',
    };
  }
}
