import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedProjectBySlug } from '@/features/projects/server/queries';
import { ProjectDetailRuntimeView } from '@/web/features/projects/ProjectDetailRuntimeView';
import { ArticleJsonLd, BreadcrumbJsonLd } from '@/features/seo/components';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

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
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'projects',
    viewKey: 'home',
    templateKey: 'detail',
    locale: 'en',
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
      `/en/projects/${canonicalSlug}`,
      {
        locale: 'en',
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
