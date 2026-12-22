import 'server-only';
import { withTransaction } from '@/server/db/postgres';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import type { CmsPrincipal } from '@/server/auth/guards';
import { isSafeUrl } from '@/shared/lib/sanitize';
import {
  extractEmbedFormKeyFromInput,
  isValidEmbedFormKey,
} from '@/shared/embedFormContract';
import { AppError } from '@/server/errors';
import type { CreateCtaInput, UpdateCtaInput, CtaStatus, CtaEntity } from '../types';
import { getCtaById } from './queries';

function parseId(val: unknown): number | null {
  if (val == null) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

const VALID_CTA_STATUSES = new Set<string>(['draft', 'active', 'inactive', 'archived']);
const VALID_CTA_ACTION_TYPES = new Set<string>([
  'open_form',
  'embed_form_page',
  'redirect_internal',
  'redirect_external',
  'scroll_to_section',
  'download_file',
  'call_phone',
  'send_email',
]);
const SAFE_CTA_CODE_REGEX = /^[a-z0-9][a-z0-9_-]*$/i;

function assertValidCtaInputs(params: {
  code?: string;
  status?: string;
  actionType?: string;
}): void {
  if (params.code !== undefined && !SAFE_CTA_CODE_REGEX.test(params.code.trim())) {
    throw new AppError(
      'Mã CTA chỉ được chứa chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).',
      'VALIDATION_ERROR'
    );
  }
  if (params.status !== undefined && !VALID_CTA_STATUSES.has(params.status)) {
    throw new AppError('Trạng thái CTA không hợp lệ.', 'VALIDATION_ERROR');
  }
  if (params.actionType !== undefined && !VALID_CTA_ACTION_TYPES.has(params.actionType)) {
    throw new AppError('Loại hành động CTA không hợp lệ.', 'VALIDATION_ERROR');
  }
}

function assertSafeCtaActionConfig(
  actionType: string,
  config: Record<string, unknown> | undefined,
  status?: string,
): void {
  if (!config) return;

  if (actionType === 'embed_form_page') {
    const rawKey = typeof config.embedFormKey === 'string' ? config.embedFormKey : '';
    const extracted = extractEmbedFormKeyFromInput(rawKey);
    if (status === 'active' && !extracted) {
      throw new AppError(
        'Vui lòng nhập mã Form nhúng (data-cic-form-embed) trước khi xuất bản CTA.',
        'VALIDATION_ERROR'
      );
    }
    if (extracted && !isValidEmbedFormKey(extracted)) {
      throw new AppError(
        'Mã Form nhúng không hợp lệ (chỉ gồm chữ thường a-z, số 0-9 và dấu gạch ngang -, dài 3–60 ký tự).',
        'VALIDATION_ERROR'
      );
    }
    config.embedFormKey = extracted || undefined;
    if (typeof config.embedFormTitle === 'string') {
      const trimmedTitle = config.embedFormTitle.trim().slice(0, 160);
      config.embedFormTitle = trimmedTitle || undefined;
    }
    config.openInNewTab = config.openInNewTab === true;
    return;
  }

  const rawUrl = typeof config.url === 'string' ? config.url.trim() : '';
  if (!rawUrl) return;

  if (actionType === 'redirect_internal') {
    if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) {
      throw new AppError(
        'Đường dẫn điều hướng nội bộ phải bắt đầu bằng "/" (không cho phép giao thức khác hoặc "//").',
        'VALIDATION_ERROR'
      );
    }
    return;
  }

  if (actionType === 'redirect_external') {
    if (!isSafeUrl(rawUrl)) {
      throw new AppError(
        'Đường dẫn CTA không hợp lệ (chỉ chấp nhận https://, http://, /, mailto:, tel:).',
        'VALIDATION_ERROR'
      );
    }
    if (/^https?:\/\//i.test(rawUrl)) {
      try {
        const parsed = new URL(rawUrl);
        if (!parsed.hostname || (parsed.hostname !== 'localhost' && !parsed.hostname.includes('.'))) {
          throw new Error('missing-host');
        }
      } catch {
        throw new AppError(
          'Đường dẫn liên kết ngoài chưa đầy đủ tên miền (ví dụ: https://cic.com.vn).',
          'VALIDATION_ERROR'
        );
      }
    }
  }
}

export async function createCta(input: CreateCtaInput, actor: CmsPrincipal): Promise<CtaEntity> {
  const normalizedCode = (input.code || '').trim();
  assertValidCtaInputs({
    code: normalizedCode,
    status: input.status || 'draft',
    actionType: input.actionType,
  });

  const result = await withTransaction(async (sql) => {
    // 1. Verify code uniqueness across workspace (including soft-deleted rows due to uq_cic_ctas_workspace_code)
    const [existing] = await sql`
      SELECT id, deleted_at FROM cic_ctas 
      WHERE workspace = ${input.workspace} AND LOWER(code) = LOWER(${normalizedCode})
      LIMIT 1
    `;
    if (existing) {
      throw new AppError(
        existing.deleted_at
          ? `Mã CTA "${normalizedCode}" đang tồn tại trong Thùng rác (${input.workspace.toUpperCase()}). Vui lòng khôi phục hoặc xóa vĩnh viễn trước khi tái sử dụng mã.`
          : `Mã CTA "${normalizedCode}" đã tồn tại trong workspace ${input.workspace.toUpperCase()}.`,
        'CONFLICT'
      );
    }

    const formId = parseId(input.formId || input.actionConfig?.formId);
    const mediaAssetId = parseId(input.mediaAssetId || input.actionConfig?.fileId);
    const emailTemplateId = parseId(input.emailTemplateId || input.actionConfig?.emailTemplateId);

    // Validate URL schemes / embed form key & clean foreign keys before storing
    const cleanedConfig = { ...input.actionConfig };
    assertSafeCtaActionConfig(
      input.actionType,
      cleanedConfig as Record<string, unknown>,
      input.status || 'draft',
    );
    delete (cleanedConfig as any).formId;
    delete (cleanedConfig as any).fileId;
    delete (cleanedConfig as any).emailTemplateId;

    const [ctaRow] = await sql`
      INSERT INTO cic_ctas (
        workspace,
        code,
        is_system,
        admin_name,
        display_text,
        description,
        icon,
        style_variant,
        action_type,
        action_config,
        form_id,
        media_asset_id,
        email_template_id,
        status,
        created_by,
        created_at,
        updated_at
      ) VALUES (
        ${input.workspace},
        ${normalizedCode},
        false,
        ${input.adminName},
        ${input.displayText},
        ${input.description || null},
        ${input.icon || null},
        ${input.styleVariant || 'primary'},
        ${input.actionType},
        ${sql.json(cleanedConfig)},
        ${formId},
        ${mediaAssetId},
        ${emailTemplateId},
        ${input.status || 'draft'},
        ${actor.legacyUserId || null},
        now(),
        now()
      )
      RETURNING id
    `;

    const newId = Number(ctaRow.id);

    // Write audit log
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.CTA_CREATED,
        entityType: AUDIT_ENTITY_TYPES.CTA,
        entityId: String(newId),
        entityTitle: input.adminName,
        module: 'cta',
        workspace: input.workspace,
        result: 'success',
        after: {
          code: normalizedCode,
          actionType: input.actionType,
          status: input.status || 'draft',
        },
      },
      sql
    );

    return newId;
  });

  const created = await getCtaById(result);
  if (!created) {
    throw new Error('Không thể tải CTA vừa tạo.');
  }
  return created;
}

export async function updateCta(id: string | number, input: UpdateCtaInput, actor: CmsPrincipal): Promise<CtaEntity> {
  const numId = Number(id);
  if (!Number.isSafeInteger(numId) || numId <= 0) {
    throw new AppError('ID CTA không hợp lệ.', 'VALIDATION_ERROR');
  }
  assertValidCtaInputs({
    status: input.status,
    actionType: input.actionType,
  });

  const existing = await getCtaById(numId);
  if (!existing) {
    throw new AppError('Không tìm thấy CTA.', 'NOT_FOUND');
  }

  const formId = parseId(input.formId || input.actionConfig?.formId);
  const mediaAssetId = parseId(input.mediaAssetId || input.actionConfig?.fileId);
  const emailTemplateId = parseId(input.emailTemplateId || input.actionConfig?.emailTemplateId);

  const nextStatus = existing.isSystem ? 'active' : input.status;

  const cleanedConfig = { ...input.actionConfig };
  assertSafeCtaActionConfig(
    input.actionType,
    cleanedConfig as Record<string, unknown>,
    nextStatus ?? existing.status,
  );
  delete (cleanedConfig as any).formId;
  delete (cleanedConfig as any).fileId;
  delete (cleanedConfig as any).emailTemplateId;

  await withTransaction(async (sql) => {
    await sql`
      UPDATE cic_ctas
      SET
        admin_name = ${input.adminName},
        display_text = ${input.displayText},
        description = ${input.description || null},
        icon = ${input.icon || null},
        style_variant = ${input.styleVariant || 'primary'},
        action_type = ${input.actionType},
        action_config = ${sql.json(cleanedConfig)},
        form_id = ${formId},
        media_asset_id = ${mediaAssetId},
        email_template_id = ${emailTemplateId},
        ${nextStatus ? sql`status = ${nextStatus},` : sql``}
        updated_at = now()
      WHERE id = ${numId}
    `;

    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.CTA_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.CTA,
        entityId: String(numId),
        entityTitle: input.adminName,
        module: 'cta',
        workspace: existing.workspace,
        result: 'success',
        before: {
          code: existing.code,
          actionType: existing.actionType,
          status: existing.status,
        },
        after: {
          code: existing.code,
          actionType: input.actionType,
          status: input.status || existing.status,
        },
      },
      sql
    );
  });

  const updated = await getCtaById(numId);
  if (!updated) {
    throw new Error('Không thể tải CTA sau cập nhật.');
  }
  return updated;
}

export async function updateCtaStatus(id: string | number, status: CtaStatus, actor: CmsPrincipal): Promise<CtaEntity> {
  const numId = Number(id);
  if (!Number.isSafeInteger(numId) || numId <= 0) {
    throw new AppError('ID CTA không hợp lệ.', 'VALIDATION_ERROR');
  }
  assertValidCtaInputs({ status });

  const existing = await getCtaById(numId);
  if (!existing) {
    throw new AppError('Không tìm thấy CTA.', 'NOT_FOUND');
  }
  if (existing.isSystem && status !== 'active') {
    throw new AppError('Không thể tắt hoặc lưu trữ CTA cố định của hệ thống.', 'FORBIDDEN');
  }

  await withTransaction(async (sql) => {
    await sql`
      UPDATE cic_ctas
      SET status = ${status}, updated_at = now()
      WHERE id = ${numId}
    `;

    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.CTA_STATUS_CHANGED,
        entityType: AUDIT_ENTITY_TYPES.CTA,
        entityId: String(numId),
        entityTitle: existing.adminName,
        module: 'cta',
        workspace: existing.workspace,
        result: 'success',
        before: {
          status: existing.status,
        },
        after: {
          status,
        },
      },
      sql
    );
  });

  const updated = await getCtaById(numId);
  return updated!;
}

export async function deleteCtas(ids: (string | number)[], actor: CmsPrincipal): Promise<{ count: number }> {
  const validIds = ids
    .map((x) => Number(x))
    .filter((n) => Number.isSafeInteger(n) && n > 0);

  if (validIds.length === 0) return { count: 0 };

  let deletedCount = 0;

  await withTransaction(async (sql) => {
    // 1. Check for system CTAs
    const systemRows = await sql`
      SELECT id, code, admin_name FROM cic_ctas 
      WHERE id IN ${sql(validIds)} AND is_system = true
    `;
    if (systemRows.length > 0) {
      const names = systemRows.map((r) => r.admin_name).join(', ');
      throw new AppError(`Không được phép xóa CTA hệ thống: ${names}.`, 'FORBIDDEN');
    }

    // 2. Fetch records for audit
    const rows = await sql`
      SELECT id, admin_name, code, workspace FROM cic_ctas 
      WHERE id IN ${sql(validIds)} AND deleted_at IS NULL
    `;

    // 3. Soft delete
    const result = await sql`
      UPDATE cic_ctas
      SET deleted_at = now(), updated_at = now()
      WHERE id IN ${sql(validIds)} AND deleted_at IS NULL
    `;

    deletedCount = result.count;

    for (const r of rows) {
      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.CTA_TRASHED,
          entityType: AUDIT_ENTITY_TYPES.CTA,
          entityId: String(r.id),
          entityTitle: r.admin_name,
          module: 'cta',
          workspace: r.workspace as any,
          result: 'success',
          metadata: {
            code: r.code,
          },
        },
        sql
      );
    }
  });

  return { count: deletedCount };
}
