import type { Metadata } from 'next';
import { listPublishedEvents } from '@/features/events/server/queries';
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
  const listEvents = events.map((e) => ({
    ...e,
    content: '',
    content_en: '',
  }));

  return <EventsRuntimeView events={listEvents} products={[]} />;
}
