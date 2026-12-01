import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedNewsBySlug, listPublishedNews } from '@/features/news/server/queries';
import { listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { listPublishedEvents } from '@/features/events/server/queries';
import { ArticleJsonLd, BreadcrumbJsonLd } from '@/features/seo/components';
import { NewsRuntimeView } from '@/web/components/NewsRuntimeView';
import { detailMetadata } from '@/lib/seo/detailMetadata';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  let item = await getPublishedNewsBySlug(slug);
  if (!item && /-n\d+$/i.test(slug)) {
    item = await getPublishedNewsBySlug(slug.replace(/-n\d+$/i, ''));
  }
  return item ? { ...detailMetadata(item.seoTitle || item.title, item.seoDescription || item.summary, `/news/${item.slug || slug}`), keywords: item.seoKeyword || undefined } : {};
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  let item = await getPublishedNewsBySlug(slug);

  if (!item && /-n\d+$/i.test(slug)) {
    const cleanSlug = slug.replace(/-n\d+$/i, '');
    item = await getPublishedNewsBySlug(cleanSlug);
    if (item) {
      const { redirect, RedirectType } = await import('next/navigation');
      redirect(`/news/${item.slug || cleanSlug}`, RedirectType.replace);
    }
  }

  if (!item) notFound();
  const [news, products, rawProjects, rawEvents] = await Promise.all([
    listPublishedNews({ page: 1, pageSize: 30 }),
    listPublishedProductsForReference().catch(() => []),
    listPublishedProjects('vi').catch(() => []),
    listPublishedEvents('vi').catch(() => []),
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
        : '15/08/2026';
    return {
      id: evt.slug || evt.id,
      title: evt.title,
      shortDesc: evt.summary || '',
      longDesc: '',
      img: evt.image || '',
      date: formattedDate,
      startDate: evt.timeEvent || '',
      location: evt.place || 'Hà Nội',
      status: evt.status,
      isOpenRegistration: evt.isOpenRegistration,
      media: { gallery: [] },
      documents: [],
    };
  });
  const merged = news.items;
  // Replace item in merged list with detail item (which contains full content), or prepend it
  const items = [item, ...merged.filter((entry) => entry.id !== item.id)];
  return (
    <>
      <ArticleJsonLd
        headline={item.title}
        description={item.summary}
        image={item.image}
        datePublished={item.date}
        dateModified={item.updatedTime}
        authorName={item.authorName}
        url={`/news/${slug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Tin tức', url: '/news' },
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
