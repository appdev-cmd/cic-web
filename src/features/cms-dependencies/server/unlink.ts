import 'server-only';
import { revalidatePath, revalidateTag } from 'next/cache';
import type { Sql } from 'postgres';
import { invalidateProductCache } from '@/features/products/server/queries';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import type { CmsPrincipal } from '@/server/auth/guards';
import { withTransaction } from '@/server/db/postgres';
import type { ReassignDependencyInput, UnlinkDependencyInput } from '../schemas/dependencyInput';
import type { CmsDependencyEntityType } from '../types';
import { parseCsvNumericIds, parseNumericId, SALES_OWNER_SLOTS } from './inspectors/shared';

function removeIdFromCsv(raw: unknown, targetId: number | null): string {
  if (targetId === null) return '';
  return parseCsvNumericIds(raw)
    .filter((id) => id !== targetId)
    .join(',');
}

function resolveAuditMeta(entityType: CmsDependencyEntityType) {
  switch (entityType) {
    case 'product':
      return { action: AUDIT_ACTIONS.PRODUCT_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT, module: 'products' };
    case 'service':
      return { action: AUDIT_ACTIONS.SERVICE_UPDATED, entityType: AUDIT_ENTITY_TYPES.SERVICE, module: 'services' };
    case 'product_category':
      return { action: AUDIT_ACTIONS.PRODUCT_CATEGORY_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT_CATEGORY, module: 'product_settings' };
    case 'product_application':
      return { action: AUDIT_ACTIONS.PRODUCT_APPLICATION_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT_APPLICATION, module: 'product_settings' };
    case 'product_type':
      return { action: AUDIT_ACTIONS.PRODUCT_TYPE_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT_TYPE, module: 'product_settings' };
    case 'product_brand':
      return { action: AUDIT_ACTIONS.PRODUCT_BRAND_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT_BRAND, module: 'product_settings' };
    case 'sales_owner':
      return { action: AUDIT_ACTIONS.SALES_OWNER_UPDATED, entityType: AUDIT_ENTITY_TYPES.SALES_OWNER, module: 'product_settings' };
    case 'news_category':
      return { action: AUDIT_ACTIONS.NEWS_CATEGORY_UPDATED, entityType: AUDIT_ENTITY_TYPES.NEWS_CATEGORY, module: 'news' };
    case 'email_template':
      return { action: AUDIT_ACTIONS.EMAIL_TEMPLATE_UPDATED, entityType: AUDIT_ENTITY_TYPES.EMAIL_TEMPLATE, module: 'email_templates' };
    case 'form':
      return { action: AUDIT_ACTIONS.FORM_UPDATED, entityType: AUDIT_ENTITY_TYPES.FORM, module: 'forms' };
    case 'cta':
      return { action: AUDIT_ACTIONS.CTA_UPDATED, entityType: AUDIT_ENTITY_TYPES.CTA, module: 'cta' };
    case 'menu_group':
      return { action: AUDIT_ACTIONS.MENU_UPDATED, entityType: AUDIT_ENTITY_TYPES.MENU, module: 'menu' };
  }
}

function refreshCachesAfterMutation(entityType: CmsDependencyEntityType) {
  if (
    entityType === 'product' ||
    entityType === 'product_category' ||
    entityType === 'product_application' ||
    entityType === 'product_type' ||
    entityType === 'product_brand' ||
    entityType === 'sales_owner'
  ) {
    invalidateProductCache();
    revalidatePath('/cms/products');
    revalidatePath('/products');
  }
  if (entityType === 'service') {
    revalidatePath('/cms/services');
    revalidatePath('/services');
  }
  if (entityType === 'news_category') {
    try {
      revalidateTag('public-news', 'max');
    } catch {
      // Ignore outside request context
    }
    revalidatePath('/cms/news');
    revalidatePath('/cms/news/categories');
    revalidatePath('/news');
  }
  if (entityType === 'email_template') {
    revalidatePath('/cms/email-templates');
    revalidatePath('/cms/forms');
    revalidatePath('/cms/cta');
  }
  if (entityType === 'form') {
    revalidatePath('/cms/forms');
    revalidatePath('/cms/cta');
  }
  if (entityType === 'cta') {
    revalidatePath('/cms/cta');
  }
}

async function clearEmailTemplateFromFormDestinations(sql: Sql, templateId: string, formId: number | null) {
  const rows = formId
    ? await sql<Array<{ id: string; config: Record<string, unknown> | null }>>`
        SELECT id::text AS id, config FROM cic_form_destinations
        WHERE form_id = ${formId} AND destination_type = 'email' AND deleted_at IS NULL
      `
    : await sql<Array<{ id: string; config: Record<string, unknown> | null }>>`
        SELECT id::text AS id, config FROM cic_form_destinations
        WHERE destination_type = 'email' AND deleted_at IS NULL
          AND (config->>'adminEmailTemplateId' = ${templateId} OR config->>'confirmationEmailTemplateId' = ${templateId})
      `;

  for (const row of rows) {
    const cfg = row.config && typeof row.config === 'object' ? { ...row.config } : null;
    if (!cfg) continue;
    let changed = false;
    if (String(cfg.adminEmailTemplateId ?? '') === templateId) {
      cfg.adminEmailTemplateId = '';
      changed = true;
    }
    if (String(cfg.confirmationEmailTemplateId ?? '') === templateId) {
      cfg.confirmationEmailTemplateId = '';
      changed = true;
    }
    if (changed) {
      await sql`
        UPDATE cic_form_destinations
        SET config = ${sql.json(cfg as never)}, updated_at = now()
        WHERE id = ${Number(row.id)}
      `;
    }
  }
}

export async function executeUnlinkDependency(
  input: UnlinkDependencyInput,
  actor: CmsPrincipal,
): Promise<{ affectedCount: number; message: string }> {
  const entityId = parseNumericId(input.entityId);
  const dependentId = input.dependentId ? parseNumericId(input.dependentId) : null;
  const all = Boolean(input.unlinkAllInGroup) || dependentId === null;

  const outcome = await withTransaction(async (sql) => {
    let affectedCount = 0;

    switch (input.relationKey) {
      case 'product.used_by_projects': {
        const res = all
          ? await sql`DELETE FROM cic_projects_products_rel WHERE product_id = ${entityId}`
          : await sql`DELETE FROM cic_projects_products_rel WHERE product_id = ${entityId} AND project_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'product.used_by_services': {
        const res = all
          ? await sql`DELETE FROM cic_services_products_rel WHERE product_id = ${entityId}`
          : await sql`DELETE FROM cic_services_products_rel WHERE product_id = ${entityId} AND service_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'product.related_by_products': {
        const res = all
          ? await sql`DELETE FROM cic_products_related_rel WHERE related_product_id = ${entityId}`
          : await sql`DELETE FROM cic_products_related_rel WHERE related_product_id = ${entityId} AND product_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'product.referenced_by_pages': {
        const res = all
          ? await sql`DELETE FROM cic_content_page_section_references WHERE entity_type = 'product' AND entity_id = ${entityId}`
          : await sql`DELETE FROM cic_content_page_section_references WHERE id = ${dependentId} AND entity_type = 'product' AND entity_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'service.used_by_projects': {
        const res = all
          ? await sql`DELETE FROM cic_projects_services_rel WHERE service_id = ${entityId}`
          : await sql`DELETE FROM cic_projects_services_rel WHERE service_id = ${entityId} AND project_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'service.referenced_by_pages': {
        const res = all
          ? await sql`DELETE FROM cic_content_page_section_references WHERE entity_type = 'service' AND entity_id = ${entityId}`
          : await sql`DELETE FROM cic_content_page_section_references WHERE id = ${dependentId} AND entity_type = 'service' AND entity_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_category.used_by_products': {
        const res = all
          ? await sql`DELETE FROM cic_products_categories_rel WHERE category_id = ${entityId}`
          : await sql`DELETE FROM cic_products_categories_rel WHERE category_id = ${entityId} AND product_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_category.child_categories': {
        const res = all
          ? await sql`UPDATE cic_products_categories SET parent_id = NULL, level = 0, updated_time = now() WHERE parent_id = ${entityId}`
          : await sql`UPDATE cic_products_categories SET parent_id = NULL, level = 0, updated_time = now() WHERE id = ${dependentId} AND parent_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_application.used_by_products': {
        const res = all
          ? await sql`DELETE FROM cic_products_applications_rel WHERE application_id = ${entityId}`
          : await sql`DELETE FROM cic_products_applications_rel WHERE application_id = ${entityId} AND product_id = ${dependentId}`;
        affectedCount = res.count;
        break;
      }
      case 'sales_owner.assigned_products': {
        const [owner] = await sql<Array<Record<string, unknown>>>`
          SELECT lienhe, lienhe_kd, lienhe_kt, lienhe_kdmb, lienhe_kdmn
          FROM cic_business WHERE id = ${entityId} FOR UPDATE
        `;
        if (!owner) throw new Error('Không tìm thấy nhân sự kinh doanh.');
        const beforeSet = new Set<number>();
        const afterSet = new Set<number>();
        const nextValues: Record<string, string> = {};
        for (const slot of SALES_OWNER_SLOTS) {
          for (const id of parseCsvNumericIds(owner[slot.column])) beforeSet.add(id);
          const cleaned = removeIdFromCsv(owner[slot.column], all ? null : dependentId);
          nextValues[slot.column] = cleaned;
          for (const id of parseCsvNumericIds(cleaned)) afterSet.add(id);
        }
        await sql`
          UPDATE cic_business
          SET
            lienhe = ${nextValues.lienhe},
            lienhe_kd = ${nextValues.lienhe_kd},
            lienhe_kt = ${nextValues.lienhe_kt},
            lienhe_kdmb = ${nextValues.lienhe_kdmb},
            lienhe_kdmn = ${nextValues.lienhe_kdmn},
            updated_time = now()
          WHERE id = ${entityId}
        `;
        affectedCount = Math.max(0, beforeSet.size - afterSet.size);
        break;
      }
      case 'news_category.child_categories': {
        const res = all
          ? await sql`UPDATE cic_news_categories SET parent_id = NULL, level = 0, updated_time = now() WHERE parent_id = ${entityId}`
          : await sql`UPDATE cic_news_categories SET parent_id = NULL, level = 0, updated_time = now() WHERE id = ${dependentId} AND parent_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'email_template.used_by_forms': {
        const res = all
          ? await sql`
              UPDATE cic_forms
              SET
                admin_email_template_id = CASE WHEN admin_email_template_id = ${entityId} THEN NULL ELSE admin_email_template_id END,
                confirmation_email_template_id = CASE WHEN confirmation_email_template_id = ${entityId} THEN NULL ELSE confirmation_email_template_id END,
                updated_at = now()
              WHERE deleted_at IS NULL
                AND (admin_email_template_id = ${entityId} OR confirmation_email_template_id = ${entityId})
            `
          : await sql`
              UPDATE cic_forms
              SET
                admin_email_template_id = CASE WHEN admin_email_template_id = ${entityId} THEN NULL ELSE admin_email_template_id END,
                confirmation_email_template_id = CASE WHEN confirmation_email_template_id = ${entityId} THEN NULL ELSE confirmation_email_template_id END,
                updated_at = now()
              WHERE id = ${dependentId}
                AND deleted_at IS NULL
                AND (admin_email_template_id = ${entityId} OR confirmation_email_template_id = ${entityId})
            `;
        await clearEmailTemplateFromFormDestinations(sql, String(entityId), all ? null : dependentId);
        affectedCount = res.count;
        break;
      }
      case 'email_template.used_by_ctas': {
        const res = all
          ? await sql`UPDATE cic_ctas SET email_template_id = NULL, updated_at = now() WHERE deleted_at IS NULL AND email_template_id = ${entityId}`
          : await sql`UPDATE cic_ctas SET email_template_id = NULL, updated_at = now() WHERE id = ${dependentId} AND deleted_at IS NULL AND email_template_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'form.used_by_ctas': {
        const res = all
          ? await sql`UPDATE cic_ctas SET form_id = NULL, updated_at = now() WHERE deleted_at IS NULL AND form_id = ${entityId}`
          : await sql`UPDATE cic_ctas SET form_id = NULL, updated_at = now() WHERE id = ${dependentId} AND deleted_at IS NULL AND form_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'form.used_by_embeds': {
        const res = all
          ? await sql`DELETE FROM cic_content_embeds WHERE form_id = ${entityId}`
          : await sql`DELETE FROM cic_content_embeds WHERE id = ${dependentId} AND form_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'cta.used_by_embeds': {
        const res = all
          ? await sql`DELETE FROM cic_content_embeds WHERE cta_id = ${entityId}`
          : await sql`DELETE FROM cic_content_embeds WHERE id = ${dependentId} AND cta_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      default:
        throw new Error('Quan hệ này không hỗ trợ gỡ trực tiếp; vui lòng chọn mục thay thế hoặc mở sang sửa.');
    }

    const auditMeta = resolveAuditMeta(input.entityType);
    await writeAuditEvent(
      actor,
      {
        action: auditMeta.action,
        entityType: auditMeta.entityType,
        entityId: String(entityId),
        entityTitle: `Gỡ liên kết #${entityId}`,
        module: auditMeta.module,
        workspace: input.locale ?? 'vi',
        result: 'success',
        after: {
          operation: 'dependency_unlink',
          relationKey: input.relationKey,
          dependentId: all ? 'all' : String(dependentId),
          affectedCount,
        },
      },
      sql,
    );

    return affectedCount;
  });

  refreshCachesAfterMutation(input.entityType);
  return {
    affectedCount: outcome,
    message: outcome > 0 ? `Đã gỡ ${outcome} liên kết.` : 'Không còn liên kết nào cần gỡ.',
  };
}

export async function executeReassignDependency(
  input: ReassignDependencyInput,
  actor: CmsPrincipal,
): Promise<{ affectedCount: number; message: string }> {
  const entityId = parseNumericId(input.entityId);
  const replacementId = parseNumericId(input.replacementId);
  if (entityId === replacementId) {
    throw new Error('Mục thay thế phải khác mục đang chuẩn bị xóa.');
  }
  const dependentId = input.dependentId ? parseNumericId(input.dependentId) : null;

  const outcome = await withTransaction(async (sql) => {
    let affectedCount = 0;

    switch (input.relationKey) {
      case 'news_category.used_by_news': {
        const [target] = await sql`SELECT id FROM cic_news_categories WHERE id = ${replacementId} LIMIT 1`;
        if (!target) throw new Error('Danh mục tin tức thay thế không tồn tại.');
        const res = dependentId
          ? await sql`UPDATE cic_news SET category_id = ${replacementId}, edited_time = now() WHERE id = ${dependentId} AND category_id = ${entityId}`
          : await sql`UPDATE cic_news SET category_id = ${replacementId}, edited_time = now() WHERE category_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'news_category.child_categories': {
        const [target] = await sql`SELECT id, COALESCE(level, 0)::int AS level FROM cic_news_categories WHERE id = ${replacementId} LIMIT 1`;
        if (!target) throw new Error('Danh mục cha thay thế không tồn tại.');
        const nextLevel = Number(target.level ?? 0) + 1;
        const res = dependentId
          ? await sql`UPDATE cic_news_categories SET parent_id = ${replacementId}, level = ${nextLevel}, updated_time = now() WHERE id = ${dependentId} AND parent_id = ${entityId}`
          : await sql`UPDATE cic_news_categories SET parent_id = ${replacementId}, level = ${nextLevel}, updated_time = now() WHERE parent_id = ${entityId} AND id <> ${replacementId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_category.child_categories': {
        const [target] = await sql`SELECT id, COALESCE(level, 0)::int AS level FROM cic_products_categories WHERE id = ${replacementId} LIMIT 1`;
        if (!target) throw new Error('Danh mục cha thay thế không tồn tại.');
        const nextLevel = Number(target.level ?? 0) + 1;
        const res = dependentId
          ? await sql`UPDATE cic_products_categories SET parent_id = ${replacementId}, level = ${nextLevel}, updated_time = now() WHERE id = ${dependentId} AND parent_id = ${entityId}`
          : await sql`UPDATE cic_products_categories SET parent_id = ${replacementId}, level = ${nextLevel}, updated_time = now() WHERE parent_id = ${entityId} AND id <> ${replacementId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_type.used_by_products': {
        const [target] = await sql`SELECT id FROM cic_products_types WHERE id = ${replacementId} LIMIT 1`;
        if (!target) throw new Error('Loại sản phẩm thay thế không tồn tại.');
        const res = dependentId
          ? await sql`UPDATE cic_products SET types_id = ${replacementId}, edited_time = now() WHERE id = ${dependentId} AND types_id = ${entityId}`
          : await sql`UPDATE cic_products SET types_id = ${replacementId}, edited_time = now() WHERE types_id = ${entityId}`;
        affectedCount = res.count;
        break;
      }
      case 'product_brand.used_by_products': {
        const [target] = await sql`SELECT id FROM cic_manufactories WHERE id = ${replacementId} LIMIT 1`;
        if (!target) throw new Error('Hãng sản xuất thay thế không tồn tại.');
        const replacementText = String(replacementId);
        const res = dependentId
          ? await sql`
              UPDATE cic_products SET manufactory = ${replacementText}, edited_time = now()
              WHERE id = ${dependentId} AND CASE WHEN manufactory ~ '^[0-9]+$' THEN manufactory::int END = ${entityId}
            `
          : await sql`
              UPDATE cic_products SET manufactory = ${replacementText}, edited_time = now()
              WHERE CASE WHEN manufactory ~ '^[0-9]+$' THEN manufactory::int END = ${entityId}
            `;
        affectedCount = res.count;
        break;
      }
      default:
        throw new Error('Quan hệ này không hỗ trợ chuyển sang mục thay thế.');
    }

    const auditMeta = resolveAuditMeta(input.entityType);
    await writeAuditEvent(
      actor,
      {
        action: auditMeta.action,
        entityType: auditMeta.entityType,
        entityId: String(entityId),
        entityTitle: `Chuyển liên kết #${entityId} → #${replacementId}`,
        module: auditMeta.module,
        workspace: input.locale ?? 'vi',
        result: 'success',
        after: {
          operation: 'dependency_reassign',
          relationKey: input.relationKey,
          replacementId: String(replacementId),
          affectedCount,
        },
      },
      sql,
    );

    return affectedCount;
  });

  refreshCachesAfterMutation(input.entityType);
  return {
    affectedCount: outcome,
    message: outcome > 0 ? `Đã chuyển ${outcome} mục sang phân loại mới.` : 'Không có mục nào cần chuyển.',
  };
}
