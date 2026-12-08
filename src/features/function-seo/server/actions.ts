'use server';

import { revalidatePath } from 'next/cache';
import { ZodError } from 'zod';
import { getPostgresClient } from '@/server/db/postgres';
import { requirePermission } from '@/server/auth/guards';
import { writeAuditEvent } from '@/server/audit/writer';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import {
  functionSeoInputSchema,
  functionSeoTemplateInputSchema,
  type FunctionSeoInput,
  type FunctionSeoTemplateInput,
} from '../schemas/functionSeoInput';
import { redirectInputSchema, type RedirectInput } from '../schemas/redirectInput';
import { invalidateRedirectCache, normalizeRedirectPath } from './redirectCache';

export type SaveRedirectResult =
  | { ok: true; id: number }
  | { ok: false; code: 'CONFLICT' | 'VALIDATION_ERROR' | 'NOT_FOUND'; error: string };

const MODULE_PUBLIC_PATHS: Record<string, string[]> = {
  'home:home': ['/', '/en'],
  'products:home': ['/products', '/en/products'],
  'products:product': ['/products', '/en/products'],
  'products:cat': ['/products', '/en/products'],
  'products:search': ['/search', '/en/search'],
  'news:home': ['/news', '/en/news'],
  'news:news': ['/news', '/en/news'],
  'news:cat': ['/news', '/en/news'],
  'services:home': ['/services', '/en/services'],
  'projects:home': ['/projects', '/en/projects'],
  'events:home': ['/events', '/en/events'],
  'contact:contact': ['/contact', '/en/contact'],
  'contents:cat': ['/gioi-thieu', '/gioi-thieu/co-cau-to-chuc', '/gioi-thieu/nang-luc-kinh-nghiem', '/en/about'],
  'contents:content': ['/privacy', '/terms', '/en/privacy', '/en/terms'],
};

function revalidateModuleRoutes(moduleName: unknown, viewName: unknown): void {
  revalidatePath('/cms/function-seo');
  revalidatePath('/cms');
  revalidatePath('/sitemap.xml');
  const key = `${String(moduleName ?? '')}:${String(viewName ?? '')}`;
  const publicPaths = MODULE_PUBLIC_PATHS[key] ?? [];
  for (const path of publicPaths) {
    revalidatePath(path);
  }
}

export async function updateFunctionSeo(input: FunctionSeoInput) {
  const principal = await requirePermission('function_seo', 'edit');
  const value = functionSeoInputSchema.parse(input);
  const sql = getPostgresClient();
  const isEn = value.locale === 'en';
  const normalizedCanonical = value.canonicalPath?.trim() || null;

  const [before] = await sql`
    SELECT id, module, view,
           value_seo_title, value_seo_keyword, value_seo_description, canonical_path,
           value_seo_title_en, value_seo_keyword_en, value_seo_description_en, canonical_path_en,
           seo_indexable
    FROM cic_config_modules
    WHERE id = ${Number(value.id)}
    LIMIT 1
  `;

  if (!before) {
    throw new Error(`Không tìm thấy cấu hình SEO module với ID: ${value.id}`);
  }

  const [after] = isEn
    ? await sql`
        UPDATE cic_config_modules
        SET
          value_seo_title_en = ${value.title.trim() || null},
          value_seo_keyword_en = ${value.keywords.trim() || null},
          value_seo_description_en = ${value.description.trim() || null},
          canonical_path_en = ${normalizedCanonical},
          seo_indexable = ${value.indexable},
          updated_at = NOW()
        WHERE id = ${Number(value.id)}
        RETURNING id, module, view,
                  value_seo_title_en AS value_seo_title,
                  value_seo_keyword_en AS value_seo_keyword,
                  value_seo_description_en AS value_seo_description,
                  canonical_path_en AS canonical_path,
                  seo_indexable
      `
    : await sql`
        UPDATE cic_config_modules
        SET
          value_seo_title = ${value.title.trim() || null},
          value_seo_keyword = ${value.keywords.trim() || null},
          value_seo_description = ${value.description.trim() || null},
          canonical_path = ${normalizedCanonical},
          seo_indexable = ${value.indexable},
          updated_at = NOW()
        WHERE id = ${Number(value.id)}
        RETURNING id, module, view,
                  value_seo_title,
                  value_seo_keyword,
                  value_seo_description,
                  canonical_path,
                  seo_indexable
      `;

  await writeAuditEvent(principal, {
    action: AUDIT_ACTIONS.SEO_CONFIG_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.SEO_CONFIG,
    entityId: String(value.id),
    entityTitle: value.title || String(before.module ?? 'Module SEO'),
    module: 'function_seo',
    workspace: value.locale,
    locale: value.locale,
    before,
    after,
    result: 'success',
    resultMessage: `Cập nhật cấu hình SEO cho module ${before.module}/${before.view} (${value.locale.toUpperCase()})`,
  });

  revalidateModuleRoutes(before.module, before.view);
  return { ok: true };
}

type StoredTemplateEntry = {
  titleTemplate: string;
  keywordsTemplate: string;
  descriptionTemplate: string;
};

function normalizeStoredTemplates(raw: unknown): Record<string, StoredTemplateEntry> {
  let parsed = raw;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const result: Record<string, StoredTemplateEntry> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const item = v as Record<string, unknown>;
    result[k] = {
      titleTemplate: typeof item.titleTemplate === 'string' ? item.titleTemplate : '',
      keywordsTemplate: typeof item.keywordsTemplate === 'string' ? item.keywordsTemplate : '',
      descriptionTemplate: typeof item.descriptionTemplate === 'string' ? item.descriptionTemplate : '',
    };
  }
  return result;
}

export async function updateFunctionSeoTemplate(input: FunctionSeoTemplateInput) {
  const principal = await requirePermission('function_seo', 'edit');
  const value = functionSeoTemplateInputSchema.parse(input);
  const sql = getPostgresClient();
  const isEn = value.locale === 'en';
  const moduleId = Number(value.recordId);

  const [before] = await sql<{
    id: number;
    module: string | null;
    view: string | null;
    facet_templates: unknown;
    facet_templates_en: unknown;
  }[]>`
    SELECT id, module, view, facet_templates, facet_templates_en
    FROM cic_config_modules
    WHERE id = ${moduleId}
    LIMIT 1
  `;

  if (!before) {
    throw new Error(`Không tìm thấy cấu hình SEO module với ID: ${value.recordId}`);
  }

  const currentMap = normalizeStoredTemplates(isEn ? before.facet_templates_en : before.facet_templates);

  const nextEntry: StoredTemplateEntry = {
    titleTemplate: value.titleTemplate.trim(),
    keywordsTemplate: value.keywordsTemplate.trim(),
    descriptionTemplate: value.descriptionTemplate.trim(),
  };

  const nextTemplates: Record<string, StoredTemplateEntry> = {
    ...currentMap,
    [value.templateKey]: nextEntry,
  };

  const [after] = isEn
    ? await sql`
        UPDATE cic_config_modules
        SET facet_templates_en = ${sql.json(nextTemplates)}, updated_at = NOW()
        WHERE id = ${moduleId}
        RETURNING id, module, view, facet_templates_en
      `
    : await sql`
        UPDATE cic_config_modules
        SET facet_templates = ${sql.json(nextTemplates)}, updated_at = NOW()
        WHERE id = ${moduleId}
        RETURNING id, module, view, facet_templates
      `;

  await writeAuditEvent(principal, {
    action: AUDIT_ACTIONS.SEO_CONFIG_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.SEO_CONFIG,
    entityId: String(moduleId),
    entityTitle: `${before.module ?? 'module'}/${before.view ?? 'view'} [${value.templateKey}]`,
    module: 'function_seo',
    workspace: value.locale,
    locale: value.locale,
    before: isEn ? before.facet_templates_en : before.facet_templates,
    after,
    result: 'success',
    resultMessage: `Cập nhật mẫu SEO (${value.templateKey}) cho module ${before.module}/${before.view} (${value.locale.toUpperCase()})`,
  });

  revalidateModuleRoutes(before.module, before.view);
  return { ok: true };
}

export async function saveRedirect(input: RedirectInput): Promise<SaveRedirectResult> {
  const principal = await requirePermission('function_seo', 'edit');

  let value: RedirectInput;
  try {
    value = redirectInputSchema.parse(input);
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: err.issues[0]?.message || 'Dữ liệu chuyển hướng không hợp lệ.',
      };
    }
    throw err;
  }

  const sql = getPostgresClient();
  const sourceNormalized = normalizeRedirectPath(value.sourcePath);
  const targetNormalized = normalizeRedirectPath(value.targetPath);

  if (sourceNormalized === targetNormalized) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Đường dẫn nguồn và đích không được giống nhau.',
    };
  }

  // Check duplicate sourcePath using normalized comparison (trailing slash & case insensitive)
  const existingRows = await sql<{ id: number; source_path: string }[]>`
    SELECT id, source_path
    FROM cic_redirects
    ${value.id ? sql`WHERE id != ${value.id}` : sql``}
  `;

  if (existingRows.some((r) => normalizeRedirectPath(r.source_path) === sourceNormalized)) {
    return {
      ok: false,
      code: 'CONFLICT',
      error: 'Đường dẫn nguồn đã tồn tại trong danh sách chuyển hướng.',
    };
  }

  // Loop detection across active redirects
  const allActive = await sql<{ id: number; source: string; target: string }[]>`
    SELECT id, source_path AS source, target_path AS target
    FROM cic_redirects
    WHERE is_active = true ${value.id ? sql`AND id != ${value.id}` : sql``}
  `;

  const redirectMap = new Map<string, string>();
  for (const r of allActive) {
    redirectMap.set(normalizeRedirectPath(r.source), normalizeRedirectPath(r.target));
  }
  if (value.isActive) {
    redirectMap.set(sourceNormalized, targetNormalized);
  }

  let current: string | undefined = targetNormalized;
  const visited = new Set<string>();
  let hops = 0;

  while (current && hops < 25) {
    if (current === sourceNormalized) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: `Phát hiện vòng lặp chuyển hướng: ${value.sourcePath} -> ... -> ${current}`,
      };
    }
    if (visited.has(current)) {
      break;
    }
    visited.add(current);
    current = redirectMap.get(current);
    hops++;
  }

  const cleanSource = value.sourcePath.trim();
  const cleanTarget = value.targetPath.trim();

  try {
    if (value.id) {
      const [before] = await sql`SELECT * FROM cic_redirects WHERE id = ${value.id} LIMIT 1`;
      if (!before) {
        return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy bản ghi redirect.' };
      }

      const [after] = await sql`
        UPDATE cic_redirects
        SET
          source_path = ${cleanSource},
          target_path = ${cleanTarget},
          status_code = ${value.statusCode},
          source = ${value.source || 'Thủ công'},
          is_active = ${value.isActive},
          note = ${value.note || null},
          updated_at = NOW()
        WHERE id = ${value.id}
        RETURNING *
      `;

      invalidateRedirectCache();

      await writeAuditEvent(principal, {
        action: AUDIT_ACTIONS.REDIRECT_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.REDIRECT,
        entityId: String(value.id),
        entityTitle: `${cleanSource} -> ${cleanTarget}`,
        module: 'function_seo',
        workspace: 'global',
        before,
        after,
        result: 'success',
        resultMessage: `Cập nhật quy tắc chuyển hướng ${cleanSource} -> ${cleanTarget} (${value.statusCode})`,
      });

      revalidatePath('/cms/function-seo');
      return { ok: true, id: Number(value.id) };
    } else {
      const [inserted] = await sql`
        INSERT INTO cic_redirects (source_path, target_path, status_code, source, is_active, note)
        VALUES (
          ${cleanSource},
          ${cleanTarget},
          ${value.statusCode},
          ${value.source || 'Thủ công'},
          ${value.isActive},
          ${value.note || null}
        )
        RETURNING *
      `;

      invalidateRedirectCache();

      await writeAuditEvent(principal, {
        action: AUDIT_ACTIONS.REDIRECT_CREATED,
        entityType: AUDIT_ENTITY_TYPES.REDIRECT,
        entityId: String(inserted.id),
        entityTitle: `${cleanSource} -> ${cleanTarget}`,
        module: 'function_seo',
        workspace: 'global',
        after: inserted,
        result: 'success',
        resultMessage: `Tạo quy tắc chuyển hướng mới ${cleanSource} -> ${cleanTarget} (${value.statusCode})`,
      });

      revalidatePath('/cms/function-seo');
      return { ok: true, id: Number(inserted.id) };
    }
  } catch (err: unknown) {
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === '23505') {
      return {
        ok: false,
        code: 'CONFLICT',
        error: 'Đường dẫn nguồn đã tồn tại trong danh sách chuyển hướng.',
      };
    }
    throw err;
  }
}

export async function toggleRedirect(id: number, active: boolean) {
  const principal = await requirePermission('function_seo', 'edit');
  const sql = getPostgresClient();

  const [before] = await sql`SELECT * FROM cic_redirects WHERE id = ${id} LIMIT 1`;
  if (!before) throw new Error('Không tìm thấy redirect.');

  const [after] = await sql`
    UPDATE cic_redirects
    SET is_active = ${active}, updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;

  invalidateRedirectCache();

  await writeAuditEvent(principal, {
    action: AUDIT_ACTIONS.REDIRECT_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.REDIRECT,
    entityId: String(id),
    entityTitle: `${before.source_path} -> ${before.target_path}`,
    module: 'function_seo',
    workspace: 'global',
    before,
    after,
    result: 'success',
    resultMessage: `Đổi trạng thái redirect sang ${active ? 'hoạt động' : 'tạm tắt'}`,
  });

  revalidatePath('/cms/function-seo');
  return { ok: true };
}

export async function deleteRedirect(id: number) {
  const principal = await requirePermission('function_seo', 'edit');
  const sql = getPostgresClient();

  const [before] = await sql`SELECT * FROM cic_redirects WHERE id = ${id} LIMIT 1`;
  if (!before) throw new Error('Không tìm thấy redirect.');

  await sql`DELETE FROM cic_redirects WHERE id = ${id}`;

  invalidateRedirectCache();

  await writeAuditEvent(principal, {
    action: AUDIT_ACTIONS.REDIRECT_DELETED,
    entityType: AUDIT_ENTITY_TYPES.REDIRECT,
    entityId: String(id),
    entityTitle: `${before.source_path} -> ${before.target_path}`,
    module: 'function_seo',
    workspace: 'global',
    before,
    result: 'success',
    resultMessage: `Xóa quy tắc chuyển hướng ${before.source_path} -> ${before.target_path}`,
  });

  revalidatePath('/cms/function-seo');
  return { ok: true };
}
