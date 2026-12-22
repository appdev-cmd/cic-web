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
    locale: 'vi',
    fallbackTitle: 'Sự Kiện & Hội Thảo Công Nghệ',
    fallbackDescription:
      'Cập nhật các hội thảo chuyên đề kỹ thuật, đào tạo BIM / Digital Twin và sự kiện công nghệ do CIC Technology tổ chức.',
    path: BILINGUAL_ROUTE_PAIRS.events.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.events,
  });
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParamsRecord>;
}) {
  const [events, rawParams] = await Promise.all([listPublishedEvents('vi'), searchParams]);
  const initialFilters = parseEventUrlFilters(rawParams);
  // Strip full rich HTML content on list view (detail route /events/[slug] fetches full content)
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
