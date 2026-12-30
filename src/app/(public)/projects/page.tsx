import { Suspense } from 'react';
import { ProjectsCatalogSkeleton } from '@/shared/components/skeletons/ProjectsCatalogSkeleton';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { ProjectsRuntimeView } from '@/web/features/projects/ProjectsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseProjectUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'projects',
    viewKey: 'home',
    locale: 'vi',
    fallbackTitle: 'Dự Án Thực Tế',
    fallbackDescription:
      'Minh chứng năng lực triển khai thực tế của CIC Technology qua hàng loạt công trình trọng điểm quốc gia.',
    path: BILINGUAL_ROUTE_PAIRS.projects.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.projects,
  });
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [projects, rawParams] = await Promise.all([listPublishedProjects(), searchParams]);
  const initialFilters = parseProjectUrlFilters(rawParams);
  return (
    <Suspense fallback={<ProjectsCatalogSkeleton locale="vi" />}>
      <ProjectsRuntimeView projects={projects} initialFilters={initialFilters} />
    </Suspense>
  );
}
