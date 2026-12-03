import type { Metadata } from 'next';
import { getPublishedHomePage } from '@/features/static-pages/server/homeResolver';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { HomeRoute } from './HomeRoute';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'vi',
  title: 'CIC Technology — Đối tác công nghệ chiến lược',
  absoluteTitle: true,
  description: 'Sản phẩm, dịch vụ tư vấn và dự án công nghệ của CIC Technology.',
  path: BILINGUAL_ROUTE_PAIRS.home.vi,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.home,
});

export default async function HomePage() {
  const homeContent = await getPublishedHomePage('vi');
  return <HomeRoute initialContent={homeContent} />;
}
