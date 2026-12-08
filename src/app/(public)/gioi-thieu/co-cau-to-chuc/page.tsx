import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublishedAboutPage('vi', 'organization');
  return buildFunctionPageMetadata({
    moduleKey: 'contents',
    viewKey: 'cat',
    locale: 'vi',
    tier3Title: pageData.page.seoTitle || 'Cơ cấu tổ chức',
    tier3Description: pageData.page.seoDescription || 'Sơ đồ cơ cấu tổ chức và ban lãnh đạo Công ty CP Công nghệ và Tư vấn CIC.',
    fallbackTitle: 'Cơ cấu tổ chức',
    fallbackDescription: 'Sơ đồ cơ cấu tổ chức và ban lãnh đạo Công ty CP Công nghệ và Tư vấn CIC.',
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
