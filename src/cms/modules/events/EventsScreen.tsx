'use client';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import type { getCmsEvents } from '@/features/events/server/cms-queries';
import { EventsManager } from './EventsManager';

type Data = Awaited<ReturnType<typeof getCmsEvents>>;

export function EventsScreen({
  data,
  capabilities,
}: {
  data: Partial<Record<'vi' | 'en', Data>>;
  capabilities: { create: boolean; edit: boolean; delete: boolean };
}) {
  const locale = useCmsWorkspaceLocale();
  const current = data[locale] ?? data.vi ?? data.en!;

  return (
    <EventsManager
      key={locale}
      workspaceLocale={locale}
      data={current}
      capabilities={capabilities}
    />
  );
}
