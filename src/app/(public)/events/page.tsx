import { listPublishedEvents } from '@/features/events/server/queries';
import { EventsRuntimeView } from '@/web/features/events/EventsRuntimeView';

export const dynamic = 'force-dynamic';

export default async function EventsPage() {
  const events = await listPublishedEvents('vi');
  // Strip full rich HTML content on list view (detail route /events/[slug] fetches full content)
  const listEvents = events.map((e) => ({
    ...e,
    content: '',
    content_en: '',
  }));

  return <EventsRuntimeView events={listEvents} products={[]} />;
}
