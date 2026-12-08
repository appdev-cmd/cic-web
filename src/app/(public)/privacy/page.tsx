import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublicStaticPage('vi', 'privacy_policy');
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'contents',
    viewKey: 'content',
    templateKey: 'detail',
    locale: 'vi',
    itemSeoTitle: pageData?.seoTitle,
    itemSeoDescription: pageData?.seoDescription,
    fallbackTitle: 'Chính sách bảo mật',
    fallbackDescription: 'Chính sách thu thập, sử dụng, lưu trữ và bảo vệ thông tin cá nhân tại CIC Technology.',
    tokens: { itemName: 'Chính sách bảo mật' },
  });
  return buildPublicPageMetadata({
    locale: 'vi',
    title: resolved.title,
    description: resolved.description,
    keywords: resolved.keywords,
    noIndex: resolved.noIndex,
    path: BILINGUAL_ROUTE_PAIRS.privacy.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.privacy,
  });
}

export default async function PrivacyPage() {
  const pageData = await getPublicStaticPage('vi', 'privacy_policy');
  if (!pageData) {
    notFound();
  }
  return (
    <PublicLegalPageView
      pageData={pageData}
      defaultTitle="Chính sách bảo mật"
      categoryTag="BẢO VỆ DỮ LIỆU CÁ NHÂN"
    />
  );
}
