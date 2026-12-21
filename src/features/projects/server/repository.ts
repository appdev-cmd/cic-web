import 'server-only';

import type { Sql } from 'postgres';
import { withTransaction } from '@/server/db/postgres';
import type { ProjectInput } from '../schemas/projectInput';
import type { CmsPrincipal } from '@/server/auth/guards';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { moveProjectToTrash } from '@/features/trash/server/adapters/project';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { FEATURED_CONTENT_LIMITS } from '@/cms/modules/featuredContentPolicy';
import { enforceFeaturedSlotCapacity } from '@/server/cms/featured-slots';

export type ProjectRelations = { productIds: number[]; serviceIds: number[] };

const nullIfEmpty = (val?: string | null) => {
  const trimmed = (val ?? '').trim();
  return trimmed ? trimmed : null;
};

function toProjectRow(sql: Sql, input: ProjectInput, legacyUserId: number, creating: boolean) {
  const row: Record<string, unknown> = {
    ...input,
    technologies: sql.array(input.technologies ?? [], 1009),
    content: input.content ? sanitizeHtmlContent(input.content) : input.content,
    layout_mode: input.layout_mode ?? 'classic',
    layout_config: nullIfEmpty(input.layout_config),
    layout_config_en: nullIfEmpty(input.layout_config_en),
    title_en: nullIfEmpty(input.title_en),
    alias_en: nullIfEmpty(input.alias_en),
    tagline_en: nullIfEmpty(input.tagline_en),
    summary_en: nullIfEmpty(input.summary_en),
    content_en: input.content_en?.trim() ? sanitizeHtmlContent(input.content_en) : null,
    sector_en: nullIfEmpty(input.sector_en),
    solution_en: nullIfEmpty(input.solution_en),
    location_en: nullIfEmpty(input.location_en),
    seo_title_en: nullIfEmpty(input.seo_title_en),
    seo_keyword_en: nullIfEmpty(input.seo_keyword_en),
    seo_description_en: nullIfEmpty(input.seo_description_en),
    updated_by: legacyUserId,
    updated_time: new Date(),
  };
  if (creating) row.created_by = legacyUserId;
  return row;
}

async function validateRelations(sql: Sql, relations: ProjectRelations) {
  const productIds = [...new Set(relations.productIds)];
  const serviceIds = [...new Set(relations.serviceIds)];
  if (productIds.some((id) => !Number.isSafeInteger(id) || id <= 0) || serviceIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) throw new Error('Invalid project relation identifier.');
  if (productIds.length) {
    const rows = await sql`SELECT id FROM cic_products WHERE id IN ${sql(productIds)}`;
    if (rows.length !== productIds.length) throw new Error('One or more related products do not exist.');
  }
  if (serviceIds.length) {
    const rows = await sql`SELECT id FROM cic_services WHERE id IN ${sql(serviceIds)}`;
    if (rows.length !== serviceIds.length) throw new Error('One or more related services do not exist.');
  }
  return { productIds, serviceIds };
}

async function syncRelations(sql: Sql, projectId: number, relations: ProjectRelations) {
  const { productIds, serviceIds } = await validateRelations(sql, relations);
  await sql`DELETE FROM cic_projects_products_rel WHERE project_id = ${projectId}`;
  await sql`DELETE FROM cic_projects_services_rel WHERE project_id = ${projectId}`;
  for (const [ordering, productId] of productIds.entries()) await sql`INSERT INTO cic_projects_products_rel (project_id, product_id, ordering) VALUES (${projectId}, ${productId}, ${ordering})`;
  for (const [ordering, serviceId] of serviceIds.entries()) await sql`INSERT INTO cic_projects_services_rel (project_id, service_id, ordering) VALUES (${projectId}, ${serviceId}, ${ordering})`;
}

export async function createProject(input: ProjectInput, relations: ProjectRelations, legacyUserId: number) {
  return withTransaction(async (sql) => {
    const effectiveOrdering = input.is_featured
      ? await enforceFeaturedSlotCapacity(sql, {
          table: 'cic_projects',
          featuredColumn: 'is_featured',
          maxSlots: FEATURED_CONTENT_LIMITS.project,
          requestedOrdering: input.ordering,
        })
      : input.ordering;
    const [row] = await sql`INSERT INTO cic_projects ${sql(toProjectRow(sql, { ...input, ordering: effectiveOrdering }, legacyUserId, true))} RETURNING id`;
    const id = Number(row?.id);
    if (!Number.isSafeInteger(id)) throw new Error('Unable to create project.');
    await syncRelations(sql, id, relations);
    return { id: String(id) };
  });
}

export async function updateProject(id: number, input: ProjectInput, relations: ProjectRelations, legacyUserId: number) {
  return withTransaction(async (sql) => {
    const effectiveOrdering = input.is_featured
      ? await enforceFeaturedSlotCapacity(sql, {
          table: 'cic_projects',
          featuredColumn: 'is_featured',
          maxSlots: FEATURED_CONTENT_LIMITS.project,
          currentId: id,
          requestedOrdering: input.ordering,
        })
      : input.ordering;
    const [row] = await sql`UPDATE cic_projects SET ${sql(toProjectRow(sql, { ...input, ordering: effectiveOrdering }, legacyUserId, false))} WHERE id = ${id} RETURNING id`;
    if (!row) throw new Error('Project not found.');
    await syncRelations(sql, id, relations);
    return { id: String(id) };
  });
}

export async function deleteProject(id: number, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const moved = await moveProjectToTrash(sql, id, actor.legacyUserId);
    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.PROJECT_TRASHED,
      entityType: AUDIT_ENTITY_TYPES.PROJECT,
      entityId: String(id),
      entityTitle: moved.title,
      module: 'projects',
      workspace: 'vi',
      result: 'success',
      before: { publishedSourceRemoved: true },
      after: { trashId: moved.trashId, state: 'trashed' },
    }, sql);
    return moved;
  });
}

export async function deleteProjects(ids: number[], actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const results: Array<{ trashId: string; title: string }> = [];
    for (const id of ids) {
      const moved = await moveProjectToTrash(sql, id, actor.legacyUserId);
      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.PROJECT_TRASHED, entityType: AUDIT_ENTITY_TYPES.PROJECT,
        entityId: String(id), entityTitle: moved.title, module: 'projects', workspace: 'vi', result: 'success',
        before: { publishedSourceRemoved: true }, after: { trashId: moved.trashId, state: 'trashed' },
      }, sql);
      results.push(moved);
    }
    return results;
  });
}

export async function updateProjects(ids: number[], patch: { published?: boolean; is_featured?: boolean }, legacyUserId: number) {
  if (!ids.length) return;
  return withTransaction(async (sql) => {
    if (patch.is_featured) {
      await enforceFeaturedSlotCapacity(sql, {
        table: 'cic_projects',
        featuredColumn: 'is_featured',
        maxSlots: FEATURED_CONTENT_LIMITS.project,
        excludeIds: ids,
        incomingCount: ids.length,
        requestedOrdering: 1,
      });
    }
    const rows = await sql`UPDATE cic_projects SET ${sql({ ...patch, updated_by: legacyUserId, updated_time: new Date() })} WHERE id IN ${sql(ids)} RETURNING id`;
    if (rows.length !== new Set(ids).size) throw new Error('One or more projects no longer exist.');
  });
}
