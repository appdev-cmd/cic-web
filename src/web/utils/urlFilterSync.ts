export type RawSearchParamsRecord = Record<string, string | string[] | undefined>;
export type SearchParamsInput = URLSearchParams | RawSearchParamsRecord | null | undefined;

function readRawParam(params: SearchParamsInput, key: string): string {
  if (!params) return '';
  if (params instanceof URLSearchParams) {
    return (params.get(key) ?? '').trim();
  }
  const value = params[key];
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim();
  return '';
}

export function readSearchParamString(
  params: SearchParamsInput,
  key: string,
  fallbackKey?: string,
): string {
  const primary = readRawParam(params, key);
  if (primary) return primary;
  return fallbackKey ? readRawParam(params, fallbackKey) : '';
}

export function readSearchParamPositiveInt(
  params: SearchParamsInput,
  key: string,
  fallback = 1,
): number {
  const raw = readRawParam(params, key);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function buildQueryString(
  entries: Record<string, string | number | null | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value === null || value === undefined) continue;
    const str = typeof value === 'string' ? value.trim() : String(value);
    if (str.length > 0) {
      sp.set(key, str);
    }
  }
  return sp.toString();
}

export function replaceBrowserQueryString(queryString: string): void {
  if (typeof window === 'undefined') return;
  const pathname = window.location.pathname;
  const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
  const currentUrl = `${pathname}${window.location.search}`;
  if (targetUrl !== currentUrl) {
    window.history.replaceState(null, '', targetUrl);
  }
}
