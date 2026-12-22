'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { EventItem, EventRelatedNewsItem, Product } from '@/shared/types';
import type { EventItemViewModel } from '@/features/events/types';
import { EventsView } from '@/web/components/EventsView';
import { useI18n } from '@/shared/i18n';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { resolveProductPublicLink } from '@/shared/lib/productExternalLink';
import { formatVietnamDateTimeParts } from '@/shared/lib/vietnam-time';
import { isSafeUrl } from '@/shared/lib/sanitize';
import { buildEventRegistrationHref } from '@/web/utils/publicLinks';
import type { EventUrlFilters } from '@/web/utils/catalogFilterUrl';

function formatDisplayDate(dateStr: string): string {
  return formatVietnamDateTimeParts(dateStr)?.date ?? dateStr ?? '';
}

export function mapViewModelToPublicEvent(e: EventItemViewModel, locale: string = 'vi'): EventItem {
  const isEn = locale === 'en';
  const rawRegLink = (e.linkDangky || '').trim();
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
    eventType: decodeHtmlEntities(e.chuDe) || undefined,
    isFeatured: e.isHot,
    ordering: e.ordering ?? 0,
    status: e.status,
    isOpenRegistration: e.isOpenRegistration,
    registrationUrl: rawRegLink && isSafeUrl(rawRegLink) ? rawRegLink : undefined,
    relatedEventIds: e.eventRelated,
    relatedProductIds: e.productsRelated,
    relatedNewsIds: e.newsRelated,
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
  relatedNews?: EventRelatedNewsItem[];
  initialEventId?: string | null;
  initialFilters?: EventUrlFilters;
}

export function EventsRuntimeView({
  events,
  products,
  relatedNews,
  initialEventId,
  initialFilters,
}: EventsRuntimeViewProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const prefix = locale === 'en' ? '/en' : '';

  const mappedEvents = useMemo(
    () => events.map((e) => mapViewModelToPublicEvent(e, locale)),
    [events, locale]
  );

  return (
    <EventsView
      key={`events-runtime-${initialEventId ?? 'list'}-${mappedEvents.length}`}
      initialEventId={initialEventId ?? null}
      initialFilters={initialFilters}
      events={mappedEvents}
      relatedProducts={products}
      relatedNews={relatedNews}
      onNavigateHome={() => router.push(prefix || '/')}
      onNavigateToList={() => router.push(`${prefix}/events`)}
      onNavigateToEvent={(evt) => router.push(`${prefix}/events/${evt.slug || evt.id}`)}
      onNavigateToRegistration={(evt) =>
        router.push(buildEventRegistrationHref(locale, evt.slug || evt.id))
      }
      onNavigateToProduct={(productId) => {
        const target = products.find(
          (product) =>
            String(product.id) === String(productId) ||
            (product as Product & { slug?: string }).slug === String(productId),
        );
        const resolved = resolveProductPublicLink(
          target ?? { id: productId },
          locale,
        );
        if (resolved.isExternal) {
          window.open(resolved.href, '_blank', 'noopener,noreferrer');
        } else {
          router.push(resolved.href);
        }
      }}
      onNavigateToService={(serviceId) => router.push(`${prefix}/services/${serviceId}`)}
      onOpenConsultation={() => router.push(`${prefix}/contact`)}
    />
  );
}
