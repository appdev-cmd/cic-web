import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublishedAboutPage('vi', 'capacity_experience');
  return buildPublicPageMetadata({
    locale: 'vi',
    title: pageData.page.seoTitle || 'Năng lực & Kinh nghiệm',
    description: pageData.page.seoDescription || 'Hồ sơ năng lực, kinh nghiệm thực hiện dự án và các chứng chỉ chuyên môn của CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.aboutExperience.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.aboutExperience,
  });
}

export default async function CapacityExperiencePage() {
  const pageData = await getPublishedAboutPage('vi', 'capacity_experience');

  return (
    <PublicAboutRoute
      activeTab="experience"
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
    />
  );
}
