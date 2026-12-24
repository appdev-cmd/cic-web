'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/server/auth/guards';
import type { ContactPageConfigBilingual } from '../domain/contactPageConfig';
import { saveContactPageConfig } from './pageConfig';

export async function saveContactPageConfigAction(
  payload: unknown,
): Promise<{ ok: true; config: ContactPageConfigBilingual }> {
  const actor = await requirePermission('settings', 'edit');
  const config = await saveContactPageConfig(payload, actor);
  revalidatePath('/');
  revalidatePath('/en');
  revalidatePath('/contact');
  revalidatePath('/en/contact');
  revalidatePath('/cms/forms');
  revalidatePath('/cms/settings');
  return { ok: true, config };
}
