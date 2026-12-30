import { Suspense } from 'react';
import { NewsCatalogSkeleton } from '@/shared/components/skeletons/NewsCatalogSkeleton';
import { listAllPublishedNews } from '@/features/news/server/queries';
import { listPublishedNewsCategories } from '@/features/news-categories/server/queries';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';

import type { Metadata } from 'next';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseNewsUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'news',
    viewKey: 'home',
    locale: 'vi',
    fallbackTitle: 'Tin Tức & Truyền Thông',
    fallbackDescription:
      'Cập nhật tin tức CIC, chia sẻ kiến thức chuyên ngành và góc nhìn về công nghệ trong thực tiễn.',
    path: BILINGUAL_ROUTE_PAIRS.news.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.news,
  });
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [rawParams, rawItems, categories] = await Promise.all([
    searchParams,
    listAllPublishedNews('vi', 240),
    listPublishedNewsCategories('vi'),
  ]);
  const initialFilters = parseNewsUrlFilters(rawParams);
  const items = rawItems.map((item) => ({
    ...item,
    content: '',
    seoTitle: null,
    seoDescription: null,
    seoKeyword: null,
    productsRelated: [],
    newsRelated: [],
  }));
  return (
    <Suspense fallback={<NewsCatalogSkeleton locale="vi" />}>
      <NewsRuntimeView
        items={items}
        categories={categories}
        products={[]}
        initialCategory={initialFilters.category === 'all' ? null : initialFilters.category}
        initialFilters={initialFilters}
      />
    </Suspense>
  );
}
