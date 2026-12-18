export interface ParsedPhoneNumber {
  display: string;
  telHref: string;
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
