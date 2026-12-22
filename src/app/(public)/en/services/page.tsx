import type { Metadata } from 'next';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { getPublishedServiceProducts, listPublishedServices } from '@/features/services/server/queries';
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
    fallbackTitle: 'Specialized Engineering Consulting Services',
    fallbackDescription:
      'Professional engineering advisory, BIM/GIS technology handover, and certified corporate training by CIC experts.',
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
  const allProductIds = Array.from(new Set(services.flatMap((s) => s.relatedProductIds)));
  const products = await getPublishedServiceProducts('en', allProductIds);

  return (
    <ServicesRuntimeView
      services={services.map((s) => mapServiceViewModelToDetail(s, 'en'))}
      products={products}
      pageConfig={pageConfig}
      initialFilters={initialFilters}
    />
  );
}
