import 'server-only';
import { withTransaction, getPostgresClient } from '@/server/db/postgres';
import { AppError } from '@/server/errors';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { createCmsNotification } from '@/server/notifications/service';
import type { CmsPrincipal } from '@/server/auth/guards';
import type { CreateFormInput, UpdateFormInput, FormStatus, FormEntity, FormDestinationInput, EmailDestinationConfig, FormFieldDefinition } from '../types';
import { getFormById } from './queries';
import { destinationDispatcher } from './dispatcher';
import type { DeliveryResult, FormSubmissionFieldContext } from './dispatcher/types';
import { validateDestinationConfig } from './validation/destination-schemas';

const VALID_FORM_STATUSES = new Set<string>(['draft', 'active', 'inactive', 'archived']);
const SAFE_CODE_REGEX = /^[a-z0-9][a-z0-9_-]*$/i;
const SAFE_FIELD_KEY_REGEX = /^[a-z0-9_][a-z0-9_-]*$/i;
const EMAIL_VALUE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function assertValidFormStatus(status: string | undefined): void {
  if (status !== undefined && !VALID_FORM_STATUSES.has(status)) {
    throw new AppError('Trạng thái biểu mẫu không hợp lệ.', 'VALIDATION_ERROR');
  }
}

function assertSafeRedirectUrl(url: string | undefined | null): string | null {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      throw new AppError('Đường dẫn chuyển hướng nội bộ không được bắt đầu bằng "//".', 'VALIDATION_ERROR');
    }
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!parsed.hostname || (parsed.hostname !== 'localhost' && !parsed.hostname.includes('.'))) {
        throw new Error('invalid-host');
      }
      return trimmed;
    } catch {
      throw new AppError('Đường dẫn chuyển hướng ngoài không hợp lệ (ví dụ: https://cic.com.vn).', 'VALIDATION_ERROR');
    }
  }
  throw new AppError('Đường dẫn chuyển hướng chỉ chấp nhận đường dẫn nội bộ (/) hoặc URL https:// / http://.', 'VALIDATION_ERROR');
}

function validateFormFieldsInput(fields: FormFieldDefinition[] | undefined): FormFieldDefinition[] {
  if (!Array.isArray(fields) || fields.length === 0) {
    throw new AppError('Biểu mẫu phải có ít nhất một trường dữ liệu.', 'VALIDATION_ERROR');
  }
  const seenKeys = new Set<string>();
  return fields.map((field) => {
    const fieldKey = (field.fieldKey || '').trim();
    const label = (field.label || '').trim();
    if (!fieldKey || !SAFE_FIELD_KEY_REGEX.test(fieldKey)) {
      throw new AppError(
        `Mã trường "${fieldKey || '(trống)'}" không hợp lệ (chỉ dùng chữ không dấu, số, "_" và "-").`,
        'VALIDATION_ERROR'
      );
    }
    if (!label) {
      throw new AppError(`Trường "${fieldKey}" phải có nhãn hiển thị.`, 'VALIDATION_ERROR');
    }
    const lowerKey = fieldKey.toLowerCase();
    if (seenKeys.has(lowerKey)) {
      throw new AppError(`Mã trường "${fieldKey}" bị trùng lặp trong biểu mẫu.`, 'VALIDATION_ERROR');
    }
    seenKeys.add(lowerKey);
    return { ...field, fieldKey, label };
  });
}

function validateSubmittedFieldValue(
  field: {
    field_key: string;
    field_type: string;
    label: string;
    is_required: boolean;
    validation_config: Record<string, any> | null;
    options_config: Array<{ value?: string; label?: string }> | null;
  },
  rawVal: unknown
): void {
  const isRequired = Boolean(field.is_required || field.validation_config?.required);
  const hasOptions = Array.isArray(field.options_config) && field.options_config.length > 0;

  if (field.field_type === 'consent' || (field.field_type === 'checkbox' && !hasOptions)) {
    if (isRequired && rawVal !== true && rawVal !== 'true') {
      throw new AppError(`Vui lòng xác nhận mục bắt buộc: ${field.label}.`, 'VALIDATION_ERROR');
    }
    return;
  }

  if (field.field_type === 'checkbox' && hasOptions) {
    const items = Array.isArray(rawVal)
      ? rawVal.map((item) => String(item).trim()).filter(Boolean)
      : typeof rawVal === 'string' && rawVal.trim()
      ? [rawVal.trim()]
      : [];
    if (isRequired && items.length === 0) {
      throw new AppError(`Vui lòng chọn ít nhất một mục cho: ${field.label}.`, 'VALIDATION_ERROR');
    }
    const allowed = new Set(
      (field.options_config || []).flatMap((opt) => [String(opt.value ?? ''), String(opt.label ?? '')].filter(Boolean))
    );
    for (const item of items) {
      if (allowed.size > 0 && !allowed.has(item)) {
        throw new AppError(`Lựa chọn "${item}" không hợp lệ cho trường ${field.label}.`, 'VALIDATION_ERROR');
      }
    }
    return;
  }

  const strVal =
    typeof rawVal === 'string'
      ? rawVal.trim()
      : rawVal !== undefined && rawVal !== null
      ? String(rawVal).trim()
      : '';

  if (isRequired && !strVal) {
    throw new AppError(`Vui lòng điền thông tin bắt buộc: ${field.label}.`, 'VALIDATION_ERROR');
  }

  if (!strVal) return;

  if (field.field_type === 'email' && !EMAIL_VALUE_REGEX.test(strVal)) {
    throw new AppError(`Địa chỉ email không hợp lệ ở trường "${field.label}".`, 'VALIDATION_ERROR');
  }

  if (field.field_type === 'phone') {
    const digits = strVal.replace(/\D/g, '');
    if (!/^[\d+\-\s().]{8,25}$/.test(strVal) || digits.length < 8 || digits.length > 15) {
      throw new AppError(`Số điện thoại không hợp lệ ở trường "${field.label}" (cần 8-15 chữ số).`, 'VALIDATION_ERROR');
    }
  }

  const minLen = Number(field.validation_config?.minLength);
  if (Number.isFinite(minLen) && minLen > 0 && strVal.length < minLen) {
    throw new AppError(`Trường "${field.label}" phải có tối thiểu ${minLen} ký tự.`, 'VALIDATION_ERROR');
  }

  const maxLen = Number(field.validation_config?.maxLength);
  if (Number.isFinite(maxLen) && maxLen > 0 && strVal.length > maxLen) {
    throw new AppError(`Trường "${field.label}" không được vượt quá ${maxLen} ký tự.`, 'VALIDATION_ERROR');
  }

  if ((field.field_type === 'select' || field.field_type === 'radio') && hasOptions) {
    const allowed = new Set(
      (field.options_config || []).flatMap((opt) => [String(opt.value ?? ''), String(opt.label ?? '')].filter(Boolean))
    );
    if (allowed.size > 0 && !allowed.has(strVal)) {
      throw new AppError(`Giá trị "${strVal}" không nằm trong danh sách lựa chọn của "${field.label}".`, 'VALIDATION_ERROR');
    }
  }
}

function parseTemplateId(val: string | undefined): number | null {
  if (!val) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function parsePositiveBigInt(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export async function saveFormDestinations(
  formId: number,
  destinations: FormDestinationInput[] | undefined,
  sql: any
): Promise<void> {
  if (!destinations) return;

  const activeIds: number[] = [];

  for (const dest of destinations) {
    const isEnabled = Boolean(dest.isEnabled);
    const destIdNum = dest.id ? Number(dest.id) : null;
    const isPersistedDest = Boolean(destIdNum && Number.isSafeInteger(destIdNum) && destIdNum > 0);

    // Skip inserting an unconfigured, disabled Google Sheets destination (e.g., toggled ON then OFF before saving)
    if (dest.destinationType === 'google_sheets' && !isEnabled && !isPersistedDest) {
      const rawSpreadsheetId =
        typeof (dest.config as { spreadsheetId?: unknown })?.spreadsheetId === 'string'
          ? ((dest.config as { spreadsheetId?: string }).spreadsheetId ?? '').trim()
          : '';
      if (!rawSpreadsheetId) {
        continue;
      }
    }

    const validatedConfig = validateDestinationConfig(dest.destinationType, dest.config, isEnabled);

    if (isPersistedDest && destIdNum) {
      const [updated] = await sql`
        UPDATE cic_form_destinations
        SET 
          destination_type = ${dest.destinationType},
          name = ${dest.name || ''},
          is_enabled = ${isEnabled},
          config = ${sql.json(validatedConfig as any)},
          updated_at = now(),
          deleted_at = NULL
        WHERE id = ${destIdNum} AND form_id = ${formId}
        RETURNING id
      `;
      if (updated?.id) activeIds.push(Number(updated.id));
    } else {
      const [inserted] = await sql`
        INSERT INTO cic_form_destinations (
          form_id,
          destination_type,
          name,
          is_enabled,
          config,
          created_at,
          updated_at
        ) VALUES (
          ${formId},
          ${dest.destinationType},
          ${dest.name || ''},
          ${isEnabled},
          ${sql.json(validatedConfig as any)},
          now(),
          now()
        )
        RETURNING id
      `;
      if (inserted?.id) activeIds.push(Number(inserted.id));
    }
  }

  // Soft delete removed destinations
  if (activeIds.length > 0) {
    await sql`
      UPDATE cic_form_destinations
      SET deleted_at = now()
      WHERE form_id = ${formId} AND id NOT IN ${sql(activeIds)} AND deleted_at IS NULL
    `;
  } else {
    await sql`
      UPDATE cic_form_destinations
      SET deleted_at = now()
      WHERE form_id = ${formId} AND deleted_at IS NULL
    `;
  }

  // Dual-write sync for Email destination back to cic_forms legacy columns
  const emailDest = destinations.find((d) => d.destinationType === 'email');
  if (emailDest) {
    const cfg = emailDest.config as EmailDestinationConfig;
    const adminTplId = parseTemplateId(cfg?.adminEmailTemplateId || undefined);
    const confTplId = parseTemplateId(cfg?.confirmationEmailTemplateId || undefined);

    await sql`
      UPDATE cic_forms
      SET 
        send_admin_email = ${Boolean(emailDest.isEnabled && cfg?.sendAdminEmail)},
        admin_emails = ${sql.array(cfg?.adminEmails || [], 1009)},
        admin_email_template_id = ${adminTplId},
        send_confirmation_email = ${Boolean(emailDest.isEnabled && cfg?.sendConfirmationEmail)},
        confirmation_email_template_id = ${confTplId}
      WHERE id = ${formId}
    `;
  }
}

export async function createForm(input: CreateFormInput, actor: CmsPrincipal): Promise<FormEntity> {
  const normalizedCode = (input.code || '').trim();
  if (!normalizedCode || !SAFE_CODE_REGEX.test(normalizedCode)) {
    throw new AppError('Mã biểu mẫu chỉ được chứa chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).', 'VALIDATION_ERROR');
  }
  assertValidFormStatus(input.status);
  const validatedFields = validateFormFieldsInput(input.fields);
  const safeRedirectUrl = assertSafeRedirectUrl(input.submitConfig.redirectUrl);

  const result = await withTransaction(async (sql) => {
    // 1. Verify code uniqueness across workspace (including soft-deleted rows due to uq_cic_forms_workspace_code)
    const [existing] = await sql`
      SELECT id, deleted_at FROM cic_forms 
      WHERE workspace = ${input.workspace} AND LOWER(code) = LOWER(${normalizedCode})
      LIMIT 1
    `;
    if (existing) {
      throw new AppError(
        existing.deleted_at
          ? `Mã biểu mẫu "${normalizedCode}" đang tồn tại trong Thùng rác (${input.workspace.toUpperCase()}). Vui lòng khôi phục hoặc xóa vĩnh viễn trước khi tái sử dụng mã.`
          : `Mã biểu mẫu "${normalizedCode}" đã tồn tại trong workspace ${input.workspace.toUpperCase()}.`,
        'CONFLICT'
      );
    }

    const adminEmailTemplateId = parseTemplateId(input.submitConfig.adminEmailTemplate);
    const confirmationEmailTemplateId = parseTemplateId(input.submitConfig.confirmationEmailTemplate);

    // 2. Insert form record
    const [formRow] = await sql`
      INSERT INTO cic_forms (
        workspace,
        code,
        is_system,
        admin_name,
        title,
        description,
        status,
        current_version,
        create_customer_request,
        send_admin_email,
        admin_emails,
        admin_email_template_id,
        send_confirmation_email,
        confirmation_email_template_id,
        submit_button_text,
        success_message,
        redirect_url,
        created_by,
        created_at,
        updated_at
      ) VALUES (
        ${input.workspace},
        ${normalizedCode},
        false,
        ${input.adminName},
        ${input.title},
        ${input.description || null},
        ${input.status || 'draft'},
        1,
        ${input.submitConfig.createCustomerRequest !== false},
        ${Boolean(input.submitConfig.sendAdminEmail)},
        ${sql.array(input.submitConfig.adminEmails || [], 1009)},
        ${adminEmailTemplateId},
        ${Boolean(input.submitConfig.sendConfirmationEmail)},
        ${confirmationEmailTemplateId},
        ${input.submitConfig.submitButtonText || 'Gửi thông tin'},
        ${input.submitConfig.successMessage || 'Cảm ơn bạn đã gửi thông tin!'},
        ${safeRedirectUrl},
        ${actor.legacyUserId || null},
        now(),
        now()
      )
      RETURNING id
    `;

    const formId = Number(formRow.id);

    // 3. Insert form fields
    for (let i = 0; i < validatedFields.length; i++) {
      const field = validatedFields[i];
      await sql`
        INSERT INTO cic_form_fields (
          form_id,
          field_key,
          field_type,
          role_type,
          label,
          placeholder,
          help_text,
          is_required,
          is_locked,
          position,
          validation_config,
          options_config
        ) VALUES (
          ${formId},
          ${field.fieldKey},
          ${field.fieldType},
          ${field.roleType || null},
          ${field.label},
          ${field.placeholder || null},
          ${field.helpText || null},
          ${Boolean(field.isRequired)},
          ${Boolean(field.isLocked)},
          ${i + 1},
          ${sql.json((field.validation || {}) as any)},
          ${sql.json((field.options || []) as any)}
        )
      `;
    }

    // 3.5. Insert form destinations
    await saveFormDestinations(formId, input.destinations, sql);

    // 4. Audit Log
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.FORM_CREATED,
        entityType: AUDIT_ENTITY_TYPES.FORM,
        entityId: String(formId),
        entityTitle: input.title,
        module: 'forms',
        workspace: input.workspace,
        result: 'success',
        after: {
          code: input.code,
          adminName: input.adminName,
          status: input.status || 'draft',
          fieldCount: input.fields?.length || 0,
        },
      },
      sql
    );

    return formId;
  });

  const created = await getFormById(result);
  if (!created) throw new Error('Không thể tải lại biểu mẫu vừa tạo.');
  return created;
}

export async function updateForm(
  id: string | number,
  input: UpdateFormInput,
  actor: CmsPrincipal
): Promise<FormEntity> {
  const numId = Number(id);
  if (!Number.isSafeInteger(numId) || numId <= 0) {
    throw new AppError('ID biểu mẫu không hợp lệ.', 'VALIDATION_ERROR');
  }
  assertValidFormStatus(input.status);
  const validatedFields = validateFormFieldsInput(input.fields);
  const safeRedirectUrl = assertSafeRedirectUrl(input.submitConfig.redirectUrl);

  await withTransaction(async (sql) => {
    const [existing] = await sql`
      SELECT * FROM cic_forms 
      WHERE id = ${numId} AND deleted_at IS NULL 
      FOR UPDATE
    `;
    if (!existing) {
      throw new AppError('Không tìm thấy biểu mẫu hoặc biểu mẫu đã bị xóa.', 'NOT_FOUND');
    }

    const adminEmailTemplateId = parseTemplateId(input.submitConfig.adminEmailTemplate);
    const confirmationEmailTemplateId = parseTemplateId(input.submitConfig.confirmationEmailTemplate);

    const nextVersion = input.incrementVersion ? Number(existing.current_version) + 1 : Number(existing.current_version);
    const nextStatus = existing.is_system ? 'active' : (input.status || existing.status);

    // 1. Update form table
    await sql`
      UPDATE cic_forms SET
        admin_name = ${input.adminName},
        title = ${input.title},
        description = ${input.description || null},
        status = ${nextStatus},
        current_version = ${nextVersion},
        create_customer_request = ${input.submitConfig.createCustomerRequest !== false},
        send_admin_email = ${Boolean(input.submitConfig.sendAdminEmail)},
        admin_emails = ${sql.array(input.submitConfig.adminEmails || [], 1009)},
        admin_email_template_id = ${adminEmailTemplateId},
        send_confirmation_email = ${Boolean(input.submitConfig.sendConfirmationEmail)},
        confirmation_email_template_id = ${confirmationEmailTemplateId},
        submit_button_text = ${input.submitConfig.submitButtonText || 'Gửi thông tin'},
        success_message = ${input.submitConfig.successMessage || 'Cảm ơn bạn đã gửi thông tin!'},
        redirect_url = ${safeRedirectUrl},
        updated_at = now()
      WHERE id = ${numId}
    `;

    // 2. Reconcile fields in-place so existing cic_form_submission_values FK references are preserved
    const existingFieldRows = await sql<Array<{ id: number | string; field_key: string; label: string; is_locked: boolean }>>`
      SELECT id, field_key, label, is_locked
      FROM cic_form_fields
      WHERE form_id = ${numId}
      FOR UPDATE
    `;

    const byIdMap = new Map<number, { id: number; field_key: string; label: string; is_locked: boolean }>();
    const byKeyMap = new Map<string, { id: number; field_key: string; label: string; is_locked: boolean }>();
    for (const row of existingFieldRows) {
      const rowId = Number(row.id);
      const entry = { id: rowId, field_key: row.field_key, label: row.label, is_locked: Boolean(row.is_locked) };
      byIdMap.set(rowId, entry);
      byKeyMap.set(row.field_key.toLowerCase(), entry);
    }

    const matchedExistingIdByIndex = new Map<number, number>();
    const keptExistingIds = new Set<number>();

    for (let i = 0; i < validatedFields.length; i++) {
      const field = validatedFields[i];
      const numericId = field.id && /^\d+$/.test(String(field.id)) ? Number(field.id) : null;
      let match = numericId && byIdMap.has(numericId) ? byIdMap.get(numericId) : undefined;
      if (!match) {
        const keyCandidate = byKeyMap.get(field.fieldKey.toLowerCase());
        if (keyCandidate && !keptExistingIds.has(keyCandidate.id)) {
          match = keyCandidate;
        }
      }
      if (match && !keptExistingIds.has(match.id)) {
        matchedExistingIdByIndex.set(i, match.id);
        keptExistingIds.add(match.id);
      }
    }

    const removedIds = existingFieldRows.map((r) => Number(r.id)).filter((fieldId) => !keptExistingIds.has(fieldId));
    const usedFieldIdSet = new Set<number>();
    const allExistingIds = existingFieldRows.map((r) => Number(r.id));
    if (allExistingIds.length > 0) {
      const usedRows = await sql<Array<{ field_id: number | string }>>`
        SELECT DISTINCT field_id
        FROM cic_form_submission_values
        WHERE field_id IN ${sql(allExistingIds)}
      `;
      for (const row of usedRows) {
        usedFieldIdSet.add(Number(row.field_id));
      }
    }

    if (removedIds.length > 0) {
      const blockingId = removedIds.find((fieldId) => usedFieldIdSet.has(fieldId));
      if (blockingId) {
        const blockingRow = byIdMap.get(blockingId);
        throw new AppError(
          `Không thể xóa trường "${blockingRow?.label || blockingId}" vì đã có dữ liệu khách hàng gửi trước đó.`,
          'CONFLICT'
        );
      }
      await sql`
        DELETE FROM cic_form_fields
        WHERE id IN ${sql(removedIds)} AND form_id = ${numId}
      `;
    }

    if (keptExistingIds.size > 0) {
      // Avoid transient unique key/position collisions when fields are reordered or swapped
      await sql`
        UPDATE cic_form_fields
        SET
          position = position + 10000,
          field_key = '__tmp_' || id::text
        WHERE form_id = ${numId} AND id IN ${sql(Array.from(keptExistingIds))}
      `;
    }

    for (let i = 0; i < validatedFields.length; i++) {
      const field = validatedFields[i];
      const existingFieldId = matchedExistingIdByIndex.get(i);
      if (existingFieldId) {
        const preserveLock = Boolean(field.isLocked || usedFieldIdSet.has(existingFieldId));
        await sql`
          UPDATE cic_form_fields
          SET
            field_key = ${field.fieldKey},
            field_type = ${field.fieldType},
            role_type = ${field.roleType || null},
            label = ${field.label},
            placeholder = ${field.placeholder || null},
            help_text = ${field.helpText || null},
            is_required = ${Boolean(field.isRequired)},
            is_locked = ${preserveLock},
            position = ${i + 1},
            validation_config = ${sql.json((field.validation || {}) as any)},
            options_config = ${sql.json((field.options || []) as any)}
          WHERE id = ${existingFieldId} AND form_id = ${numId}
        `;
      } else {
        await sql`
          INSERT INTO cic_form_fields (
            form_id,
            field_key,
            field_type,
            role_type,
            label,
            placeholder,
            help_text,
            is_required,
            is_locked,
            position,
            validation_config,
            options_config
          ) VALUES (
            ${numId},
            ${field.fieldKey},
            ${field.fieldType},
            ${field.roleType || null},
            ${field.label},
            ${field.placeholder || null},
            ${field.helpText || null},
            ${Boolean(field.isRequired)},
            ${Boolean(field.isLocked)},
            ${i + 1},
            ${sql.json((field.validation || {}) as any)},
            ${sql.json((field.options || []) as any)}
          )
        `;
      }
    }

    // 2.5. Update form destinations
    await saveFormDestinations(numId, input.destinations, sql);

    // 3. Audit Log
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.FORM_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.FORM,
        entityId: String(numId),
        entityTitle: input.title,
        module: 'forms',
        workspace: existing.workspace,
        result: 'success',
        before: {
          adminName: existing.admin_name,
          title: existing.title,
          status: existing.status,
          currentVersion: existing.current_version,
        },
        after: {
          adminName: input.adminName,
          title: input.title,
          status: input.status || existing.status,
          currentVersion: nextVersion,
          fieldCount: input.fields?.length || 0,
        },
      },
      sql
    );
  });

  const updated = await getFormById(numId);
  if (!updated) throw new Error('Không thể tải lại biểu mẫu sau khi cập nhật.');
  return updated;
}

export async function updateFormStatus(
  id: string | number,
  status: FormStatus,
  actor: CmsPrincipal
): Promise<FormEntity> {
  const numId = Number(id);
  if (!Number.isSafeInteger(numId) || numId <= 0) {
    throw new AppError('ID biểu mẫu không hợp lệ.', 'VALIDATION_ERROR');
  }
  assertValidFormStatus(status);

  await withTransaction(async (sql) => {
    const [existing] = await sql`
      SELECT id, workspace, title, status, is_system FROM cic_forms 
      WHERE id = ${numId} AND deleted_at IS NULL 
      FOR UPDATE
    `;
    if (!existing) throw new AppError('Biểu mẫu không tồn tại.', 'NOT_FOUND');
    if (existing.is_system && status !== 'active') {
      throw new AppError('Không thể tắt hoặc lưu trữ biểu mẫu cố định của hệ thống.', 'FORBIDDEN');
    }

    await sql`
      UPDATE cic_forms 
      SET status = ${status}, updated_at = now()
      WHERE id = ${numId}
    `;

    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.FORM_STATUS_CHANGED,
        entityType: AUDIT_ENTITY_TYPES.FORM,
        entityId: String(numId),
        entityTitle: existing.title,
        module: 'forms',
        workspace: existing.workspace,
        result: 'success',
        before: { status: existing.status },
        after: { status },
      },
      sql
    );
  });

  const updated = await getFormById(numId);
  if (!updated) throw new Error('Không thể tải lại biểu mẫu.');
  return updated;
}

export async function deleteForms(ids: Array<string | number>, actor: CmsPrincipal): Promise<{ count: number }> {
  const validIds = ids.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  if (validIds.length === 0) return { count: 0 };

  const count = await withTransaction(async (sql) => {
    const rows = await sql`
      SELECT id, workspace, title, is_system FROM cic_forms
      WHERE id IN ${sql(validIds)} AND deleted_at IS NULL
      FOR UPDATE
    `;

    // Prevent deleting system forms
    const systemForm = rows.find((r) => r.is_system);
    if (systemForm) {
      throw new AppError(`Không thể xóa biểu mẫu hệ thống: "${systemForm.title}".`, 'FORBIDDEN');
    }

    if (rows.length === 0) return 0;

    const deletingIds = rows.map((r) => r.id);
    await sql`
      UPDATE cic_forms
      SET deleted_at = now(), updated_at = now()
      WHERE id IN ${sql(deletingIds)}
    `;

    for (const r of rows) {
      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.FORM_TRASHED,
          entityType: AUDIT_ENTITY_TYPES.FORM,
          entityId: String(r.id),
          entityTitle: r.title,
          module: 'forms',
          workspace: r.workspace,
          result: 'success',
        },
        sql
      );
    }

    return rows.length;
  });

  return { count };
}

export interface DynamicFormSubmissionPayload {
  formId: string | number;
  sourceType?: string;
  sourceId?: string;
  sourcePath?: string;
  ctaId?: string | number;
  placementKey?: string;
  values: Record<string, any>;
}

export async function submitDynamicForm(payload: DynamicFormSubmissionPayload): Promise<{
  success: boolean;
  submissionId: string;
  formId: number;
  formCode?: string;
  formTitle?: string;
  workspace?: 'vi' | 'en';
  successMessage?: string;
  redirectUrl?: string | null;
}> {
  const rawFormIdentifier = String(payload.formId ?? '').trim();
  if (!rawFormIdentifier) {
    throw new AppError('ID biểu mẫu không hợp lệ.', 'VALIDATION_ERROR');
  }
  const numericFormId = parsePositiveBigInt(rawFormIdentifier);

  const safeSourceId = parsePositiveBigInt(payload.sourceId);
  const candidateCtaId = parsePositiveBigInt(payload.ctaId);

  const { submissionId, formIdNum, form, customerEmail, customerName, customerPhone, fieldContexts } = await withTransaction(
    async (sql) => {
      // 1. Get active form configuration by numeric ID or active form code
      const [formRow] = await sql`
        SELECT 
          id, workspace, code, title, admin_name, current_version,
          create_customer_request, send_admin_email, admin_emails,
          admin_email_template_id, send_confirmation_email,
          confirmation_email_template_id, success_message, redirect_url
        FROM cic_forms
        WHERE deleted_at IS NULL
          AND status = 'active'
          AND (
            ${numericFormId !== null ? sql`id = ${numericFormId} OR` : sql``}
            LOWER(TRIM(code)) = LOWER(${rawFormIdentifier})
          )
        ORDER BY ${numericFormId !== null ? sql`CASE WHEN id = ${numericFormId} THEN 0 ELSE 1 END,` : sql``} id ASC
        LIMIT 1
      `;
      if (!formRow) {
        throw new AppError('Biểu mẫu không tồn tại hoặc đã ngừng tiếp nhận.', 'NOT_FOUND');
      }

      const resolvedFormId = Number(formRow.id);

      // Verify ctaId exists before referencing FK cic_form_submissions_cta_id_fkey
      let verifiedCtaId: number | null = null;
      if (candidateCtaId !== null) {
        const [ctaRow] = await sql`
          SELECT id FROM cic_ctas
          WHERE id = ${candidateCtaId} AND deleted_at IS NULL
          LIMIT 1
        `;
        if (ctaRow?.id) verifiedCtaId = Number(ctaRow.id);
      }

      // 2. Get form fields to validate and resolve roles
      const fields = await sql<Array<{
        id: number | string;
        field_key: string;
        role_type: string | null;
        label: string;
        field_type: string;
        is_required: boolean;
        validation_config: Record<string, any> | null;
        options_config: Array<{ value?: string; label?: string }> | null;
      }>>`
        SELECT id, field_key, role_type, label, field_type, is_required, validation_config, options_config
        FROM cic_form_fields
        WHERE form_id = ${resolvedFormId}
        ORDER BY position ASC
      `;

      // Validate submitted field values against schema & resolve customer identity
      let emailVal = '';
      let nameVal = '';
      let phoneVal = '';
      const contexts: Record<string, FormSubmissionFieldContext> = {};

      for (const f of fields) {
        const key = f.field_key;
        const val = payload.values[key];
        validateSubmittedFieldValue(f, val);

        const stringVal = typeof val === 'string' ? val.trim() : val !== undefined && val !== null ? JSON.stringify(val) : '';

        contexts[key] = {
          fieldKey: key,
          label: f.label || key,
          fieldType: f.field_type || 'text',
          roleType: f.role_type || undefined,
          value: val !== undefined ? val : '',
        };

        const lowerKey = key.toLowerCase();
        if (f.role_type === 'email' || lowerKey === 'email') {
          if (!emailVal && stringVal) emailVal = stringVal;
        } else if (f.role_type === 'customer_name' || ['full_name', 'fullname', 'name'].includes(lowerKey)) {
          if (!nameVal && stringVal) nameVal = stringVal;
        } else if (f.role_type === 'phone' || ['phone', 'telephone', 'mobile', 'sdt'].includes(lowerKey)) {
          if (!phoneVal && stringVal) phoneVal = stringVal;
        }
      }

      // 3. Insert submission record
      const [subRow] = await sql`
        INSERT INTO cic_form_submissions (
          form_id,
          form_version,
          source_type,
          source_id,
          source_path,
          cta_id,
          placement_key,
          submitted_at
        ) VALUES (
          ${resolvedFormId},
          ${formRow.current_version || 1},
          ${payload.sourceType || 'website'},
          ${safeSourceId},
          ${payload.sourcePath || null},
          ${verifiedCtaId},
          ${payload.placementKey || null},
          now()
        )
        RETURNING id
      `;

      const subId = String(subRow.id);

      // 4. Insert submission values
      for (const f of fields) {
        const key = f.field_key;
        const rawVal = payload.values[key];
        if (rawVal === undefined || rawVal === null) continue;

        const valText = typeof rawVal === 'string' ? rawVal : typeof rawVal === 'number' || typeof rawVal === 'boolean' ? String(rawVal) : null;
        const valJson = typeof rawVal === 'object' ? sql.json(rawVal) : null;

        await sql`
          INSERT INTO cic_form_submission_values (
            submission_id,
            field_id,
            field_key,
            value_text,
            value_json
          ) VALUES (
            ${subRow.id},
            ${f.id},
            ${key},
            ${valText},
            ${valJson}
          )
        `;
      }

      // 5. Create customer request state if enabled
      if (formRow.create_customer_request) {
        const [state] = await sql`
          INSERT INTO cic_customer_request_states (
            workspace, source_type, source_id, status, priority, tags, created_at, updated_at
          ) VALUES (
            ${formRow.workspace}, 'form_submission', ${subRow.id}, 'new', 'medium', ${sql.array([formRow.code || 'form'], 1009)}, now(), now()
          )
          ON CONFLICT (workspace, source_type, source_id) DO NOTHING
          RETURNING id
        `;

        if (state?.id) {
          await sql`
            INSERT INTO cic_customer_request_events (
              request_state_id, event_type, old_value, new_value, actor_id, created_at
            ) VALUES (
              ${state.id}, 'created', NULL, ${sql.json({
                formId: resolvedFormId,
                formCode: formRow.code,
                formTitle: formRow.title,
                name: nameVal,
                email: emailVal,
                phone: phoneVal,
              })}, NULL, now()
            )
          `;
        }
      }

      return {
        submissionId: subId,
        formIdNum: resolvedFormId,
        form: formRow,
        customerEmail: emailVal,
        customerName: nameVal || 'Khách hàng',
        customerPhone: phoneVal,
        fieldContexts: contexts,
      };
    }
  );

  // 6. Trigger CMS Notification reliably before returning (never throws)
  const lowerFormTitle = String(form.title || '').toLowerCase();
  const notificationType = lowerFormTitle.includes('báo giá') || lowerFormTitle.includes('quote')
    ? 'quote'
    : lowerFormTitle.includes('đăng ký') || lowerFormTitle.includes('sự kiện') || lowerFormTitle.includes('register')
      ? 'registration'
      : 'contact';

  const contactBits = [customerPhone, customerEmail].filter(Boolean).join(' · ');
  await createCmsNotification({
    title: `${form.title || 'Biểu mẫu mới'}: ${customerName}`,
    description: contactBits
      ? `Khách hàng vừa gửi biểu mẫu (${contactBits})`
      : 'Khách hàng vừa gửi thông tin qua biểu mẫu website.',
    type: notificationType,
    targetModule: form.create_customer_request ? 'customer_requests' : 'forms',
    targetAction: 'view',
    linkUrl: form.create_customer_request ? '/cms/customer-requests?tab=new' : '/cms/forms',
    metadata: {
      submissionId,
      formId: formIdNum,
      formCode: form.code,
      formTitle: form.title,
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
      sourcePath: payload.sourcePath,
    },
  });

  // 7. Asynchronously dispatch to all destinations via DestinationDispatcher
  try {
    await destinationDispatcher.dispatchAll({
      submissionId,
      formId: formIdNum,
      formCode: form.code,
      formTitle: form.title,
      workspace: form.workspace,
      submittedAt: new Date(),
      sourcePath: payload.sourcePath,
      sourceType: payload.sourceType,
      ctaId: candidateCtaId,
      placementKey: payload.placementKey,
      fields: fieldContexts,
      customerName,
      customerEmail,
      customerPhone,
      successMessage: form.success_message,
      redirectUrl: form.redirect_url,
    });
  } catch (dispatchErr) {
    console.error('[submitDynamicForm] Error during destination dispatching:', dispatchErr);
  }

  return {
    success: true,
    submissionId,
    formId: formIdNum,
    formCode: form.code,
    formTitle: form.title,
    workspace: form.workspace === 'en' ? ('en' as const) : ('vi' as const),
    successMessage: form.success_message || 'Gửi biểu mẫu thành công!',
    redirectUrl: form.redirect_url || null,
  };
}

export async function retrySubmissionDelivery(
  formId: string | number,
  submissionId: string | number,
  deliveryId: string | number,
  actor: CmsPrincipal
): Promise<DeliveryResult> {
  const numFormId = Number(formId);
  if (!Number.isSafeInteger(numFormId) || numFormId <= 0) {
    throw new AppError('ID biểu mẫu không hợp lệ.', 'VALIDATION_ERROR');
  }

  const result = await destinationDispatcher.retryDelivery(submissionId, deliveryId, numFormId);

  const sql = getPostgresClient();
  const [formRow] = await sql`
    SELECT workspace, title FROM cic_forms WHERE id = ${Number(formId)}
  `;

  await writeAuditEvent(
    actor,
    {
      action: AUDIT_ACTIONS.FORM_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.FORM,
      entityId: String(formId),
      entityTitle: formRow?.title ? `${formRow.title} (Delivery #${deliveryId})` : `Thử gửi lại chuyển phát (Delivery #${deliveryId})`,
      module: 'forms',
      workspace: (formRow?.workspace as any) || 'vi',
      result: result.status === 'success' ? 'success' : 'failed',
      after: {
        submissionId: String(submissionId),
        deliveryId: String(deliveryId),
        destinationType: result.destinationType,
        status: result.status,
        lastError: result.lastError,
      },
    }
  );

  return result;
}
