import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NewsDetailSkeleton } from '@/shared/components/skeletons/NewsDetailSkeleton';
import { getPublishedNewsBySlug, listPublishedNews } from '@/features/news/server/queries';
import { listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { listPublishedEvents } from '@/features/events/server/queries';
import { ArticleJsonLd, BreadcrumbJsonLd } from '@/features/seo/components';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const item = await getPublishedNewsBySlug(slug, 'en');
  if (!item) notFound();
  const canonicalSlug = item.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'news',
    viewKey: 'news',
    templateKey: 'detail',
    locale: 'en',
    itemSeoTitle: item.seoTitle,
    itemSeoDescription: item.seoDescription,
    itemSeoKeywords: item.seoKeyword,
    fallbackTitle: item.title,
    fallbackDescription: item.summary,
    tokens: {
      itemName: item.title,
      categoryName: item.category,
    },
  });
  return {
    ...detailMetadata(resolved.title, resolved.description, `/en/news/${canonicalSlug}`, {
      locale: 'en',
      type: 'article',
      image: item.image,
      imageAlt: item.title,
      publishedTime: item.date,
      modifiedTime: item.updatedTime,
      authors: item.authorName ? [item.authorName] : undefined,
      noIndex: resolved.noIndex,
      alternatePaths: {
        vi: `/news/${canonicalSlug}`,
        en: `/en/news/${canonicalSlug}`,
      },
    }),
    keywords: resolved.keywords,
  };
}

export default async function EnNewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const item = await getPublishedNewsBySlug(slug, 'en');
  if (!item) notFound();
  const canonicalSlug = item.slug || slug;

  return (
    <Suspense fallback={<NewsDetailSkeleton locale="en" />}>
      <EnNewsDetailContent item={item} slug={slug} canonicalSlug={canonicalSlug} />
    </Suspense>
  );
}

async function EnNewsDetailContent({
  item,
  slug,
  canonicalSlug,
}: {
  item: NonNullable<Awaited<ReturnType<typeof getPublishedNewsBySlug>>>;
  slug: string;
  canonicalSlug: string;
}) {
  const [news, products, rawProjects, rawEvents] = await Promise.all([
    listPublishedNews({ locale: 'en', page: 1, pageSize: 30 }),
    listPublishedProductsForReference('en').catch(() => []),
    listPublishedProjects('en').catch(() => []),
    listPublishedEvents('en').catch(() => []),
  ]);
  const relatedProjects = rawProjects.slice(0, 2).map((p) => ({
    id: p.slug || p.id,
    name: p.title,
    sector: p.sector ?? undefined,
    customer: p.customerName ?? undefined,
    location: p.location ?? undefined,
    img: p.image ?? undefined,
  }));
  const relatedEvents = rawEvents.slice(0, 2).map((evt) => {
    const d = evt.timeEvent ? new Date(evt.timeEvent) : null;
    const formattedDate =
      d && !Number.isNaN(d.valueOf())
        ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
        : '';
    return {
      id: evt.slug || evt.id,
      title: evt.title,
      shortDesc: evt.summary || '',
      longDesc: '',
      img: evt.image || '',
      date: formattedDate,
      startDate: evt.timeEvent || '',
      location: evt.place || 'Hanoi',
      status: evt.status,
      isOpenRegistration: evt.isOpenRegistration,
      media: { gallery: [] },
      documents: [],
    };
  });

  const items = [item, ...news.items.filter((entry) => entry.id !== item.id)];
  return (
    <>
      <ArticleJsonLd
        headline={item.title}
        description={item.summary}
        image={item.image}
        datePublished={item.date}
        dateModified={item.updatedTime}
        authorName={item.authorName}
        url={`/en/news/${canonicalSlug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'News', url: '/en/news' },
          { name: item.title },
        ]}
      />
      <NewsRuntimeView
        items={items}
        products={products}
        relatedProjects={relatedProjects}
        relatedEvents={relatedEvents}
        initialSlug={slug}
      />
    </>
  );
}
