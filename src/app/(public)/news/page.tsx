import { listAllPublishedNews } from '@/features/news/server/queries';
import { listPublishedNewsCategories } from '@/features/news-categories/server/queries';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';

import type { Metadata } from 'next';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Tin Tức & Truyền Thông | CIC Technology',
  description:
    'Cập nhật tin tức CIC, chia sẻ kiến thức chuyên ngành và góc nhìn về công nghệ trong thực tiễn.',
  alternates: {
    canonical: '/news',
  },
};

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const category = (await searchParams).category ?? null;
  const [rawItems, categories] = await Promise.all([
    listAllPublishedNews('vi', 240),
    listPublishedNewsCategories('vi'),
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
