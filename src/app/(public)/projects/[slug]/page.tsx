import { notFound } from 'next/navigation';
import { getPublishedProjectBySlug } from '@/features/projects/server/queries';
import { ProjectDetailRuntimeView } from '@/web/features/projects/ProjectDetailRuntimeView';
import { ArticleJsonLd, BreadcrumbJsonLd } from '@/features/seo/components';
import type { Metadata } from 'next';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const project = await getPublishedProjectBySlug(slug);
  if (!project) return { title: 'Không tìm thấy dự án' };
  const canonicalSlug = project.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'projects',
    viewKey: 'home',
    templateKey: 'detail',
    locale: 'vi',
    itemSeoTitle: project.seoTitle,
    itemSeoDescription: project.seoDescription,
    itemSeoKeywords: project.seoKeyword,
    fallbackTitle: project.title,
    fallbackDescription: project.summary,
    tokens: { itemName: project.title, applicationName: project.sector },
  });

  return {
    ...detailMetadata(
      resolved.title,
      resolved.description,
      `/projects/${canonicalSlug}`,
      {
        locale: 'vi',
        type: 'article',
        image: project.image,
        imageAlt: project.title,
        noIndex: resolved.noIndex,
        alternatePaths: {
          vi: `/projects/${canonicalSlug}`,
          en: `/en/projects/${canonicalSlug}`,
        },
      },
    ),
    keywords: resolved.keywords,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const project = await getPublishedProjectBySlug(slug);
  if (!project) notFound();
  const canonicalSlug = project.slug || slug;

  return (
    <>
      <ArticleJsonLd
        headline={project.title}
        description={project.summary}
        image={project.image}
        url={`/projects/${canonicalSlug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Dự án', url: '/projects' },
          { name: project.title },
        ]}
      />
      <ProjectDetailRuntimeView project={project} />
    </>
  );
}
