import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const PUBLIC_UPLOAD_IMAGES_ROOT = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  'public',
  'upload_images',
);
const UPLOAD_IMAGES_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'upload_images');
const LEGACY_MEDIA_ORIGIN = 'https://www.cic.com.vn';

const contentTypes: Record<string, string> = {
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

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  const relPath = segments.join(path.sep);
  const publicTarget = path.resolve(/* turbopackIgnore: true */ PUBLIC_UPLOAD_IMAGES_ROOT, relPath);
  const legacyTarget = path.resolve(/* turbopackIgnore: true */ UPLOAD_IMAGES_ROOT, relPath);

  const isPublicSafe =
    publicTarget === PUBLIC_UPLOAD_IMAGES_ROOT ||
    publicTarget.startsWith(`${PUBLIC_UPLOAD_IMAGES_ROOT}${path.sep}`);
  const isLegacySafe =
    legacyTarget === UPLOAD_IMAGES_ROOT ||
    legacyTarget.startsWith(`${UPLOAD_IMAGES_ROOT}${path.sep}`);
  if (!isPublicSafe || !isLegacySafe) return new NextResponse('Not found', { status: 404 });

  const ext = path.extname(legacyTarget).toLowerCase();
  const type = contentTypes[ext];
  if (!type) return new NextResponse('Not found', { status: 404 });

  const isSvg = type === 'image/svg+xml' || ext === '.svg';
  const buildHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': type,
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      'X-Content-Type-Options': 'nosniff',
    };
    if (isSvg) {
      headers['Content-Disposition'] = 'attachment';
      headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
    }
    return headers;
  };

  for (const candidate of [publicTarget, legacyTarget]) {
    try {
      const body = await readFile(candidate);
      return new NextResponse(body, { headers: buildHeaders() });
    } catch {
      // Try next local directory
    }
  }

  // Fallback for serverless deployments (e.g. Vercel) or uncached archival files
  const encodedPath = segments.map((seg) => encodeURIComponent(seg)).join('/');
  return NextResponse.redirect(`${LEGACY_MEDIA_ORIGIN}/upload_images/${encodedPath}`, {
    status: 307,
    headers: {
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
