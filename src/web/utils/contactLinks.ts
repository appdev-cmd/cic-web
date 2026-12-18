export interface ParsedPhoneNumber {
  display: string;
  telHref: string;
}

export interface BranchMapLocationInput {
  mapEmbedUrl?: string | null;
  mapSearchQuery?: string | null;
  address?: string | null;
}

/**
 * Extracts a usable Google Maps destination (lat,lng coordinates or search query)
 * from a configured Google Maps embed iframe URL.
 */
export function extractMapDestinationFromEmbedUrl(mapEmbedUrl?: string | null): string {
  const raw = (mapEmbedUrl ?? '').trim();
  if (!raw) return '';

  const lngMatch = raw.match(/!2d(-?\d+(?:\.\d+)?)/);
  const latMatch = raw.match(/!3d(-?\d+(?:\.\d+)?)/);
  if (lngMatch && latMatch) {
    const lat = Number(latMatch[1]);
    const lng = Number(lngMatch[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return `${lat},${lng}`;
    }
  }

  try {
    const parsed = new URL(raw);
    for (const key of ['q', 'query', 'destination', 'll']) {
      const value = parsed.searchParams.get(key)?.trim();
      if (value) return value;
    }
  } catch {
    // Ignore malformed URLs and fall back to mapSearchQuery/address
  }

  return '';
}

/**
 * Resolves the canonical Google Maps destination string shared by Contact and Footer.
 */
export function resolveBranchMapDestination(branch: BranchMapLocationInput): string {
  return (
    extractMapDestinationFromEmbedUrl(branch.mapEmbedUrl) ||
    branch.mapSearchQuery?.trim() ||
    branch.address?.trim() ||
    ''
  );
}

/**
 * Builds a Google Maps Directions URL targeting a branch address or map search query.
 */
export function buildGoogleMapsDirectionsUrl(destination?: string | null): string {
  const trimmed = (destination ?? '').trim();
  if (!trimmed) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(trimmed)}`;
}

/**
 * Builds a Google Maps Directions URL matching a branch's configured Contact map location.
 */
export function buildBranchGoogleMapsDirectionsUrl(branch: BranchMapLocationInput): string {
  return buildGoogleMapsDirectionsUrl(resolveBranchMapDestination(branch));
}

/**
 * Splits a multi-number string (separated by " - ", "/", "|", ";", "–", "—") into
 * independent dialable phone entries while preserving hyphenated country/area codes like "(84-24)".
 */
export function parsePhoneNumbers(rawPhone?: string | null): ParsedPhoneNumber[] {
  const trimmed = (rawPhone ?? '').trim();
  if (!trimmed) return [];

  const parts = trimmed
    .split(/\s*(?:\/|\||;|–|—|\s+-\s+)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  const results: ParsedPhoneNumber[] = [];
  for (const display of parts) {
    const digits = display.replace(/\D/g, '');
    if (!digits) continue;
    const isIntl = display.startsWith('+') || /^\(\s*\+?84/.test(display);
    results.push({
      display,
      telHref: isIntl ? `tel:+${digits}` : `tel:${digits}`,
    });
  }

  return results;
}
