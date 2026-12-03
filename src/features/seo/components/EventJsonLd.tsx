import { CANONICAL_SITE_URL, resolvePublicAssetUrl } from '@/lib/seo/siteUrl';
import { JsonLdScript } from '@/lib/seo/jsonLd';

export interface EventJsonLdProps {
  name: string;
  description?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  place?: string | null;
  image?: string | null;
  url?: string;
  registrationUrl?: string | null;
}

function toIsoDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function EventJsonLd({
  name,
  description,
  startDate,
  endDate,
  place,
  image,
  url,
  registrationUrl,
}: EventJsonLdProps) {
  const startIso = toIsoDate(startDate);
  if (!startIso) return null; // Schema.org Event requires a valid startDate

  const endIso = toIsoDate(endDate);
  const imageUrl = resolvePublicAssetUrl(image);
  const eventUrl = resolvePublicAssetUrl(url);
  const safeRegistrationUrl = resolvePublicAssetUrl(registrationUrl);

  const trimmedPlace = place?.trim() || '';
  const isOnline = trimmedPlace ? /online|trực tuyến|webinar|zoom|teams/i.test(trimmedPlace) : false;

  const location = isOnline
    ? {
        '@type': 'VirtualLocation',
        url: safeRegistrationUrl || eventUrl || CANONICAL_SITE_URL,
      }
    : trimmedPlace
      ? {
          '@type': 'Place',
          name: trimmedPlace,
          address: {
            '@type': 'PostalAddress',
            streetAddress: trimmedPlace,
            addressCountry: 'VN',
          },
        }
      : undefined;

  const referenceEndTime = endIso ? new Date(endIso).getTime() : new Date(startIso).getTime();
  const isPastEvent = referenceEndTime < Date.now();

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name,
    description: description?.trim() || name,
    startDate: startIso,
    ...(endIso ? { endDate: endIso } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: isOnline
      ? 'https://schema.org/OnlineEventAttendanceMode'
      : 'https://schema.org/OfflineEventAttendanceMode',
    ...(location ? { location } : {}),
    ...(imageUrl ? { image: [imageUrl] } : {}),
    ...(eventUrl ? { url: eventUrl } : {}),
    organizer: { '@id': `${CANONICAL_SITE_URL}/#organization` },
    ...(safeRegistrationUrl && !isPastEvent
      ? {
          offers: {
            '@type': 'Offer',
            url: safeRegistrationUrl,
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };

  return <JsonLdScript data={schema} />;
}
