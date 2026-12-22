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
    locale: 'vi',
    fallbackTitle: 'Dịch Vụ Kỹ Thuật & Tư Vấn Chuyển Giao',
    fallbackDescription:
      'Dịch vụ tư vấn giải pháp, đào tạo chuyển giao công nghệ và hỗ trợ kỹ thuật chuyên sâu trong lĩnh vực xây dựng và hạ tầng từ CIC Technology.',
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
  const ids = [...new Set(services.flatMap((item) => item.relatedProductIds))];
  const products = await getPublishedServiceProducts('vi', ids);
  return (
    <ServicesRuntimeView
      services={services.map((item) => mapServiceViewModelToDetail(item, 'vi'))}
      products={products}
      pageConfig={pageConfig}
      initialFilters={initialFilters}
    />
  );
}
