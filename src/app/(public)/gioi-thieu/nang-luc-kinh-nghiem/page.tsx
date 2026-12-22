import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PROFILE_FLIPBOOK_SLUG_BY_LOCALE } from '@/features/flipbook/domain/flipbookContract';
import { resolveFlipbookDocument } from '@/features/flipbook/server/queries';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublishedAboutPage('vi', 'capacity_experience');
  return buildFunctionPageMetadata({
    moduleKey: 'contents',
    viewKey: 'cat',
    locale: 'vi',
    tier3Title: pageData.page.seoTitle || 'Năng lực & Kinh nghiệm',
    tier3Description: pageData.page.seoDescription || 'Hồ sơ năng lực, kinh nghiệm thực hiện dự án và các chứng chỉ chuyên môn của CIC Technology.',
    fallbackTitle: 'Năng lực & Kinh nghiệm',
    fallbackDescription: 'Hồ sơ năng lực, kinh nghiệm thực hiện dự án và các chứng chỉ chuyên môn của CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.aboutExperience.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.aboutExperience,
  });
}

export default async function CapacityExperiencePage() {
  const [pageData, profileDoc] = await Promise.all([
    getPublishedAboutPage('vi', 'capacity_experience'),
    resolveFlipbookDocument(PROFILE_FLIPBOOK_SLUG_BY_LOCALE.vi, 'vi'),
  ]);

  return (
    <PublicAboutRoute
      activeTab="experience"
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
      profileDoc={profileDoc}
    />
  );
}
