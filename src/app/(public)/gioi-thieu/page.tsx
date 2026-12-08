import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublishedAboutPage('vi', 'about');
  return buildFunctionPageMetadata({
    moduleKey: 'contents',
    viewKey: 'cat',
    locale: 'vi',
    tier3Title: pageData.page.seoTitle,
    tier3Description: pageData.page.seoDescription,
    fallbackTitle: 'Về CIC Technology — Đối tác công nghệ chiến lược',
    fallbackDescription: 'Tìm hiểu về lịch sử hình thành, tầm nhìn sứ mệnh và các cột mốc phát triển của CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.about.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.about,
  });
}

export default async function GioiThieuPage() {
  const pageData = await getPublishedAboutPage('vi', 'about');

  return (
    <PublicAboutRoute
      activeTab="overview"
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
    />
  );
}
