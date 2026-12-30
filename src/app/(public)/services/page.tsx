import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ServicesCatalogSkeleton } from '@/shared/components/skeletons/ServicesCatalogSkeleton';
import {
  buildServiceDomainHref,
  findServiceDomainBySlug,
} from '@/features/services/domain/serviceCatalogContract';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { listPublishedServices } from '@/features/services/server/queries';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';
import { mapServiceViewModelToDetail } from '@/web/features/services/serviceViewMapper';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseServiceUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'services',
    viewKey: 'home',
    locale: 'vi',
    fallbackTitle: 'Dịch vụ tư vấn & Giải pháp',
    fallbackDescription:
      'Dịch vụ tư vấn xây dựng, phát triển bền vững, năng lượng và chuyển đổi số & AI của CIC.',
    path: BILINGUAL_ROUTE_PAIRS.services.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.services,
  });
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [services, pageConfig, rawParams] = await Promise.all([
    listPublishedServices('vi'),
    getPublicServicesPageConfig('vi'),
    searchParams,
  ]);

  const initialFilters = parseServiceUrlFilters(rawParams);
  if (initialFilters.domain && initialFilters.domain !== 'all') {
    const matchedDomain = findServiceDomainBySlug(pageConfig.domains, initialFilters.domain);
    if (matchedDomain) {
      redirect(buildServiceDomainHref(matchedDomain, 'vi'));
    }
  }

  return (
    <Suspense fallback={<ServicesCatalogSkeleton locale="vi" />}>
      <ServicesRuntimeView
        services={services.map((item) => mapServiceViewModelToDetail(item, 'vi'))}
        products={[]}
        pageConfig={pageConfig}
      />
    </Suspense>
  );
}
