'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { EventItem, Product } from '@/shared/types';
import type { EventItemViewModel } from '@/features/events/types';
import { EventsView } from '@/web/components/EventsView';
import { setRuntimeEventsData } from './eventsData';
import { useI18n } from '@/shared/i18n';
import { decodeHtmlEntities } from '@/shared/lib/content';

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

export function mapViewModelToPublicEvent(e: EventItemViewModel, locale: string = 'vi'): EventItem {
  const isEn = locale === 'en';
  return {
    id: e.id,
    slug: e.slug || e.id,
    title: decodeHtmlEntities(e.title),
    shortDesc: decodeHtmlEntities(e.summary),
    longDesc: e.content,
    img: e.image,
    date: formatDisplayDate(e.timeEvent),
    startDate: e.timeEvent,
    endDate: e.endTime || undefined,
    location: decodeHtmlEntities(e.place) || (isEn ? 'Online / CIC Office' : 'Trực tuyến / Trụ sở CIC'),
    address: decodeHtmlEntities(e.place),
    eventType: decodeHtmlEntities(e.chuDe) || (isEn ? 'Webinar & Event' : 'Hội thảo'),
    isFeatured: e.isHot,
    ordering: e.ordering ?? 0,
    status: e.status,
    isOpenRegistration: e.isOpenRegistration,
    targetAudience: e.tags,
    media: {
      gallery: e.image ? [e.image] : [],
      videoUrl: '',
    },
    documents: [],
  };
}

interface EventsRuntimeViewProps {
  events: EventItemViewModel[];
  products: Product[];
  initialEventId?: string | null;
}

export function EventsRuntimeView({
  events,
  products,
  initialEventId,
}: EventsRuntimeViewProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const prefix = locale === 'en' ? '/en' : '';

  const mappedEvents = useMemo(
    () => events.map((e) => mapViewModelToPublicEvent(e, locale)),
    [events, locale]
  );

  // Synchronously seed the runtime data store before EventsView renders
  useMemo(() => {
    setRuntimeEventsData({
      events: mappedEvents,
      relatedProducts: products,
    });
  }, [mappedEvents, products]);

  return (
    <EventsView
      key={`events-runtime-${initialEventId ?? 'list'}-${mappedEvents.length}`}
      initialEventId={initialEventId ?? null}
      onNavigateHome={() => router.push(prefix || '/')}
      onNavigateToList={() => router.push(`${prefix}/events`)}
      onNavigateToEvent={(evt) => router.push(`${prefix}/events/${evt.slug || evt.id}`)}
      onNavigateToProduct={(productId) => router.push(`${prefix}/products/${productId}`)}
      onNavigateToService={(serviceId) => router.push(`${prefix}/services/${serviceId}`)}
      onOpenConsultation={() => router.push(`${prefix}/contact`)}
    />
  );
}
