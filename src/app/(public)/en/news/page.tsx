import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NewsCatalogSkeleton } from '@/shared/components/skeletons/NewsCatalogSkeleton';
import { listAllPublishedNews } from '@/features/news/server/queries';
import { listPublishedNewsCategories } from '@/features/news-categories/server/queries';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseNewsUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'news',
    viewKey: 'home',
    locale: 'en',
    fallbackTitle: 'Engineering News, Insights & Events',
    fallbackDescription: 'Stay updated with the latest technological developments, BIM seminars, and company highlights from CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.news.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.news,
  });
}

export default async function EnNewsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [rawParams, rawItems, categories] = await Promise.all([
    searchParams,
    listAllPublishedNews('en', 240),
    listPublishedNewsCategories('en'),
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
    <Suspense fallback={<NewsCatalogSkeleton locale="en" />}>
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
