import type { Metadata } from 'next';
import { listAllPublishedNews } from '@/features/news/server/queries';
import { listPublishedNewsCategories } from '@/features/news-categories/server/queries';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const revalidate = 60;

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Engineering News, Insights & Events',
  description: 'Stay updated with the latest technological developments, BIM seminars, and company highlights from CIC Technology.',
  path: BILINGUAL_ROUTE_PAIRS.news.en,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.news,
});

export default async function EnNewsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const category = (await searchParams).category ?? null;
  const [rawItems, categories] = await Promise.all([
    listAllPublishedNews('en', 240),
    listPublishedNewsCategories('en'),
  ]);
  const items = rawItems.map((item) => ({
    ...item,
    content: '',
    seoTitle: null,
    seoDescription: null,
    seoKeyword: null,
    productsRelated: [],
    newsRelated: [],
  }));

  return <NewsRuntimeView items={items} categories={categories} products={[]} initialCategory={category} />;
}
