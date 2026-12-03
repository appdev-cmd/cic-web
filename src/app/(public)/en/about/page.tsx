import type { Metadata } from 'next';
import { getPublishedAboutPage } from '@/features/static-pages/server/aboutResolver';
import { PublicAboutRoute } from '@/app/(public)/about/PublicAboutRoute';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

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

  return buildPublicPageMetadata({
    locale: 'en',
    title: pageData.page.seoTitle || resolved.fallbackTitle,
    description: pageData.page.seoDescription || resolved.fallbackDescription,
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
  const pageData = await getPublishedAboutPage('en', resolved.pageCode);

  return (
    <PublicAboutRoute
      activeTab={resolved.tab}
      pageSections={pageData.pageSections}
      aboutContent={pageData.aboutContent}
      capacityContent={pageData.capacityContent}
    />
  );
}
