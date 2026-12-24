import type { Metadata } from 'next';
import { getPublishedHomePage } from '@/features/static-pages/server/homeResolver';
import { getPublicContactPageConfig } from '@/features/contact/server/pageConfig';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { HomeRoute } from './HomeRoute';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'home',
    viewKey: 'home',
    locale: 'vi',
    fallbackTitle: 'CIC Technology — Đối tác công nghệ chiến lược',
    fallbackDescription: 'Sản phẩm, dịch vụ tư vấn và dự án công nghệ của CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.home.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.home,
    absoluteTitle: true,
  });
}

export default async function HomePage() {
  const [homeContent, contactPageConfig] = await Promise.all([
    getPublishedHomePage('vi'),
    getPublicContactPageConfig('vi'),
  ]);
  return <HomeRoute initialContent={homeContent} contactPageConfig={contactPageConfig} />;
}
