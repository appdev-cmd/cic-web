import type { Metadata } from 'next';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { ProjectsRuntimeView } from '@/web/features/projects/ProjectsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Key Case Studies & Engineering Projects',
  description: 'Explore landmark structural, infrastructure, and BIM engineering projects powered by CIC Technology solutions.',
  path: BILINGUAL_ROUTE_PAIRS.projects.en,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.projects,
});

export default async function EnProjectsPage() {
  const projects = await listPublishedProjects('en');
  return <ProjectsRuntimeView projects={projects} />;
}
