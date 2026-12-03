import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublicStaticPage('en', 'terms_of_use');
  return buildPublicPageMetadata({
    locale: 'en',
    title: pageData?.seoTitle || 'Terms of Service',
    description: pageData?.seoDescription || 'Terms, conditions, and user rights when accessing and using CIC Technology digital platforms.',
    path: BILINGUAL_ROUTE_PAIRS.terms.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.terms,
  });
}

export default async function EnTermsPage() {
  const pageData = await getPublicStaticPage('en', 'terms_of_use');
  if (!pageData) {
    notFound();
  }
  return (
    <PublicLegalPageView
      pageData={pageData}
      defaultTitle="Terms of Service"
      categoryTag="LEGAL TERMS & REGULATIONS"
    />
  );
}
