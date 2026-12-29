'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requirePermission } from '@/server/auth/guards';
import { serviceIdSchema, serviceInputSchema, serviceLocaleSchema } from '../schemas/serviceInput';
import { saveService, setServicesPublished, trashService } from './repository';
import { saveServicesPageConfig } from './pageConfig';
import { getPostgresClient } from '@/server/db/postgres';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';

const refresh = () => {
  revalidatePath('/cms/services');
  revalidatePath('/services');
  revalidatePath('/services/[slug]', 'page');
  revalidatePath('/en/services');
  revalidatePath('/en/services/[slug]', 'page');
  revalidatePath('/');
  revalidatePath('/en');
};

export async function saveServicesUnifiedOrderAction(payload: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  nonFeaturedChanged?: boolean;
}) {
  await requirePermission('services', 'edit');
  const sql = getPostgresClient();
  const pinnedNums = (payload.pinnedIds ?? [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 4);
  const pinnedOrders = pinnedNums.map((_, idx) => idx + 1);

  await sql.unsafe(
    `UPDATE cic_services
     SET ordering = 50
     WHERE coalesce(ordering, 0) >= 1 AND coalesce(ordering, 0) <= 4
       AND NOT (id = ANY($1::int[]))`,
    [pinnedNums]
  );

  if (pinnedNums.length > 0) {
    await sql.unsafe(
      `UPDATE cic_services AS s
       SET ordering = u.ord
       FROM unnest($1::int[], $2::int[]) AS u(id, ord)
       WHERE s.id = u.id`,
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
        `UPDATE cic_services AS s
         SET ordering = u.ord
         FROM unnest($1::int[], $2::int[]) AS u(id, ord)
         WHERE s.id = u.id`,
        [normalNums, normalOrders]
      );
    }
  }

  refresh();
  return { ok: true };
}

export async function saveServiceAction(locale: unknown, id: unknown, payload: unknown) {
  const actor = await requirePermission('services', id ? 'edit' : 'create');
  const parsedLocale = serviceLocaleSchema.parse(locale);
  const parsedInput = serviceInputSchema.parse(payload);
  const result = await saveService(
    parsedLocale,
    id ? serviceIdSchema.parse(id) : null,
    parsedInput,
    actor
  );
  await assignUncategorizedMediaToFolder(
    [
      parsedInput.image,
      parsedInput.content,
      parsedInput.content_en,
      parsedInput.landingConfig ?? '',
      parsedInput.landingConfigEn ?? '',
    ],
    'services',
    parsedLocale
  );
  refresh();
  return result;
}

export async function setServicesPublishedAction(locale: unknown, ids: unknown, published: unknown) {
  const actor = await requirePermission('services', 'edit');
  await setServicesPublished(
    serviceLocaleSchema.parse(locale),
    z.array(serviceIdSchema).min(1).max(100).parse(ids),
    z.boolean().parse(published),
    actor
  );
  refresh();
}

export async function trashServiceAction(locale: unknown, id: unknown) {
  const actor = await requirePermission('services', 'delete');
  const result = await trashService(
    serviceLocaleSchema.parse(locale),
    serviceIdSchema.parse(id),
    actor
  );
  refresh();
  return result;
}

export async function trashServicesAction(locale: unknown, ids: unknown) {
  const actor = await requirePermission('services', 'delete');
  const parsedLocale = serviceLocaleSchema.parse(locale);
  const parsedIds = z.array(serviceIdSchema).min(1).max(100).parse(ids);
  const results = [];
  for (const id of parsedIds) {
    results.push(await trashService(parsedLocale, id, actor));
  }
  refresh();
  return results;
}

export async function saveServicesPageConfigAction(payload: unknown) {
  const actor = await requirePermission('services', 'edit');
  const config = await saveServicesPageConfig(payload, actor);
  refresh();
  revalidatePath('/cms/cta');
  revalidatePath('/cms/forms');
  return { ok: true, config };
}
