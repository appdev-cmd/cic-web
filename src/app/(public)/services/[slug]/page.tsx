import { Suspense } from 'react';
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  const service = await getPublishedServiceBySlug(slug, 'vi');
  if (!service && /-s\d+$/i.test(slug)) {
    const cleanService = await getPublishedServiceBySlug(slug.replace(/-s\d+$/i, ''), 'vi');
    if (cleanService) return {};
  }
  if (!service) {
    const pageConfig = await getPublicServicesPageConfig('vi');
    const domain = findServiceDomainBySlug(pageConfig.domains, slug);
    if (!domain) {
      const rule = await resolveRedirect(`/services/${slug}`);
      if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
        return {};
      }
      notFound();
    }
    return detailMetadata(
      cleanSeoTitle(`${domain.labelVi} | Dịch vụ CIC`),
      domain.descriptionVi || `Khám phá các dịch vụ thuộc lĩnh vực ${domain.labelVi} của CIC.`,
      `/services/${domain.slugVi}`,
      {
        locale: 'vi',
        image: domain.image,
        imageAlt: domain.labelVi,
        alternatePaths: {
          vi: `/services/${domain.slugVi}`,
          en: `/en/services/${domain.slugEn}`,
        },
      },
    );
  }
  const slugVi = service.slugVi || service.slug || slug;
  const slugEn = service.slugEn || slugVi;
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
      `/services/${slugVi}`,
      {
        locale: 'vi',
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
    const [pageConfig, all] = await Promise.all([
      getPublicServicesPageConfig('vi'),
      listPublishedServices('vi'),
    ]);
    const domain = findServiceDomainBySlug(pageConfig.domains, slug);
    if (domain) {
      const canonicalSlug = getServiceDomainSlug(domain, 'vi');
      if (slug.toLowerCase() !== canonicalSlug.toLowerCase()) {
        redirect(buildServiceDomainHref(domain, 'vi'));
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
              { name: 'Trang chủ', url: '/' },
              { name: 'Dịch vụ', url: '/services' },
              { name: domain.labelVi },
            ]}
          />
          <ServicesRuntimeView
            services={domainServices.map((item) => mapServiceViewModelToDetail(item, 'vi'))}
            products={[]}
            pageConfig={pageConfig}
            activeDomain={domain}
          />
        </>
      );
    }

    const rule = await resolveRedirect(`/services/${slug}`);
    if (rule && rule.targetPath.startsWith('/') && !rule.targetPath.startsWith('//')) {
      if (rule.statusCode === 301 || rule.statusCode === 308) {
        permanentRedirect(rule.targetPath);
      }
      redirect(rule.targetPath);
    }
    notFound();
  }

  const canonicalSlug = service.slugVi || service.slug;
  if (canonicalSlug && slug.toLowerCase() !== canonicalSlug.toLowerCase()) {
    redirect(`/services/${canonicalSlug}`);
  }

  return (
    <Suspense fallback={<ServiceDetailSkeleton locale="vi" />}>
      <ServiceDetailContent service={service} />
    </Suspense>
  );
}

async function ServiceDetailContent({
  service,
}: {
  service: NonNullable<Awaited<ReturnType<typeof getPublishedServiceBySlug>>>;
}) {
  const [all, products, pageConfig] = await Promise.all([
    listPublishedServices('vi'),
    getPublishedServiceProducts('vi', service.relatedProductIds),
    getPublicServicesPageConfig('vi'),
  ]);

  return (
    <>
      <ServiceJsonLd
        name={service.title}
        description={service.summary}
        image={service.image}
        url={`/services/${service.slug}`}
        author={service.author}
        locale="vi"
        landingConfig={service.landingConfig}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Dịch vụ', url: '/services' },
          { name: service.title },
        ]}
      />
      <ServicesRuntimeView
        services={[
          mapServiceViewModelToDetail(service, 'vi'),
          ...all.filter((item) => item.id !== service.id).map((item) => mapServiceViewModelToDetail(item, 'vi')),
        ]}
        products={products}
        pageConfig={pageConfig}
        initialServiceId={service.id}
      />
    </>
  );
}
