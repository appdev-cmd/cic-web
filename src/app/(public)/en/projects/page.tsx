import type { Metadata } from 'next';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { ProjectsRuntimeView } from '@/web/features/projects/ProjectsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'projects',
    viewKey: 'home',
    locale: 'en',
    fallbackTitle: 'Key Case Studies & Engineering Projects',
    fallbackDescription: 'Explore landmark structural, infrastructure, and BIM engineering projects powered by CIC Technology solutions.',
    path: BILINGUAL_ROUTE_PAIRS.projects.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.projects,
  });
}

export default async function EnProjectsPage() {
  const projects = await listPublishedProjects('en');
  return <ProjectsRuntimeView projects={projects} />;
}
