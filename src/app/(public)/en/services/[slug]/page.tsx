import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { ServiceDetailSkeleton } from '@/shared/components/skeletons/ServiceDetailSkeleton';
import {
  buildServiceDomainHref,
  findServiceDomainBySlug,
  getServiceDomainSlug,
  resolveServiceDomainKey,
} from '@/features/services/domain/serviceCatalogContract';
import {
  getPublishedServiceBySlug,
  getPublishedServiceProducts,
  listPublishedServices,
} from '@/features/services/server/queries';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { resolveRedirect } from '@/features/function-seo/server/queries';
import { BreadcrumbJsonLd, ServiceJsonLd } from '@/features/seo/components';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';
import { mapServiceViewModelToDetail } from '@/web/features/services/serviceViewMapper';
import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const service = await getPublishedServiceBySlug(slug, 'en');
  if (!service) {
    const pageConfig = await getPublicServicesPageConfig('en');
    const domain = findServiceDomainBySlug(pageConfig.domains, slug);
    if (!domain) {
      const rule = await resolveRedirect(`/en/services/${slug}`);
      if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
        return {};
      }
      notFound();
    }
    return detailMetadata(
      cleanSeoTitle(`${domain.labelEn} | CIC Services`),
      domain.descriptionEn || `Explore CIC consulting services in ${domain.labelEn}.`,
      `/en/services/${domain.slugEn}`,
      {
        locale: 'en',
        image: domain.image,
        imageAlt: domain.labelEn,
        alternatePaths: {
          vi: `/services/${domain.slugVi}`,
          en: `/en/services/${domain.slugEn}`,
        },
      },
    );
  }
  const slugVi = service.slugVi || service.slug || slug;
  const slugEn = service.slugEn || service.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'services',
    viewKey: 'home',
    templateKey: 'detail',
    locale: 'en',
    itemSeoTitle: service.seoTitle,
    itemSeoDescription: service.seoDescription,
    itemSeoKeywords: service.seoKeywords,
    fallbackTitle: service.title,
    fallbackDescription:
      service.summary || `Discover professional ${service.title} services provided by CIC Technology.`,
    tokens: { itemName: service.title },
  });
  return {
    ...detailMetadata(
      cleanSeoTitle(resolved.title),
      resolved.description,
      `/en/services/${slugEn}`,
      {
        locale: 'en',
        image: service.image,
        imageAlt: service.title,
        noIndex: resolved.noIndex,
        alternatePaths: {
          vi: `/services/${slugVi}`,
          en: `/en/services/${slugEn}`,
        },
      },
    ),
    keywords: resolved.keywords,
  };
}

export default async function EnServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const service = await getPublishedServiceBySlug(slug, 'en');
  if (!service) {
    const [pageConfig, all] = await Promise.all([
      getPublicServicesPageConfig('en'),
      listPublishedServices('en'),
    ]);
    const domain = findServiceDomainBySlug(pageConfig.domains, slug);
    if (domain) {
      const canonicalSlug = getServiceDomainSlug(domain, 'en');
      if (slug.toLowerCase() !== canonicalSlug.toLowerCase()) {
        redirect(buildServiceDomainHref(domain, 'en'));
      }
      const domainServices = all.filter(
        (item) =>
          resolveServiceDomainKey(
            { categoryKey: item.domain, slug: item.slug, title: item.title, tags: item.tags },
            pageConfig.domains,
          ) === domain.key,
      );
      return (
        <>
          <BreadcrumbJsonLd
            items={[
              { name: 'Home', url: '/en' },
              { name: 'Services', url: '/en/services' },
              { name: domain.labelEn },
            ]}
          />
          <ServicesRuntimeView
            services={domainServices.map((item) => mapServiceViewModelToDetail(item, 'en'))}
            products={[]}
            pageConfig={pageConfig}
            activeDomain={domain}
          />
        </>
      );
    }

    const rule = await resolveRedirect(`/en/services/${slug}`);
    if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
      if (rule.statusCode === 301 || rule.statusCode === 308) {
        permanentRedirect(rule.targetPath);
      }
      redirect(rule.targetPath);
    }
    notFound();
  }

  const canonicalSlug = service.slugEn || service.slug;
  if (canonicalSlug && slug.toLowerCase() !== canonicalSlug.toLowerCase()) {
    redirect(`/en/services/${canonicalSlug}`);
  }

  return (
    <Suspense fallback={<ServiceDetailSkeleton locale="en" />}>
      <EnServiceDetailContent service={service} />
    </Suspense>
  );
}

async function EnServiceDetailContent({
  service,
}: {
  service: NonNullable<Awaited<ReturnType<typeof getPublishedServiceBySlug>>>;
}) {
  const [all, products, pageConfig] = await Promise.all([
    listPublishedServices('en'),
    getPublishedServiceProducts('en', service.relatedProductIds),
    getPublicServicesPageConfig('en'),
  ]);

  return (
    <>
      <ServiceJsonLd
        name={service.title}
        description={service.summary}
        image={service.image}
        url={`/en/services/${service.slug}`}
        author={service.author}
        locale="en"
        landingConfig={service.landingConfig}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Services', url: '/en/services' },
          { name: service.title },
        ]}
      />
      <ServicesRuntimeView
        services={[
          mapServiceViewModelToDetail(service, 'en'),
          ...all.filter((item) => item.id !== service.id).map((item) => mapServiceViewModelToDetail(item, 'en')),
        ]}
        products={products}
        pageConfig={pageConfig}
        initialServiceId={service.id}
      />
    </>
  );
}
