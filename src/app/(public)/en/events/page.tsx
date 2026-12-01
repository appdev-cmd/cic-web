import type { Metadata } from 'next';
import { getPublishedEventProducts, listPublishedEvents } from '@/features/events/server/queries';
import { EventsRuntimeView } from '@/web/features/events/EventsRuntimeView';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Events & Webinars | CIC Technology',
    description: 'Explore upcoming engineering seminars, BIM & Digital Twin workshops, and technology conferences organized by CIC Technology.',
    alternates: {
      canonical: '/en/events',
    },
  };
}

export default async function EnEventsPage() {
  const events = await listPublishedEvents('en');

  const relatedProductIds = [
    ...new Set(
      events.flatMap((item) =>
        item.productsRelated.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      )
    ),
  ];

  const products = await getPublishedEventProducts('en', relatedProductIds);

  return <EventsRuntimeView events={events} products={products} />;
}
