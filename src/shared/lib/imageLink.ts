import { isSafeUrl } from './sanitize';

export interface ResolvedImageLink {
  href: string;
  isExternal: boolean;
}

/**
 * Validates and classifies an optional image destination URL.
 * Allows internal paths (`/news/...`, `#anchor`) and safe `http(s)://` links.
 * Rejects protocol-relative (`//...`), `javascript:`, `data:`, and `vbscript:` URLs.
 */
export function resolveSafeImageLink(raw?: string | null): ResolvedImageLink | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('//')) return null;

  if (trimmed.startsWith('/')) {
    return { href: trimmed, isExternal: false };
  }

  if (trimmed.startsWith('#')) {
    return trimmed.length > 1 ? { href: trimmed, isExternal: false } : null;
  }

  if (!/^https?:\/\//i.test(trimmed) || !isSafeUrl(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname || (parsed.hostname !== 'localhost' && !parsed.hostname.includes('.'))) {
      return null;
    }
    return { href: trimmed, isExternal: true };
  } catch {
    return null;
  }
}
