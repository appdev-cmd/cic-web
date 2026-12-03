import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicStaticPage } from '@/features/static-pages/server/queries';
import { PublicLegalPageView } from '@/web/components/PublicLegalPageView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const pageData = await getPublicStaticPage('vi', 'terms_of_use');
  return buildPublicPageMetadata({
    locale: 'vi',
    title: pageData?.seoTitle || 'Điều khoản sử dụng',
    description: pageData?.seoDescription || 'Quy định về quyền hạn, trách nhiệm, sở hữu trí tuệ và sử dụng tài nguyên tại CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.terms.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.terms,
  });
}

export default async function TermsPage() {
  const pageData = await getPublicStaticPage('vi', 'terms_of_use');
  if (!pageData) {
    notFound();
  }
  return (
    <PublicLegalPageView
      pageData={pageData}
      defaultTitle="Điều khoản sử dụng"
      categoryTag="QUY ĐỊNH & PHÁP LÝ"
    />
  );
}
