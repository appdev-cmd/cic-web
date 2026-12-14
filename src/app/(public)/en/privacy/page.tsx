import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublicStaticPage('en', 'privacy_policy');
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'contents',
    viewKey: 'content',
    templateKey: 'detail',
    locale: 'en',
    itemSeoTitle: pageData?.seoTitle,
    itemSeoDescription: pageData?.seoDescription,
    fallbackTitle: 'Privacy Policy',
    fallbackDescription: 'CIC Technology policy on collecting, utilizing, storing, and safeguarding personal data.',
    tokens: { itemName: 'Privacy Policy' },
  });
  return buildPublicPageMetadata({
    locale: 'en',
    title: resolved.title,
    description: resolved.description,
    keywords: resolved.keywords,
    noIndex: resolved.noIndex,
    path: BILINGUAL_ROUTE_PAIRS.privacy.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.privacy,
  });
}

export default async function EnPrivacyPage() {
  const pageData = await getPublicStaticPage('en', 'privacy_policy');
  if (!pageData) {
    notFound();
  }
  return (
    <PublicLegalPageView
      pageData={pageData}
      defaultTitle="Privacy Policy"
      categoryTag="DATA PROTECTION & PRIVACY"
      locale="en"
    />
  );
}
