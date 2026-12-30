import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProjectsCatalogSkeleton } from '@/shared/components/skeletons/ProjectsCatalogSkeleton';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { ProjectsRuntimeView } from '@/web/features/projects/ProjectsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseProjectUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';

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

export default async function EnProjectsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [projects, rawParams] = await Promise.all([listPublishedProjects('en'), searchParams]);
  const initialFilters = parseProjectUrlFilters(rawParams);
  return (
    <Suspense fallback={<ProjectsCatalogSkeleton locale="en" />}>
      <ProjectsRuntimeView projects={projects} initialFilters={initialFilters} />
    </Suspense>
  );
}
