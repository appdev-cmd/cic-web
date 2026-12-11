import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getPublishedServiceBySlug, getPublishedServiceProducts, listPublishedServices } from '@/features/services/server/queries';
import { resolveRedirect } from '@/features/function-seo/server/queries';
import { BreadcrumbJsonLd, ServiceJsonLd } from '@/features/seo/components';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';

export const dynamic = 'force-dynamic';

const view = (service: NonNullable<Awaited<ReturnType<typeof getPublishedServiceBySlug>>>) => ({
  id: service.id,
  slug: service.slug,
  title: service.title,
  tagline: service.summary,
  shortDesc: service.summary,
  category: 'Dịch vụ CIC',
  domain: service.domain,
  image: service.image,
  tags: service.tags,
  htmlContent: service.content,
  relatedProductIds: service.relatedProductIds,
});

import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  let service = await getPublishedServiceBySlug(slug, 'vi');
  if (!service && /-s\d+$/i.test(slug)) {
    service = await getPublishedServiceBySlug(slug.replace(/-s\d+$/i, ''), 'vi');
  }
  if (!service) return {};
  const canonicalSlug = service.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'services',
    viewKey: 'home',
    templateKey: 'detail',
    locale: 'vi',
    itemSeoTitle: service.seoTitle,
    itemSeoDescription: service.seoDescription,
    itemSeoKeywords: service.seoKeywords,
    fallbackTitle: service.title,
    fallbackDescription:
      service.summary || `Tìm hiểu chi tiết về dịch vụ ${service.title} được cung cấp chuyên nghiệp bởi CIC Technology.`,
    tokens: { itemName: service.title },
  });
  return {
    ...detailMetadata(
      cleanSeoTitle(resolved.title),
      resolved.description,
      `/services/${canonicalSlug}`,
      {
        locale: 'vi',
        image: service.image,
        imageAlt: service.title,
        noIndex: resolved.noIndex,
        alternatePaths: {
          vi: `/services/${canonicalSlug}`,
          en: `/en/services/${canonicalSlug}`,
        },
      },
    ),
    keywords: resolved.keywords,
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  let service = await getPublishedServiceBySlug(slug, 'vi');

  if (!service && /-s\d+$/i.test(slug)) {
    const cleanSlug = slug.replace(/-s\d+$/i, '');
    service = await getPublishedServiceBySlug(cleanSlug, 'vi');
    if (service) {
      permanentRedirect(`/services/${service.slug || cleanSlug}`);
    }
  }

  if (!service) {
    const rule = await resolveRedirect(`/services/${slug}`);
    if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
      if (rule.statusCode === 301 || rule.statusCode === 308) {
        permanentRedirect(rule.targetPath);
      }
      redirect(rule.targetPath);
    }
    notFound();
  }
  const all = await listPublishedServices('vi');
  const products = await getPublishedServiceProducts('vi', service.relatedProductIds);

  return (
    <>
      <ServiceJsonLd name={service.title} description={service.summary} image={service.image} url={`/services/${service.slug}`} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Dịch vụ', url: '/services' },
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
