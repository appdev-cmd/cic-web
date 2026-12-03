import type { Metadata } from 'next';
import { getPublishedHomePage } from '@/features/static-pages/server/homeResolver';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { HomeRoute } from '../HomeRoute';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'CIC Technology — Strategic Engineering Technology Partner',
  absoluteTitle: true,
  description: 'Licensed engineering software, BIM technologies, digital transformation, and specialized consulting by CIC Technology.',
  path: BILINGUAL_ROUTE_PAIRS.home.en,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.home,
});

export default async function EnHomePage() {
  const homeContent = await getPublishedHomePage('en');
  return <HomeRoute initialContent={homeContent} />;
}
