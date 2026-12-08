import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const MEDIA_CONTENT_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export interface LocalMediaFile {
  body: Buffer;
  contentType: string;
  isSvg: boolean;
}

/**
 * Build hardened response headers for locally served or redirected media assets,
 * including sandboxed CSP attachment headers for SVG payloads.
 */
export function buildMediaResponseHeaders(
  contentType: string | null | undefined,
  isSvg: boolean,
  cacheControl = 'public, max-age=86400, stale-while-revalidate=604800',
): Record<string, string> {
  const headers: Record<string, string> = {
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  if (isSvg) {
    headers['Content-Disposition'] = 'attachment';
    headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
  }
  return headers;
}

/**
 * Safely resolve and read a media asset from an ordered list of local root directories,
 * enforcing path traversal boundaries and a strict extension whitelist.
 */
export async function tryReadSafeLocalMedia(
  roots: string[],
  relativeSegments: string[],
  fallbackMimeType?: string | null,
): Promise<LocalMediaFile | null> {
  const cleanSegments = relativeSegments.filter(Boolean);
  if (cleanSegments.length === 0) return null;

  const relPath = cleanSegments.join(path.sep);
  const ext = path.extname(relPath).toLowerCase();
  const whitelistedType = MEDIA_CONTENT_TYPES[ext];
  const resolvedType = whitelistedType ?? (fallbackMimeType?.trim() || null);
  if (!resolvedType) return null;

  const isSvg = resolvedType === 'image/svg+xml' || ext === '.svg';

  for (const root of roots) {
    const candidate = path.resolve(/* turbopackIgnore: true */ root, relPath);
    const isSafe = candidate === root || candidate.startsWith(`${root}${path.sep}`);
    if (!isSafe) return null;

    try {
      const body = await readFile(candidate);
      return { body, contentType: resolvedType, isSvg };
    } catch {
      // Try next configured local root
    }
  }

  return null;
}
