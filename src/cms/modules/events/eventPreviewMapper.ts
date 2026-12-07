import type { EventItem as PublicEventItem, Product } from '@/shared/types';
import { normalizeMediaUrl } from '@/shared/lib/rich-text-normalize';
import { isSafeUrl } from '@/shared/lib/sanitize';
import { formatVietnamDateTimeParts } from '@/shared/lib/vietnam-time';
import type { EventItem, RelatedProductItem } from './types';

export interface EventPreviewContext {
  previewEvent: PublicEventItem;
  events: PublicEventItem[];
  products: Product[];
}

export function mapCmsEventToPublicItem(event: EventItem): PublicEventItem {
  const now = Date.now();
  const start = new Date(event.time_event).getTime();
  const end = new Date(event.end_time).getTime();
  const status: PublicEventItem['status'] =
    Number.isFinite(start) && now < start
      ? 'upcoming'
      : Number.isFinite(end) && now < end
        ? 'ongoing'
        : 'past';
  const trimmedLink = event.link_dangky?.trim() || '';
  const imageUrl = normalizeMediaUrl(event.image);

  return {
    id: String(event.id),
    slug: event.alias || undefined,
    title: event.title,
    shortDesc: event.summary,
    longDesc: event.content,
    img: imageUrl,
    date: formatVietnamDateTimeParts(event.time_event)?.date ?? '',
    startDate: event.time_event,
    endDate: event.end_time,
    location: event.place,
    address: event.place,
    eventType: event.chu_de?.trim() || undefined,
    isFeatured: event.is_hot,
    ordering: event.ordering,
    status,
    isOpenRegistration: status !== 'past',
    registrationUrl: trimmedLink && isSafeUrl(trimmedLink) ? trimmedLink : undefined,
    media: { gallery: imageUrl ? [imageUrl] : [] },
    documents: [],
  };
}

function mapRelatedProductToPublicProduct(item: RelatedProductItem): Product | null {
  const numericId = Number(item.id);
  if (!Number.isFinite(numericId) || numericId <= 0) return null;

  return {
    id: numericId,
    name: item.name,
    price: 'Liên hệ báo giá',
    description: '',
    desc: '',
    field: '',
    brand: item.code || '',
    app: '',
    img: normalizeMediaUrl(item.image),
  };
}

export function buildEventPreviewContext(
  event: EventItem,
  allEvents: readonly EventItem[] = [],
  relatedProducts: readonly RelatedProductItem[] = [],
): EventPreviewContext {
  const previewEvent = mapCmsEventToPublicItem(event);
  const otherPublished = allEvents.filter(
    (item) => item.id !== event.id && (item.published || item.editorial_status === 'published'),
  );

  const otherById = new Map(otherPublished.map((item) => [String(item.id), item]));
  const selectedIds = (event.event_related ?? []).map(String);
  const prioritized = selectedIds
    .map((id) => otherById.get(id))
    .filter((item): item is EventItem => Boolean(item));
  const prioritizedSet = new Set(prioritized.map((item) => String(item.id)));
  const remaining = otherPublished.filter((item) => !prioritizedSet.has(String(item.id)));
  const orderedRelatedEvents = [...prioritized, ...remaining].map(mapCmsEventToPublicItem);

  const selectedProductIds = (event.products_related ?? []).map(String);
  const productById = new Map(relatedProducts.map((p) => [String(p.id), p]));
  const rawProducts =
    selectedProductIds.length > 0
      ? selectedProductIds
          .map((id) => productById.get(id))
          .filter((item): item is RelatedProductItem => Boolean(item))
      : relatedProducts.slice(0, 4);

  const products = rawProducts
    .map(mapRelatedProductToPublicProduct)
    .filter((item): item is Product => item !== null);

  return {
    previewEvent,
    events: [previewEvent, ...orderedRelatedEvents],
    products,
  };
}
