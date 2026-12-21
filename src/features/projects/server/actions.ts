'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requirePermission } from '@/server/auth/guards';
import { projectInputSchema } from '../schemas/projectInput';
import { collectProjectConfigMediaUrls } from '../domain/projectLayoutContract';
import { createProject, deleteProject, deleteProjects, updateProject, updateProjects } from './repository';
import { getPostgresClient } from '@/server/db/postgres';
import { invalidateHomePageCache } from '@/features/static-pages/server/homeResolver';
import { invalidateCmsProjectsCache } from './cms-queries';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';

const relationsSchema = z.object({ products_related: z.array(z.coerce.number().int().positive()).default([]), services_related: z.array(z.coerce.number().int().positive()).default([]) });
const idSchema = z.coerce.number().int().positive();

function parsePayload(payload: unknown) {
  const input = projectInputSchema.parse(payload);
  const relations = relationsSchema.parse(payload);
  return { input, relations: { productIds: relations.products_related, serviceIds: relations.services_related } };
}

function refreshProjects() {
  invalidateHomePageCache();
  invalidateCmsProjectsCache();
  revalidatePath('/projects');
  revalidatePath('/projects/[slug]', 'page');
  revalidatePath('/en/projects');
  revalidatePath('/en/projects/[slug]', 'page');
  revalidatePath('/cms');
  revalidatePath('/cms/projects');
  revalidatePath('/');
  revalidatePath('/en');
}

export async function saveProjectsUnifiedOrderAction(payload: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  nonFeaturedChanged?: boolean;
}) {
  await requirePermission('projects', 'edit');
  const sql = getPostgresClient();
  const pinnedNums = (payload.pinnedIds ?? [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 4);
  const pinnedOrders = pinnedNums.map((_, idx) => idx + 1);

  await sql.unsafe(
    `UPDATE cic_projects
     SET is_featured = false,
         ordering = CASE WHEN coalesce(ordering, 0) < 50 THEN 50 ELSE ordering END
     WHERE (is_featured = true OR (coalesce(ordering, 0) >= 1 AND coalesce(ordering, 0) <= 4))
       AND NOT (id = ANY($1::int[]))`,
    [pinnedNums]
  );

  if (pinnedNums.length > 0) {
    await sql.unsafe(
      `UPDATE cic_projects AS p
       SET is_featured = true,
           ordering = u.ord
       FROM unnest($1::int[], $2::int[]) AS u(id, ord)
       WHERE p.id = u.id`,
      [pinnedNums, pinnedOrders]
    );
  }

  if (payload.nonFeaturedChanged && Array.isArray(payload.nonFeaturedIds)) {
    const normalNums = payload.nonFeaturedIds
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0 && !pinnedNums.includes(n));
    const normalOrders = normalNums.map((_, idx) => 100 + idx);
    if (normalNums.length > 0) {
      await sql.unsafe(
        `UPDATE cic_projects AS p
         SET is_featured = false,
             ordering = u.ord
         FROM unnest($1::int[], $2::int[]) AS u(id, ord)
         WHERE p.id = u.id`,
        [normalNums, normalOrders]
      );
    }
  }

  refreshProjects();
  return { ok: true };
}

export async function createProjectAction(payload: unknown) {
  const user = await requirePermission('projects', 'create');
  const { input, relations } = parsePayload(payload);
  const result = await createProject(input, relations, user.legacyUserId);
  await assignUncategorizedMediaToFolder(
    [
      input.image,
      input.content,
      input.content_en,
      ...collectProjectConfigMediaUrls(input.layout_config),
      ...collectProjectConfigMediaUrls(input.layout_config_en),
    ],
    'projects',
    'vi'
  );
  refreshProjects();
  return result;
}

export async function updateProjectAction(id: string, payload: unknown) {
  const user = await requirePermission('projects', 'edit');
  const { input, relations } = parsePayload(payload);
  const result = await updateProject(idSchema.parse(id), input, relations, user.legacyUserId);
  await assignUncategorizedMediaToFolder(
    [
      input.image,
      input.content,
      input.content_en,
      ...collectProjectConfigMediaUrls(input.layout_config),
      ...collectProjectConfigMediaUrls(input.layout_config_en),
    ],
    'projects',
    'vi'
  );
  refreshProjects();
  return result;
}

export async function deleteProjectAction(id: string) {
  const user = await requirePermission('projects', 'delete');
  await deleteProject(idSchema.parse(id), user);
  refreshProjects();
}

export async function bulkUpdateProjectsAction(ids: string[], patch: { published?: boolean; is_featured?: boolean }) {
  const user = await requirePermission('projects', 'edit');
  const safePatch = z.object({ published: z.boolean().optional(), is_featured: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0).parse(patch);
  const parsedIds = z.array(idSchema).min(1).max(100).parse(ids);
  await updateProjects(parsedIds, safePatch, user.legacyUserId);
  refreshProjects();
}

export async function bulkDeleteProjectsAction(ids: string[]) {
  const user = await requirePermission('projects', 'delete');
  const parsedIds = z.array(idSchema).min(1).max(100).parse(ids);
  await deleteProjects([...new Set(parsedIds)], user);
  refreshProjects();
}
