import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { resolveRedirect } from '@/features/function-seo/server/queries';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';

export const dynamic = 'force-dynamic';

interface EnDynamicSlugPageProps {
  params: Promise<{ slug: string }>;
}

const EN_CANONICAL_ALIASES: Record<string, string> = {
  about: '/en/about',
  'gioi-thieu': '/en/about',
  contact: '/en/contact',
  'lien-he': '/en/contact',
  events: '/en/events',
  products: '/en/products',
  services: '/en/services',
  projects: '/en/projects',
  news: '/en/news',
};

export async function generateMetadata({ params }: EnDynamicSlugPageProps): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  if (EN_CANONICAL_ALIASES[slug]) {
    return {};
  }

  const page = (await getPublicStaticPage('en', slug)) ?? (await getPublicStaticPage('vi', slug));
  if (!page) {
    const redirectMatch = (await resolveRedirect(`/en/${slug}`)) ?? (await resolveRedirect(`/${slug}`));
    if (redirectMatch && redirectMatch.targetPath.startsWith('/') && !redirectMatch.targetPath.startsWith('//')) {
      return {};
    }
    notFound();
  }

  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'contents',
    viewKey: 'content',
    templateKey: 'detail',
    locale: 'en',
    itemSeoTitle: page.seoTitle,
    itemSeoDescription: page.seoDescription,
    fallbackTitle: page.name,
    fallbackDescription: `Information about ${page.name} at CIC Technology.`,
    tokens: { itemName: page.name },
  });

  return buildPublicPageMetadata({
    locale: 'en',
    title: resolved.title,
    description: resolved.description,
    keywords: resolved.keywords,
    noIndex: resolved.noIndex,
    path: `/en/${slug}`,
  });
}

export default async function EnDynamicSlugPage({ params }: EnDynamicSlugPageProps) {
  const slug = decodeURIComponent((await params).slug);

  const canonicalAlias = EN_CANONICAL_ALIASES[slug];
  if (canonicalAlias) {
    permanentRedirect(canonicalAlias);
  }

  const page = (await getPublicStaticPage('en', slug)) ?? (await getPublicStaticPage('vi', slug));
  if (!page) {
    const redirectMatch = (await resolveRedirect(`/en/${slug}`)) ?? (await resolveRedirect(`/${slug}`));
    if (redirectMatch && redirectMatch.targetPath.startsWith('/') && !redirectMatch.targetPath.startsWith('//')) {
      if (redirectMatch.statusCode === 301 || redirectMatch.statusCode === 308) {
        permanentRedirect(redirectMatch.targetPath);
      }
      redirect(redirectMatch.targetPath);
    }
    notFound();
  }

  const categoryTag = page.code.includes('privacy')
    ? 'DATA PRIVACY & PROTECTION'
    : page.code.includes('terms')
    ? 'TERMS & LEGAL'
    : 'OFFICIAL INFORMATION';

  return (
    <PublicLegalPageView
      pageData={page}
      defaultTitle={page.name}
      categoryTag={categoryTag}
      locale="en"
    />
  );
}
