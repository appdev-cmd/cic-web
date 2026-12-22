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
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';
import { buildEventRegistrationHref } from '@/web/utils/publicLinks';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const event = await getPublishedEventBySlug(slug, 'vi');
  if (!event) return {};
  const canonicalSlug = event.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'events',
    viewKey: 'home',
    templateKey: 'detail',
    locale: 'vi',
    itemSeoTitle: event.seoTitle,
    itemSeoDescription: event.seoDescription,
    itemSeoKeywords: event.seoKeyword,
    fallbackTitle: event.title,
    fallbackDescription: event.summary,
    tokens: { itemName: event.title },
  });

  return {
    ...detailMetadata(
      resolved.title,
      resolved.description,
      `/events/${canonicalSlug}`,
      {
        locale: 'vi',
        image: event.image,
        imageAlt: event.title,
        noIndex: resolved.noIndex,
        alternatePaths: {
          vi: `/events/${canonicalSlug}`,
          ...(event.title_en?.trim() ? { en: `/en/events/${canonicalSlug}` } : {}),
        },
      },
    ),
    keywords: resolved.keywords,
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const [event, allEvents] = await Promise.all([
    getPublishedEventBySlug(slug, 'vi'),
    listPublishedEvents('vi'),
  ]);
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;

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
  const [products, relatedNews] = await Promise.all([
    getPublishedEventProducts('vi', relatedProductIds),
    getPublishedEventNews('vi', relatedNewsIds),
  ]);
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
        url={`/events/${canonicalSlug}`}
        registrationUrl={
          event.linkDangky ||
          (event.isOpenRegistration
            ? buildEventRegistrationHref('vi', canonicalSlug)
            : undefined)
        }
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Sự kiện', url: '/events' },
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
