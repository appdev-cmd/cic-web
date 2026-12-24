import type { Metadata } from 'next';
import { getPublishedHomePage } from '@/features/static-pages/server/homeResolver';
import { getPublicContactPageConfig } from '@/features/contact/server/pageConfig';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { HomeRoute } from '../HomeRoute';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'home',
    viewKey: 'home',
    locale: 'en',
    fallbackTitle: 'CIC Technology — Strategic Engineering Technology Partner',
    fallbackDescription: 'Licensed engineering software, BIM technologies, digital transformation, and specialized consulting by CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.home.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.home,
    absoluteTitle: true,
  });
}

export default async function EnHomePage() {
  const [homeContent, contactPageConfig] = await Promise.all([
    getPublishedHomePage('en'),
    getPublicContactPageConfig('en'),
  ]);
  return <HomeRoute initialContent={homeContent} contactPageConfig={contactPageConfig} />;
}
