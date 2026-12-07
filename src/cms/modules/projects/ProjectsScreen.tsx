'use client';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import type { getCmsProjects } from '@/features/projects/server/cms-queries';
import { ProjectsManager } from './ProjectsManager';

type Data = Awaited<ReturnType<typeof getCmsProjects>>;

export function ProjectsScreen({
  data,
  capabilities,
}: {
  data: Partial<Record<'vi' | 'en', Data>> & { vi: Data };
  capabilities: { create: boolean; edit: boolean; delete: boolean };
}) {
  const locale = useCmsWorkspaceLocale();
  const current = data[locale] ?? data.vi;

  return (
    <ProjectsManager
      key={locale}
      workspaceLocale={locale}
      data={current}
      capabilities={capabilities}
    />
  );
}
