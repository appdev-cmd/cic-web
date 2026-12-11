import type { Metadata } from 'next';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { getPublishedServiceProducts, listPublishedServices } from '@/features/services/server/queries';
import { ServicesRuntimeView } from '@/web/features/services/ServicesRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import type { ServiceViewModel } from '@/features/services/types';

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

const view = (s: ServiceViewModel) => ({
  id: s.id,
  slug: s.slug,
  title: s.title,
  tagline: s.summary,
  shortDesc: s.summary,
  category: 'CIC Consulting Services',
  domain: s.domain,
  image: s.image,
  tags: s.tags,
  htmlContent: s.content,
  relatedProductIds: s.relatedProductIds,
});

export default async function EnServicesPage() {
  const [services, pageConfig] = await Promise.all([
    listPublishedServices('en'),
    getPublicServicesPageConfig('en'),
  ]);
  const allProductIds = Array.from(new Set(services.flatMap((s) => s.relatedProductIds)));
  const products = await getPublishedServiceProducts('en', allProductIds);

  return <ServicesRuntimeView services={services.map(view)} products={products} pageConfig={pageConfig} />;
}
