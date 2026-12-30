import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedEventBySlug } from '@/features/events/server/queries';
import { EventRegistrationRouteView } from '@/web/features/events/EventRegistrationRouteView';
import { BreadcrumbJsonLd } from '@/features/seo/components';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const event = await getPublishedEventBySlug(slug, 'vi');
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;

  return buildPublicPageMetadata({
    locale: 'vi',
    title: `Đăng ký tham dự: ${event.title}`,
    description: event.summary || event.chuDe || event.title,
    path: `/events/${canonicalSlug}/register`,
    image: event.image,
    imageAlt: event.title,
    noIndex: true,
    alternatePaths: {
      vi: `/events/${canonicalSlug}/register`,
      ...(event.title_en?.trim()
        ? { en: `/en/events/${canonicalSlug}/register` }
        : {}),
    },
  });
}

export default async function EventRegisterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const event = await getPublishedEventBySlug(slug, 'vi');
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Sự kiện', url: '/events' },
          { name: event.title, url: `/events/${canonicalSlug}` },
          { name: 'Đăng ký tham dự' },
        ]}
      />
      <EventRegistrationRouteView event={event} locale="vi" />
    </>
  );
}
