import { listPublishedProjects } from '@/features/projects/server/queries';
import { ProjectsRuntimeView } from '@/web/features/projects/ProjectsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'vi',
  title: 'Dự Án Thực Tế',
  description:
    'Minh chứng năng lực triển khai thực tế của CIC Technology qua hàng loạt công trình trọng điểm quốc gia.',
  path: BILINGUAL_ROUTE_PAIRS.projects.vi,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.projects,
});

export default async function ProjectsPage() {
  const projects = await listPublishedProjects();
  return <ProjectsRuntimeView projects={projects} />;
}
