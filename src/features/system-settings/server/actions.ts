'use server';
import { revalidatePath } from 'next/cache';
import { requireAdministrator, requirePermission, type CmsPrincipal } from '@/server/auth/guards';
import { checkRateLimit } from '@/server/auth/rate-limit';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { redactSensitiveText } from '@/server/crypto/redact';
import { withTransaction } from '@/server/db/postgres';
import { AppError } from '@/server/errors';
import { assertSafeSmtpHost } from '@/server/security/smtpHostGuard';
import { saveSettingsSchema } from '../schemas/settingsInput';
import {
  clearIntegrationGroupSchema,
  saveGeminiIntegrationSchema,
  saveSmtpIntegrationSchema,
  testSmtpEmailSchema,
} from '../schemas/integrationsInput';
import {
  GEMINI_INTEGRATION_KEYS,
  SMTP_INTEGRATION_KEYS,
  type CmsIntegrationsViewData,
  type IntegrationTestGeminiResult,
  type IntegrationTestSmtpResult,
} from '../domain/integrations';
import { saveSystemSettings } from './repository';
import { invalidatePublicSystemSettingsCache } from './queries';
import {
  getCmsIntegrationsViewData,
  invalidateIntegrationsCache,
  resolveGeminiRuntimeConfig,
  resolveMailRuntimeConfig,
} from './integrationsResolver';
import {
  deleteIntegrationKeys,
  upsertIntegrationEntries,
  type IntegrationWriteEntry,
} from './integrationsRepository';
import { verifyAndSendTestEmail } from '@/lib/email/transporter';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';

export type CmsIntegrationActionResult =
  | { ok: true; data: CmsIntegrationsViewData }
  | { ok: false; error: string };

async function enforceIntegrationRateLimit(
  actor: CmsPrincipal,
  bucket: string,
  maxRequests: number,
  windowSeconds: number,
  entityId: string
): Promise<string | null> {
  const rl = checkRateLimit(`cms:integrations:${bucket}:u${actor.legacyUserId}`, {
    maxRequests,
    windowSeconds,
  });
  if (rl.success) return null;

  const message = `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rl.resetSeconds} giây.`;
  try {
    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
      entityId,
      entityTitle: 'Giới hạn tần suất thao tác Tích hợp hệ thống',
      module: 'settings',
      workspace: 'global',
      result: 'denied',
      resultMessage: message,
      metadata: { operation: 'rate_limited', bucket, resetSeconds: rl.resetSeconds },
    });
  } catch {
    // Ignore secondary audit logging failure
  }
  return message;
}

export async function saveCmsSystemSettingsAction(payload: unknown) {
  const actor = await requirePermission('settings', 'edit');
  const input = saveSettingsSchema.parse(payload);

  await withTransaction(async (tx) => {
    await saveSystemSettings(input, actor.legacyUserId, tx);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: 'global',
        entityTitle: 'Cấu hình hệ thống',
        module: 'settings',
        workspace: 'global',
        result: 'success',
        after: {
          changes: input.changes.map(({ key, locale }) => ({ key, locale })),
          branchWorkspaces: input.branchBatches?.map((batch) => ({
            workspace: batch.workspace,
            count: batch.items.length,
          })),
        },
      },
      tx,
    );
  });

  invalidatePublicSystemSettingsCache();
  await assignUncategorizedMediaToFolder(
    input.changes.map((c) => c.value),
    'logos-partners',
    'vi'
  );
  revalidatePath('/cms', 'layout');
  revalidatePath('/', 'layout');
  return { ok: true } as const;
}

export async function saveCmsGeminiIntegrationAction(
  payload: unknown
): Promise<CmsIntegrationActionResult> {
  const actor = await requireAdministrator('system.integrations.gemini.save');

  const rateLimitError = await enforceIntegrationRateLimit(
    actor,
    'save',
    20,
    300,
    'integrations:gemini'
  );
  if (rateLimitError) {
    return { ok: false, error: rateLimitError };
  }

  const parsed = saveGeminiIntegrationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'Dữ liệu cấu hình Gemini AI không hợp lệ.',
    };
  }
  const input = parsed.data;

  const entries: IntegrationWriteEntry[] = [];
  if (input.clearApiKey) {
    entries.push({ key: 'gemini_api_key', category: 'gemini', isSecret: true, value: '' });
  } else if (typeof input.apiKey === 'string' && input.apiKey.trim()) {
    entries.push({
      key: 'gemini_api_key',
      category: 'gemini',
      isSecret: true,
      value: input.apiKey.trim(),
    });
  }

  if (input.model !== undefined) {
    entries.push({ key: 'gemini_model', category: 'gemini', isSecret: false, value: input.model });
  }
  if (input.fallbackModel !== undefined) {
    entries.push({
      key: 'gemini_fallback_model',
      category: 'gemini',
      isSecret: false,
      value: input.fallbackModel,
    });
  }

  await withTransaction(async (tx) => {
    const changes = await upsertIntegrationEntries(entries, actor.legacyUserId, tx);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: 'integrations:gemini',
        entityTitle: 'Cấu hình tích hợp Gemini AI',
        module: 'settings',
        workspace: 'global',
        result: 'success',
        after: { category: 'gemini', changes },
      },
      tx
    );
  });

  invalidateIntegrationsCache();
  revalidatePath('/cms', 'layout');
  return { ok: true, data: await getCmsIntegrationsViewData() };
}

export async function saveCmsSmtpIntegrationAction(
  payload: unknown
): Promise<CmsIntegrationActionResult> {
  const actor = await requireAdministrator('system.integrations.smtp.save');

  const rateLimitError = await enforceIntegrationRateLimit(
    actor,
    'save',
    20,
    300,
    'integrations:smtp'
  );
  if (rateLimitError) {
    return { ok: false, error: rateLimitError };
  }

  const parsed = saveSmtpIntegrationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'Dữ liệu cấu hình Email SMTP không hợp lệ.',
    };
  }
  const input = parsed.data;

  let normalizedHost = input.host;
  if (typeof input.host === 'string' && input.host.trim()) {
    try {
      normalizedHost = await assertSafeSmtpHost(input.host, { requireDnsResolution: false });
    } catch (error: unknown) {
      if (error instanceof AppError) {
        return { ok: false, error: error.message };
      }
      throw error;
    }
  }

  const entries: IntegrationWriteEntry[] = [];
  if (normalizedHost !== undefined) {
    entries.push({ key: 'smtp_host', category: 'smtp', isSecret: false, value: normalizedHost });
  }
  if (input.port !== undefined) {
    entries.push({ key: 'smtp_port', category: 'smtp', isSecret: false, value: input.port });
  }
  if (input.secure !== undefined) {
    entries.push({
      key: 'smtp_secure',
      category: 'smtp',
      isSecret: false,
      value: input.secure,
    });
  }
  if (input.user !== undefined) {
    entries.push({ key: 'smtp_user', category: 'smtp', isSecret: false, value: input.user });
  }
  if (input.clearPass) {
    entries.push({ key: 'smtp_pass', category: 'smtp', isSecret: true, value: '' });
  } else if (typeof input.pass === 'string' && input.pass.trim()) {
    entries.push({
      key: 'smtp_pass',
      category: 'smtp',
      isSecret: true,
      value: input.pass.trim(),
    });
  }
  if (input.fromName !== undefined) {
    entries.push({
      key: 'mail_from_name',
      category: 'smtp',
      isSecret: false,
      value: input.fromName,
    });
  }
  if (input.fromAddress !== undefined) {
    entries.push({
      key: 'mail_from_address',
      category: 'smtp',
      isSecret: false,
      value: input.fromAddress,
    });
  }
  if (input.adminNotificationEmail !== undefined) {
    entries.push({
      key: 'admin_notification_email',
      category: 'smtp',
      isSecret: false,
      value: input.adminNotificationEmail,
    });
  }

  await withTransaction(async (tx) => {
    const changes = await upsertIntegrationEntries(entries, actor.legacyUserId, tx);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: 'integrations:smtp',
        entityTitle: 'Cấu hình tích hợp Email SMTP',
        module: 'settings',
        workspace: 'global',
        result: 'success',
        after: { category: 'smtp', changes },
      },
      tx
    );
  });

  invalidateIntegrationsCache();
  revalidatePath('/cms', 'layout');
  return { ok: true, data: await getCmsIntegrationsViewData() };
}

export async function resetCmsIntegrationToEnvAction(
  payload: unknown
): Promise<CmsIntegrationActionResult> {
  const actor = await requireAdministrator('system.integrations.reset');

  const rateLimitError = await enforceIntegrationRateLimit(
    actor,
    'reset',
    20,
    300,
    'integrations:reset'
  );
  if (rateLimitError) {
    return { ok: false, error: rateLimitError };
  }

  const parsed = clearIntegrationGroupSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: 'Nhóm tích hợp cần khôi phục không hợp lệ.' };
  }
  const { category } = parsed.data;
  const keys = category === 'gemini' ? GEMINI_INTEGRATION_KEYS : SMTP_INTEGRATION_KEYS;

  await withTransaction(async (tx) => {
    await deleteIntegrationKeys(keys, tx);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: `integrations:${category}`,
        entityTitle:
          category === 'gemini'
            ? 'Khôi phục Gemini AI về cấu hình ENV'
            : 'Khôi phục Email SMTP về cấu hình ENV',
        module: 'settings',
        workspace: 'global',
        result: 'success',
        after: { category, operation: 'reset_to_env', keys: [...keys] },
      },
      tx
    );
  });

  invalidateIntegrationsCache();
  revalidatePath('/cms', 'layout');
  return { ok: true, data: await getCmsIntegrationsViewData() };
}

export async function testCmsGeminiIntegrationAction(): Promise<IntegrationTestGeminiResult> {
  const actor = await requireAdministrator('system.integrations.gemini.test');
  const cfg = await resolveGeminiRuntimeConfig();

  const rateLimitError = await enforceIntegrationRateLimit(
    actor,
    'test-gemini',
    10,
    300,
    'integrations:gemini'
  );
  if (rateLimitError) {
    return {
      ok: false,
      model: cfg.model,
      source: cfg.sources.apiKey,
      latencyMs: 0,
      message: rateLimitError,
    };
  }

  if (!cfg.apiKey) {
    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
      entityId: 'integrations:gemini',
      entityTitle: 'Kiểm tra kết nối Gemini AI',
      module: 'settings',
      workspace: 'global',
      result: 'failed',
      resultMessage: 'Thiếu Gemini API Key trong CMS và ENV.',
      metadata: { operation: 'tested', ok: false, model: cfg.model, source: cfg.sources.apiKey },
    });
    return {
      ok: false,
      model: cfg.model,
      source: cfg.sources.apiKey,
      latencyMs: 0,
      message: 'Chưa cấu hình Gemini API Key (trong CMS hoặc biến môi trường ENV).',
    };
  }

  const startedAt = Date.now();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply OK' }] }],
        generationConfig: { maxOutputTokens: 16, temperature: 0 },
      }),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const cleanDetail = redactSensitiveText(errText, [cfg.apiKey]).slice(0, 180);
      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: 'integrations:gemini',
        entityTitle: 'Kiểm tra kết nối Gemini AI',
        module: 'settings',
        workspace: 'global',
        result: 'failed',
        resultMessage: `HTTP ${response.status}`,
        metadata: {
          operation: 'tested',
          ok: false,
          httpStatus: response.status,
          model: cfg.model,
          source: cfg.sources.apiKey,
          latencyMs,
        },
      });
      return {
        ok: false,
        model: cfg.model,
        source: cfg.sources.apiKey,
        latencyMs,
        message: `Gemini (${cfg.model}) trả về HTTP ${response.status}${cleanDetail ? `: ${cleanDetail}` : ''}`,
      };
    }

    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
      entityId: 'integrations:gemini',
      entityTitle: 'Kiểm tra kết nối Gemini AI',
      module: 'settings',
      workspace: 'global',
      result: 'success',
      metadata: {
        operation: 'tested',
        ok: true,
        model: cfg.model,
        source: cfg.sources.apiKey,
        latencyMs,
      },
    });

    return {
      ok: true,
      model: cfg.model,
      source: cfg.sources.apiKey,
      latencyMs,
      message: `Kết nối Gemini (${cfg.model}) thành công trong ${latencyMs}ms.`,
    };
  } catch (error: unknown) {
    const latencyMs = Date.now() - startedAt;
    const rawMsg = error instanceof Error ? error.message : 'Lỗi kết nối Gemini';
    const message = rawMsg.includes('abort')
      ? 'Hết thời gian chờ (10s) khi kết nối tới Gemini API.'
      : redactSensitiveText(rawMsg, [cfg.apiKey]).slice(0, 200);
    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
      entityId: 'integrations:gemini',
      entityTitle: 'Kiểm tra kết nối Gemini AI',
      module: 'settings',
      workspace: 'global',
      result: 'failed',
      resultMessage: message,
      metadata: {
        operation: 'tested',
        ok: false,
        model: cfg.model,
        source: cfg.sources.apiKey,
        latencyMs,
      },
    });
    return {
      ok: false,
      model: cfg.model,
      source: cfg.sources.apiKey,
      latencyMs,
      message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function testCmsSmtpIntegrationAction(
  payload: unknown
): Promise<IntegrationTestSmtpResult> {
  const actor = await requireAdministrator('system.integrations.smtp.test');
  const cfg = await resolveMailRuntimeConfig();
  const source: 'cms' | 'env' | 'none' =
    cfg.sources.host === 'cms' || cfg.sources.pass === 'cms' || cfg.sources.user === 'cms'
      ? 'cms'
      : cfg.isConfigured
        ? 'env'
        : 'none';

  const rateLimitError = await enforceIntegrationRateLimit(
    actor,
    'test-smtp',
    5,
    600,
    'integrations:smtp'
  );
  if (rateLimitError) {
    return {
      ok: false,
      simulated: false,
      host: cfg.host,
      source,
      message: rateLimitError,
    };
  }

  const parsed = testSmtpEmailSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      simulated: false,
      host: cfg.host,
      source,
      message: parsed.error.issues[0]?.message || 'Địa chỉ email thử nghiệm không hợp lệ.',
    };
  }
  const { recipientEmail } = parsed.data;

  const result = await verifyAndSendTestEmail(recipientEmail);
  const safeError = result.error
    ? redactSensitiveText(result.error, [cfg.pass, cfg.user]).slice(0, 200)
    : undefined;

  await writeAuditEvent(actor, {
    action: AUDIT_ACTIONS.SETTINGS_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
    entityId: 'integrations:smtp',
    entityTitle: 'Kiểm tra gửi Email SMTP',
    module: 'settings',
    workspace: 'global',
    result: result.success ? 'success' : 'failed',
    resultMessage: safeError,
    metadata: {
      operation: 'tested',
      ok: result.success,
      simulated: Boolean(result.simulated),
      host: cfg.host || '',
      source,
      recipientEmail,
    },
  });

  if (result.success) {
    return {
      ok: true,
      simulated: Boolean(result.simulated),
      host: cfg.host,
      source,
      message: `Đã gửi email kiểm tra thành công tới ${recipientEmail} qua ${cfg.host}:${cfg.port}.`,
    };
  }

  return {
    ok: false,
    simulated: Boolean(result.simulated),
    host: cfg.host,
    source,
    message: safeError || 'Không thể gửi email kiểm tra qua SMTP.',
  };
}
