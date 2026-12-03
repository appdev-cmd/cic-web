import type { Metadata } from 'next';
import { listPublishedEvents } from '@/features/events/server/queries';
import { EventsRuntimeView } from '@/web/features/events/EventsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS, buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Events & Webinars',
  description: 'Explore upcoming engineering seminars, BIM & Digital Twin workshops, and technology conferences organized by CIC Technology.',
  path: BILINGUAL_ROUTE_PAIRS.events.en,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.events,
});

export default async function EnEventsPage() {
  const events = await listPublishedEvents('en');
  const listEvents = events.map((e) => ({
    ...e,
    content: '',
    content_en: '',
  }));

  return <EventsRuntimeView events={listEvents} products={[]} />;
}
