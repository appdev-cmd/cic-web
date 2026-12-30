import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { getPublishedHomePage } from '@/features/static-pages/server/homeResolver';
import { resolveRedirect } from '@/features/function-seo/server/queries';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';
import { HomeRoute } from '../HomeRoute';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';

export const dynamic = 'force-dynamic';

interface DynamicSlugPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: DynamicSlugPageProps): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  if (slug === 'gioi-thieu' || slug === 'lien-he' || slug === 'contact' || slug === 'en') {
    return {};
  }
  if (/-(?:n|p|s)\d+$/i.test(slug)) {
    return {};
  }

  const page = (await getPublicStaticPage('vi', slug)) ?? (await getPublicStaticPage('en', slug));
  if (!page) {
    const redirectMatch = await resolveRedirect(`/${slug}`);
    if (redirectMatch && redirectMatch.targetPath.startsWith('/') && !redirectMatch.targetPath.startsWith('//')) {
      return {};
    }
    notFound();
  }

  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'contents',
    viewKey: 'content',
    templateKey: 'detail',
    locale: 'vi',
    itemSeoTitle: page.seoTitle,
    itemSeoDescription: page.seoDescription,
    fallbackTitle: page.name,
    fallbackDescription: `Thông tin chi tiết về ${page.name} tại CIC Technology.`,
    tokens: { itemName: page.name },
  });

  return buildPublicPageMetadata({
    locale: 'vi',
    title: resolved.title,
    description: resolved.description,
    keywords: resolved.keywords,
    noIndex: resolved.noIndex,
    path: `/${slug}`,
  });
}

export default async function DynamicSlugPage({ params }: DynamicSlugPageProps) {
  const slug = decodeURIComponent((await params).slug);
  if (slug === 'gioi-thieu') permanentRedirect('/gioi-thieu');
  if (slug === 'lien-he' || slug === 'contact') permanentRedirect('/contact');
  if (slug === 'en') {
    const enHomeContent = await getPublishedHomePage('en');
    return <HomeRoute initialContent={enHomeContent} />;
  }

  // Legacy CIC URL Migration: detect -n[id], -p[id], -s[id] at root
  if (/-n\d+$/i.test(slug)) {
    permanentRedirect(`/news/${slug.replace(/-n\d+$/i, '')}`);
  }
  if (/-p\d+$/i.test(slug)) {
    permanentRedirect(`/products/${slug.replace(/-p\d+$/i, '')}`);
  }
  if (/-s\d+$/i.test(slug)) {
    permanentRedirect(`/services/${slug.replace(/-s\d+$/i, '')}`);
  }

  const page = (await getPublicStaticPage('vi', slug)) ?? (await getPublicStaticPage('en', slug));
  if (!page) {
    const redirectMatch = await resolveRedirect(`/${slug}`);
    if (redirectMatch && redirectMatch.targetPath.startsWith('/') && !redirectMatch.targetPath.startsWith('//')) {
      if (redirectMatch.statusCode === 301 || redirectMatch.statusCode === 308) {
        permanentRedirect(redirectMatch.targetPath);
      }
      redirect(redirectMatch.targetPath);
    }
    notFound();
  }

  const categoryTag = page.code.includes('privacy')
    ? 'BẢO VỆ DỮ LIỆU CÁ NHÂN'
    : page.code.includes('terms')
    ? 'QUY ĐỊNH & PHÁP LÝ'
    : 'THÔNG TIN CHUẨN';

  return (
    <PublicLegalPageView
      pageData={page}
      defaultTitle={page.name}
      categoryTag={categoryTag}
    />
  );
}
