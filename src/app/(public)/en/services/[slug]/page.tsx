import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getPublishedServiceBySlug, getPublishedServiceProducts, listPublishedServices } from '@/features/services/server/queries';
import { resolveRedirect } from '@/features/function-seo/server/queries';
import { BreadcrumbJsonLd, ServiceJsonLd } from '@/features/seo/components';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';

export const dynamic = 'force-dynamic';

const view = (s: NonNullable<Awaited<ReturnType<typeof getPublishedServiceBySlug>>>) => ({
  id: s.id,
  slug: s.slug,
  title: s.title,
  tagline: s.summary,
  shortDesc: s.summary,
  category: 'CIC Consulting Services',
  image: s.image,
  htmlContent: s.content,
  relatedProductIds: s.relatedProductIds,
});

import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { detailMetadata } from '@/lib/seo/detailMetadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const service = await getPublishedServiceBySlug(slug, 'en');
  if (!service) return {};
  const rawTitle = service.seoTitle || service.title;
  const canonicalSlug = service.slug || slug;
  return {
    ...detailMetadata(
      cleanSeoTitle(rawTitle),
      service.seoDescription || service.summary || `Discover professional ${service.title} services provided by CIC Technology.`,
      `/en/services/${canonicalSlug}`,
      {
        locale: 'en',
        image: service.image,
        imageAlt: service.title,
        alternatePaths: {
          vi: `/services/${canonicalSlug}`,
          en: `/en/services/${canonicalSlug}`,
        },
      },
    ),
    keywords: service.seoKeywords,
  };
}

export default async function EnServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const service = await getPublishedServiceBySlug(slug, 'en');
  if (!service) {
    const rule = await resolveRedirect(`/en/services/${slug}`);
    if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
      if (rule.statusCode === 301 || rule.statusCode === 308) {
        permanentRedirect(rule.targetPath);
      }
      redirect(rule.targetPath);
    }
    notFound();
  }

  const [all, products] = await Promise.all([
    listPublishedServices('en'),
    getPublishedServiceProducts('en', service.relatedProductIds),
  ]);

  return (
    <>
      <ServiceJsonLd name={service.title} description={service.summary} image={service.image} url={`/en/services/${service.slug}`} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Services', url: '/en/services' },
          { name: service.title },
        ]}
      />
      <ServicesRuntimeView
        services={[view(service), ...all.filter((item) => item.id !== service.id).map(view)]}
        products={products}
        initialServiceId={service.id}
      />
    </>
  );
}
