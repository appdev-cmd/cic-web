import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublishedAboutPage('vi', 'organization');
  return buildPublicPageMetadata({
    locale: 'vi',
    title: pageData.page.seoTitle || 'Cơ cấu tổ chức',
    description: pageData.page.seoDescription || 'Sơ đồ cơ cấu tổ chức và ban lãnh đạo Công ty CP Công nghệ và Tư vấn CIC.',
    path: BILINGUAL_ROUTE_PAIRS.aboutStructure.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.aboutStructure,
  });
}

export default async function OrganizationPage() {
  const pageData = await getPublishedAboutPage('vi', 'organization');

  return (
    <PublicAboutRoute
      activeTab="structure"
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
    />
  );
}
