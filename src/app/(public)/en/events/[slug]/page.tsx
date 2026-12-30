import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getPublishedEventBySlug,
  getPublishedEventNews,
  getPublishedEventProducts,
  listPublishedEvents,
} from '@/features/events/server/queries';
import { EventsRuntimeView } from '@/web/features/events/EventsRuntimeView';
import { BreadcrumbJsonLd, EventJsonLd } from '@/features/seo/components';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';
import { buildEventRegistrationHref } from '@/web/utils/publicLinks';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  let event = await getPublishedEventBySlug(slug, 'en');
  let isFallback = false;
  if (!event) {
    event = await getPublishedEventBySlug(slug, 'vi');
    isFallback = true;
  }
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'events',
    viewKey: 'home',
    templateKey: 'detail',
    locale: isFallback ? 'vi' : 'en',
    itemSeoTitle: event.seoTitle,
    itemSeoDescription: event.seoDescription,
    itemSeoKeywords: event.seoKeyword,
    fallbackTitle: event.title,
    fallbackDescription: event.summary,
    tokens: { itemName: event.title },
  });

  return {
    ...detailMetadata(
      cleanSeoTitle(resolved.title),
      resolved.description,
      `/en/events/${canonicalSlug}`,
      {
        locale: isFallback ? 'vi' : 'en',
        image: event.image,
        imageAlt: event.title,
        noIndex: isFallback || resolved.noIndex,
        canonicalPathOverride: isFallback ? `/events/${canonicalSlug}` : undefined,
        alternatePaths: isFallback
          ? { vi: `/events/${canonicalSlug}` }
          : { vi: `/events/${canonicalSlug}`, en: `/en/events/${canonicalSlug}` },
      },
    ),
    keywords: resolved.keywords,
  };
}

export default async function EnEventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  let event = await getPublishedEventBySlug(slug, 'en');
  let isFallback = false;
  if (!event) {
    event = await getPublishedEventBySlug(slug, 'vi');
    isFallback = true;
  }
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;

  let allEvents = await listPublishedEvents(isFallback ? 'vi' : 'en');
  if (allEvents.length === 0) {
    allEvents = await listPublishedEvents('vi');
  }

  const relatedProductIds = [
    ...new Set(
      event.productsRelated.map(Number).filter((n) => Number.isFinite(n) && n > 0)
    ),
  ];
  const relatedNewsIds = [
    ...new Set(
      event.newsRelated.map(Number).filter((n) => Number.isFinite(n) && n > 0)
    ),
  ];

  const [initialProducts, relatedNews] = await Promise.all([
    getPublishedEventProducts(isFallback ? 'vi' : 'en', relatedProductIds),
    getPublishedEventNews(isFallback ? 'vi' : 'en', relatedNewsIds),
  ]);
  let products = initialProducts;
  if (products.length === 0 && relatedProductIds.length > 0 && isFallback) {
    products = await getPublishedEventProducts('vi', relatedProductIds);
  }
  // Replace list projection (which omits content) with the full detail event record
  const mergedEvents = [event, ...allEvents.filter((item) => item.id !== event.id)];

  return (
    <>
      <EventJsonLd
        name={event.title}
        description={event.summary || event.chuDe}
        startDate={event.timeEvent}
        endDate={event.endTime}
        place={event.place}
        image={event.image}
        url={isFallback ? `/events/${canonicalSlug}` : `/en/events/${canonicalSlug}`}
        registrationUrl={
          event.linkDangky ||
          (event.isOpenRegistration
            ? buildEventRegistrationHref(isFallback ? 'vi' : 'en', canonicalSlug)
            : undefined)
        }
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Events', url: '/en/events' },
          { name: event.title },
        ]}
      />
      <EventsRuntimeView
        events={mergedEvents}
        products={products}
        relatedNews={relatedNews}
        initialEventId={event.id}
      />
    </>
  );
}
