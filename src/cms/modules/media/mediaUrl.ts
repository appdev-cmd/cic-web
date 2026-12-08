/**
 * Resolve a relative media path (e.g. `/api/media/12?variant=3`) into a full
 * absolute URL using the active browser origin when running client-side.
 */
export function toAbsoluteMediaUrl(url: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (typeof window === 'undefined' || !window.location?.origin) return trimmed;
  try {
    return new URL(trimmed, window.location.origin).toString();
  } catch {
    const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${window.location.origin}${normalized}`;
  }
}
