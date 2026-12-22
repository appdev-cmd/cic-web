import type { Metadata } from 'next';
import { listPublishedEvents } from '@/features/events/server/queries';
import { EventsRuntimeView } from '@/web/features/events/EventsRuntimeView';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { parseEventUrlFilters } from '@/web/utils/catalogFilterUrl';
import type { RawSearchParamsRecord } from '@/web/utils/urlFilterSync';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'events',
    viewKey: 'home',
    locale: 'en',
    fallbackTitle: 'Events & Webinars',
    fallbackDescription: 'Explore upcoming engineering seminars, BIM & Digital Twin workshops, and technology conferences organized by CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.events.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.events,
  });
}

export default async function EnEventsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [events, rawParams] = await Promise.all([listPublishedEvents('en'), searchParams]);
  const initialFilters = parseEventUrlFilters(rawParams);
  const listEvents = events.map((e) => ({
    ...e,
    content: '',
    content_en: '',
  }));

  return (
    <EventsRuntimeView
      events={listEvents}
      products={[]}
      initialFilters={initialFilters}
    />
  );
}
