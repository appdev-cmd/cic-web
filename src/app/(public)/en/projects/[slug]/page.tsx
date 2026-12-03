import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedProjectBySlug } from '@/features/projects/server/queries';
import { ProjectDetailRuntimeView } from '@/web/features/projects/ProjectDetailRuntimeView';
import { ArticleJsonLd, BreadcrumbJsonLd } from '@/features/seo/components';
import { detailMetadata } from '@/lib/seo/detailMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const project = await getPublishedProjectBySlug(slug, 'en');
  if (!project) return { title: 'Project Not Found' };
  const canonicalSlug = project.slug || slug;

  return {
    ...detailMetadata(
      project.seoTitle || project.title,
      project.seoDescription || project.summary,
      `/en/projects/${canonicalSlug}`,
      {
        locale: 'en',
        type: 'article',
        image: project.image,
        imageAlt: project.title,
        alternatePaths: {
          vi: `/projects/${canonicalSlug}`,
          en: `/en/projects/${canonicalSlug}`,
        },
      },
    ),
    keywords: project.seoKeyword || undefined,
  };
}

export default async function EnProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const project = await getPublishedProjectBySlug(slug, 'en');
  if (!project) notFound();
  const canonicalSlug = project.slug || slug;

  return (
    <>
      <ArticleJsonLd
        headline={project.title}
        description={project.summary}
        image={project.image}
        url={`/en/projects/${canonicalSlug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Projects', url: '/en/projects' },
          { name: project.title },
        ]}
      />
      <ProjectDetailRuntimeView project={project} />
    </>
  );
}
