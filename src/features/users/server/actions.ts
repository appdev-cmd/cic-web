'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient, type User } from '@supabase/supabase-js';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { getCurrentCmsPrincipal, invalidateAllAuthCaches, requirePermission, invalidateCmsPrincipalCache } from '@/server/auth/guards';
import { checkRateLimit } from '@/server/auth/rate-limit';
import { getPostgresClient } from '@/server/db/postgres';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { createSupabaseRoutedFetch } from '@/server/supabase/fetch';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { getServerEnv } from '@/server/config/env';
import { sendWelcomeUserEmail, sendPasswordResetEmail } from '@/lib/email/templates/auth-emails';
import { accountStatusSchema, changeOwnPasswordSchema, createUserInputSchema, updateUserInputSchema } from '../schemas/userInput';
import { assertActorCanManageTargetUser, assertCreateUserIdentityAvailable, createUserRecord, trashUserRecord, updateUserRecord, updateUserStatuses, type AuthSyncTarget } from './repository';
import { getCmsUserActivity } from './queries';
import { generateCmsPasswordLink, generateTemporaryRandomPassword } from './recoveryLink';

const idSchema=z.coerce.number().int().positive();
const refresh=(authUserId?: string)=>{
  invalidateCmsPrincipalCache(authUserId);
  revalidatePath('/cms','layout');
};
const banDuration=(status:string)=>status==='active'?'none':'876000h';

export async function getCmsUserActivityAction(id:string){return getCmsUserActivity(idSchema.parse(id));}

async function findAuthUser(target:Pick<AuthSyncTarget,'authUserId'|'email'>){
  const admin=createSupabaseAdminClient();
  if(target.authUserId){const {data,error}=await admin.auth.admin.getUserById(target.authUserId);if(!error&&data.user)return {admin,user:data.user};}
  for(let page=1;page<=50;page+=1){
    const {data,error}=await admin.auth.admin.listUsers({page,perPage:100});
    if(error) throw new Error('Không thể đồng bộ tài khoản xác thực.');
    const user=(data.users as User[]).find((item)=>item.email?.toLowerCase()===target.email.toLowerCase());
    if(user)return {admin,user}; if(data.users.length<100)break;
  }
  throw new Error('Không tìm thấy tài khoản xác thực tương ứng.');
}

export async function createCmsUserAction(payload: unknown) {
  const actor = await requirePermission('users', 'create');
  const input = createUserInputSchema.parse(payload);
  await assertCreateUserIdentityAvailable(input);
  const admin = createSupabaseAdminClient();
  const hasManualPassword = Boolean(input.password);
  const initialPassword = input.password ?? generateTemporaryRandomPassword();
  const fullName = `${input.lname} ${input.fname}`.trim();

  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: initialPassword,
    email_confirm: true,
    user_metadata: { username: input.username, full_name: fullName },
    app_metadata: { cms_profile: true },
    ban_duration: banDuration(input.status),
  });
  if (error || !data.user) {
    const errMsg = error?.message ?? '';
    if (error?.code === 'email_exists' || /already.*registered|already.*exists/i.test(errMsg)) {
      throw new Error('Email này đã tồn tại trên hệ thống xác thực.');
    }
    throw new Error('Không thể tạo tài khoản xác thực.');
  }

  let id: number;
  try {
    id = await createUserRecord(input, data.user.id, actor);
  } catch (cause) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw cause;
  }

  await admin.auth.admin.updateUserById(data.user.id, {
    app_metadata: { ...data.user.app_metadata, cms_profile: true, legacy_user_id: id },
  });

  // Gửi email thiết lập mật khẩu (khi tạo không cần MK) hoặc thông tin tài khoản chuẩn thương hiệu CIC
  let emailSent = false;
  try {
    const appUrl = getServerEnv().APP_URL;
    const loginUrl = `${appUrl}/cms/login`;
    const sql = getPostgresClient();
    const [roleRow] = await sql`SELECT name FROM cic_roles WHERE id = ${input.roleId} LIMIT 1`;
    const roleName = roleRow?.name ? String(roleRow.name) : undefined;

    if (hasManualPassword) {
      const mailRes = await sendWelcomeUserEmail({
        to: input.email,
        fullName,
        username: input.username,
        password: input.password,
        roleName,
        loginUrl,
      });
      emailSent = mailRes.success;
    } else {
      const setupUrl = await generateCmsPasswordLink(admin, input.email, 'setup');
      const mailRes = await sendWelcomeUserEmail({
        to: input.email,
        fullName,
        username: input.username,
        roleName,
        loginUrl,
        activationUrl: setupUrl,
        requiresPasswordSetup: true,
      });
      emailSent = mailRes.success;
    }
  } catch (mailErr) {
    console.warn('[createCmsUserAction] Không thể gửi email thiết lập tài khoản:', mailErr);
  }

  refresh();
  return {
    id: String(id),
    requiresPasswordSetup: !hasManualPassword,
    emailSent,
  };
}

export async function updateCmsUserAction(id:string,payload:unknown){
  const actor=await requirePermission('users','edit'); const input=updateUserInputSchema.parse(payload); const numericId=idSchema.parse(id);
  let updatedAuthUserId: string | undefined;
  await updateUserRecord(numericId,input,actor,async(target)=>{
    const {admin,user}=await findAuthUser(target);
    updatedAuthUserId = user.id;
    const {error}=await admin.auth.admin.updateUserById(user.id,{email:input.email,password:input.password,user_metadata:{...user.user_metadata,username:input.username,full_name:`${input.lname} ${input.fname}`.trim()},app_metadata:{...user.app_metadata,cms_profile:true,legacy_user_id:numericId},ban_duration:banDuration(input.status)});
    if(error)throw new Error('Không thể đồng bộ tài khoản xác thực; thay đổi hồ sơ đã được hoàn tác.');
    return user.id;
  });
  refresh(updatedAuthUserId);return{id};
}

async function syncStatuses(targets:readonly AuthSyncTarget[],status:string){
  const changed:Array<{admin:ReturnType<typeof createSupabaseAdminClient>;user:User;previousStatus:string}>=[];
  try{for(const target of targets){const {admin,user}=await findAuthUser(target);const {error}=await admin.auth.admin.updateUserById(user.id,{ban_duration:banDuration(status),app_metadata:{...user.app_metadata,cms_profile:true,legacy_user_id:target.id}});if(error)throw error;changed.push({admin,user,previousStatus:target.status});}}
  catch{for(const item of changed.reverse())await item.admin.auth.admin.updateUserById(item.user.id,{ban_duration:banDuration(item.previousStatus)});throw new Error('Không thể đồng bộ trạng thái xác thực; thay đổi dữ liệu đã được hoàn tác.');}
}

export async function updateCmsUserStatusAction(id: string, status: unknown, reason: unknown) {
  const actor = await requirePermission('users', 'edit');
  const parsedId = idSchema.parse(id);
  const parsedStatus = accountStatusSchema.parse(status);
  const safeReason = z.string().trim().min(1).max(1000).parse(reason);
  try {
    await updateUserStatuses([parsedId], parsedStatus, safeReason, actor, (targets) => syncStatuses(targets, parsedStatus));
    refresh();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Thay đổi trạng thái tài khoản thất bại.';
    try {
      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.USER_STATUS_CHANGED,
        entityType: AUDIT_ENTITY_TYPES.USER,
        entityId: String(parsedId),
        entityTitle: `Tài khoản ${parsedId}`,
        module: 'users',
        workspace: 'global',
        result: 'failed',
        resultMessage: errorMessage,
        after: { status: parsedStatus, reason: safeReason, error: errorMessage },
      });
    } catch {
      // Do not shadow primary error
    }
    throw error;
  }
}

export async function bulkUpdateCmsUserStatusAction(ids: string[], status: unknown) {
  const actor = await requirePermission('users', 'edit');
  const parsedIds = z.array(idSchema).min(1).max(100).parse(ids);
  const parsedStatus = accountStatusSchema.parse(status);
  await updateUserStatuses(parsedIds, parsedStatus, `Cập nhật hàng loạt sang ${parsedStatus}`, actor, (targets) => syncStatuses(targets, parsedStatus));
  refresh();
}

export async function sendCmsPasswordResetAction(id: string) {
  const actor = await requirePermission('users', 'edit');
  const numericId = idSchema.parse(id);
  const sql = getPostgresClient();
  let userLabel = `Tài khoản ${numericId}`;
  let userEmail = '';

  try {
    await assertActorCanManageTargetUser(sql, actor, numericId, 'khôi phục mật khẩu của');
    userEmail = await getUserEmail(numericId);
    const { admin, user } = await findAuthUser({ authUserId: null, email: userEmail });
    userLabel = String(user.user_metadata?.username ?? user.email ?? `Tài khoản ${numericId}`);

    const resetUrl = await generateCmsPasswordLink(admin, user.email!, 'reset');
    const mailRes = await sendPasswordResetEmail({
      to: user.email!,
      fullName: String(user.user_metadata?.full_name ?? userLabel),
      username: String(user.user_metadata?.username ?? userLabel),
      resetUrl,
    });
    if (!mailRes.success) {
      throw new Error(mailRes.error || 'Không thể gửi email khôi phục mật khẩu.');
    }

    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.USER_PASSWORD_RESET_REQUESTED,
      entityType: AUDIT_ENTITY_TYPES.USER,
      entityId: String(numericId),
      entityTitle: userLabel,
      module: 'users',
      workspace: 'global',
      result: 'success',
      metadata: { delivery: 'cic_smtp_first_party', recipient: userEmail },
    });
    refresh();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Không thể gửi email khôi phục mật khẩu.';
    try {
      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.USER_PASSWORD_RESET_REQUESTED,
        entityType: AUDIT_ENTITY_TYPES.USER,
        entityId: String(numericId),
        entityTitle: userLabel,
        module: 'users',
        workspace: 'global',
        result: 'failed',
        resultMessage: errorMessage,
        metadata: { delivery: 'email', recipient: userEmail, error: errorMessage },
      });
    } catch {
      // Do not shadow primary error
    }
    throw error;
  }
}

async function getUserEmail(id:number){
  const sql=getPostgresClient();const [row]=await sql`SELECT email FROM cic_users u WHERE id=${id} AND NOT EXISTS (SELECT 1 FROM cic_trash_items ti WHERE ti.entity_type='user' AND ti.entity_id=u.id::text AND ti.status='trashed')`;
  if(!row?.email)throw new Error('Không tìm thấy tài khoản.');return String(row.email);
}

async function trashOneUser(id:number,actor:Awaited<ReturnType<typeof requirePermission>>){
  if(id===actor.legacyUserId)throw new Error('Không thể xóa tài khoản đang đăng nhập.');
  const sql=getPostgresClient();
  await assertActorCanManageTargetUser(sql, actor, id, 'xóa');
  const [target]=await sql`SELECT id,auth_user_id,email,username,full_name,account_status FROM cic_users WHERE id=${id}`;
  if(!target)throw new Error('Không tìm thấy tài khoản.');
  const {admin,user}=await findAuthUser({authUserId:target.auth_user_id?String(target.auth_user_id):null,email:String(target.email??'')});
  const {error}=await admin.auth.admin.updateUserById(user.id,{ban_duration:'876000h',app_metadata:{...user.app_metadata,cms_profile:true,legacy_user_id:id}});
  if(error)throw new Error('Không thể khóa tài khoản xác thực trước khi chuyển vào Thùng rác.');
  try{return await trashUserRecord(id,actor);}
  catch(cause){await admin.auth.admin.updateUserById(user.id,{ban_duration:banDuration(String(target.account_status??'deactivated'))});throw cause;}
}

export async function deleteCmsUserAction(id:string){
  const actor=await requirePermission('users','delete');
  const result=await trashOneUser(idSchema.parse(id),actor);refresh();return{trashId:result.trashId};
}

export async function bulkDeleteCmsUsersAction(ids:string[]){
  const actor=await requirePermission('users','delete');const parsed=z.array(idSchema).min(1).max(100).parse(ids);const results=[];
  for(const id of [...new Set(parsed)]){try{const item=await trashOneUser(id,actor);results.push({id:String(id),ok:true,message:`Đã chuyển “${item.title}” vào Thùng rác.`});}catch(error){results.push({id:String(id),ok:false,message:error instanceof Error?error.message:'Không thể xóa tài khoản.'});}}
  refresh();return results;
}

export type ChangeOwnPasswordResult =
  | { ok: true }
  | { ok: false; field?: 'currentPassword' | 'newPassword' | 'form'; message: string };

export async function changeOwnPasswordAction(payload: unknown): Promise<ChangeOwnPasswordResult> {
  let actor;
  try {
    actor = await getCurrentCmsPrincipal();
  } catch {
    return { ok: false, field: 'form', message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
  }

  const rateLimit = checkRateLimit(`change-password:${actor.authUser.id}`, {
    maxRequests: 5,
    windowSeconds: 60,
  });
  if (!rateLimit.success) {
    return {
      ok: false,
      field: 'form',
      message: 'Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau 1 phút.',
    };
  }

  const parsed = changeOwnPasswordSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const pathField = firstIssue?.path?.[0];
    const field =
      pathField === 'currentPassword' || pathField === 'newPassword' ? pathField : 'form';
    return {
      ok: false,
      field,
      message: firstIssue?.message || 'Thông tin mật khẩu không hợp lệ.',
    };
  }

  const { currentPassword, newPassword, logoutOtherDevices } = parsed.data;
  const email = actor.email || actor.authUser.email || '';
  if (!email) {
    return { ok: false, field: 'form', message: 'Không xác định được email tài khoản hiện tại.' };
  }

  // 1. Verify current password using a stateless client so active session cookies stay untouched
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
  const { error: verifyError } = await verifier.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (verifyError) {
    return {
      ok: false,
      field: 'currentPassword',
      message: 'Mật khẩu hiện tại không chính xác.',
    };
  }

  // 2. Update password in Supabase Auth (prefer active session client to keep cookies refreshed)
  const sessionClient = await createSupabaseServerClient();
  const { error: sessionUpdateError } = await sessionClient.auth.updateUser({
    password: newPassword,
  });

  if (sessionUpdateError) {
    const admin = createSupabaseAdminClient();
    const { error: adminUpdateError } = await admin.auth.admin.updateUserById(actor.authUser.id, {
      password: newPassword,
    });
    if (adminUpdateError) {
      return {
        ok: false,
        field: 'form',
        message: 'Không thể cập nhật mật khẩu trên hệ thống xác thực. Vui lòng thử lại.',
      };
    }
    // Re-authenticate current session cookie with the new password so the user stays signed in smoothly
    await sessionClient.auth.signInWithPassword({
      email,
      password: newPassword,
    });
  }

  // 3. Optionally sign out other sessions while preserving the current session
  if (logoutOtherDevices) {
    try {
      await sessionClient.auth.signOut({ scope: 'others' });
    } catch {
      // Best-effort revocation; primary password change already committed
    }
  }

  // 4. Touch cic_users.updated_time and write audit event (never logging secrets)
  try {
    const sql = getPostgresClient();
    await sql`UPDATE cic_users SET updated_time = NOW(), password_changed_at = NOW() WHERE id = ${actor.legacyUserId}`;
    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.USER_PASSWORD_CHANGED,
      entityType: AUDIT_ENTITY_TYPES.USER,
      entityId: String(actor.legacyUserId),
      entityTitle: actor.username || email,
      module: 'users',
      workspace: 'global',
      result: 'success',
      metadata: { selfService: true, logoutOtherDevices },
    });
  } catch (auditErr) {
    console.warn('[changeOwnPasswordAction] Không thể ghi nhật ký đổi mật khẩu:', auditErr);
  }

  invalidateAllAuthCaches();
  refresh(actor.authUser.id);
  return { ok: true };
}
