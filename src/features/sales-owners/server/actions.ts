'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requirePermission } from '@/server/auth/guards';
import { salesOwnerIdSchema, salesOwnerInputSchema, salesOwnerLocaleSchema } from '../schemas/salesOwnerInput';
import { getCmsSalesOwners } from './queries';
import { saveSalesOwner, setSalesOwnersPublished, trashSalesOwner } from './repository';

const refresh = () => {
  revalidatePath('/cms/product-settings/sales-staff');
  revalidatePath('/products');
  revalidatePath('/products/[slug]', 'page');
};

export async function refreshSalesOwnersAction(locale: unknown) {
  await requirePermission('product_settings', 'view');
  return getCmsSalesOwners(salesOwnerLocaleSchema.parse(locale));
}

export async function saveSalesOwnerAction(locale: unknown, id: unknown, payload: unknown) {
  const actor = await requirePermission('product_settings', id ? 'edit' : 'create');
  const result = await saveSalesOwner(
    salesOwnerLocaleSchema.parse(locale),
    id ? salesOwnerIdSchema.parse(id) : null,
    salesOwnerInputSchema.parse(payload),
    actor
  );
  refresh();
  return result;
}

export async function bulkSetSalesOwnersPublishedAction(locale: unknown, ids: unknown, published: unknown) {
  const actor = await requirePermission('product_settings', 'edit');
  await setSalesOwnersPublished(
    salesOwnerLocaleSchema.parse(locale),
    [...new Set(z.array(salesOwnerIdSchema).min(1).max(100).parse(ids))],
    z.boolean().parse(published),
    actor
  );
  refresh();
}

export async function trashSalesOwnerAction(locale: unknown, id: unknown) {
  const actor = await requirePermission('product_settings', 'delete');
  const result = await trashSalesOwner(
    salesOwnerLocaleSchema.parse(locale),
    salesOwnerIdSchema.parse(id),
    actor
  );
  refresh();
  return result;
}
