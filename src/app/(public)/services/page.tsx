import type { Metadata } from 'next';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { getPublishedServiceProducts, listPublishedServices } from '@/features/services/server/queries';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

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

const view = (service: Awaited<ReturnType<typeof listPublishedServices>>[number]) => ({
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

export default async function ServicesPage() {
  const [services, pageConfig] = await Promise.all([
    listPublishedServices('vi'),
    getPublicServicesPageConfig('vi'),
  ]);
  const ids = [...new Set(services.flatMap((item) => item.relatedProductIds))];
  const products = await getPublishedServiceProducts('vi', ids);
  return <ServicesRuntimeView services={services.map(view)} products={products} pageConfig={pageConfig} />;
}
