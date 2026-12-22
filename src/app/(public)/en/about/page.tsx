import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PROFILE_FLIPBOOK_SLUG_BY_LOCALE } from '@/features/flipbook/domain/flipbookContract';
import { resolveFlipbookDocument } from '@/features/flipbook/server/queries';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

function resolveEnAboutTab(tabParam?: string): {
  tab: 'overview' | 'structure' | 'experience';
  pageCode: 'about' | 'organization' | 'capacity_experience';
  pair: { vi: string; en: string };
  fallbackTitle: string;
  fallbackDescription: string;
} {
  if (tabParam === 'structure') {
    return {
      tab: 'structure',
      pageCode: 'organization',
      pair: BILINGUAL_ROUTE_PAIRS.aboutStructure,
      fallbackTitle: 'Organizational Structure',
      fallbackDescription: 'Corporate governance, executive leadership, and business divisions of CIC Technology.',
    };
  }
  if (tabParam === 'experience') {
    return {
      tab: 'experience',
      pageCode: 'capacity_experience',
      pair: BILINGUAL_ROUTE_PAIRS.aboutExperience,
      fallbackTitle: 'Capabilities & Experience',
      fallbackDescription: 'Engineering track record, certifications, and project capabilities of CIC Technology.',
    };
  }
  return {
    tab: 'overview',
    pageCode: 'about',
    pair: BILINGUAL_ROUTE_PAIRS.about,
    fallbackTitle: 'About CIC — Strategic Engineering Partner',
    fallbackDescription: 'Learn about CIC journey, corporate leadership, technological capabilities, and strategic vision.',
  };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}): Promise<Metadata> {
  const { tab } = await searchParams;
  const resolved = resolveEnAboutTab(tab);
  const pageData = await getPublishedAboutPage('en', resolved.pageCode);

  return buildFunctionPageMetadata({
    moduleKey: 'contents',
    viewKey: 'cat',
    locale: 'en',
    tier3Title: pageData.page.seoTitle || (tab ? resolved.fallbackTitle : undefined),
    tier3Description: pageData.page.seoDescription || (tab ? resolved.fallbackDescription : undefined),
    fallbackTitle: resolved.fallbackTitle,
    fallbackDescription: resolved.fallbackDescription,
    path: resolved.pair.en,
    alternatePaths: resolved.pair,
  });
}

export default async function EnAboutPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const resolved = resolveEnAboutTab(tab);
  const [pageData, profileDoc] = await Promise.all([
    getPublishedAboutPage('en', resolved.pageCode),
    resolved.tab === 'experience'
      ? resolveFlipbookDocument(PROFILE_FLIPBOOK_SLUG_BY_LOCALE.en, 'en')
      : Promise.resolve(null),
  ]);

  return (
    <PublicAboutRoute
      activeTab={resolved.tab}
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
      profileDoc={profileDoc}
    />
  );
}
