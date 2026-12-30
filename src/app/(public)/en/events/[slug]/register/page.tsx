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
  let event = await getPublishedEventBySlug(slug, 'en');
  let isFallback = false;
  if (!event) {
    event = await getPublishedEventBySlug(slug, 'vi');
    isFallback = true;
  }
  if (!event) notFound();
  const canonicalSlug = event.slug || slug;

  return buildPublicPageMetadata({
    locale: isFallback ? 'vi' : 'en',
    title: isFallback
      ? `Đăng ký tham dự: ${event.title}`
      : `Register: ${event.title}`,
    description: event.summary || event.chuDe || event.title,
    path: `/en/events/${canonicalSlug}/register`,
    image: event.image,
    imageAlt: event.title,
    noIndex: true,
    alternatePaths: isFallback
      ? { vi: `/events/${canonicalSlug}/register` }
      : {
          vi: `/events/${canonicalSlug}/register`,
          en: `/en/events/${canonicalSlug}/register`,
        },
  });
}

export default async function EnEventRegisterPage({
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

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Events', url: '/en/events' },
          { name: event.title, url: `/en/events/${canonicalSlug}` },
          { name: isFallback ? 'Đăng ký tham dự' : 'Registration' },
        ]}
      />
      <EventRegistrationRouteView
        event={event}
        locale={isFallback ? 'vi' : 'en'}
      />
    </>
  );
}
