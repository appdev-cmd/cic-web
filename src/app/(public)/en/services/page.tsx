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
    locale: 'en',
    fallbackTitle: 'Consulting Services & Solutions',
    fallbackDescription:
      'Specialized engineering advisory across construction & digital technology, sustainability & energy, and digital transformation & AI by CIC.',
    path: BILINGUAL_ROUTE_PAIRS.services.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.services,
  });
}

export default async function EnServicesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [services, pageConfig, rawParams] = await Promise.all([
    listPublishedServices('en'),
    getPublicServicesPageConfig('en'),
    searchParams,
  ]);

  const initialFilters = parseServiceUrlFilters(rawParams);
  if (initialFilters.domain && initialFilters.domain !== 'all') {
    const matchedDomain = findServiceDomainBySlug(pageConfig.domains, initialFilters.domain);
    if (matchedDomain) {
      redirect(buildServiceDomainHref(matchedDomain, 'en'));
    }
  }

  return (
    <Suspense fallback={<ServicesCatalogSkeleton locale="en" />}>
      <ServicesRuntimeView
        services={services.map((s) => mapServiceViewModelToDetail(s, 'en'))}
        products={[]}
        pageConfig={pageConfig}
      />
    </Suspense>
  );
}
