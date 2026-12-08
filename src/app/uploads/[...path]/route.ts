import path from 'node:path';
import { NextResponse } from 'next/server';
import { MEDIA_BUCKET } from '@/features/media/constants';
import {
  buildMediaResponseHeaders,
  MEDIA_CONTENT_TYPES,
  tryReadSafeLocalMedia,
} from '@/server/media/localMediaResponder';
import { createSupabaseAdminClient } from '@/server/supabase/admin';

const LOCAL_UPLOAD_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads'),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads'),
];

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_ROOTS, segments);
  if (localFile) {
    return new NextResponse(new Uint8Array(localFile.body), {
      status: 200,
      headers: buildMediaResponseHeaders(localFile.contentType, localFile.isSvg),
    });
  }

  // Hybrid fallback: if /uploads/cms-media/<storagePath> is not yet on disk, try signing from Supabase Storage
  if (segments[0] === MEDIA_BUCKET && segments.length > 1) {
    const storagePath = segments.slice(1).join('/');
    const ext = path.extname(storagePath).toLowerCase();
    const mimeType = MEDIA_CONTENT_TYPES[ext];
    if (!mimeType) {
      return new NextResponse('Not found', { status: 404 });
    }
    const isSvg = mimeType === 'image/svg+xml' || ext === '.svg';
    try {
      const { data, error } = await createSupabaseAdminClient()
        .storage.from(MEDIA_BUCKET)
        .createSignedUrl(storagePath, 43200, isSvg ? { download: true } : undefined);
      if (!error && data?.signedUrl) {
        return NextResponse.redirect(data.signedUrl, {
          status: 307,
          headers: buildMediaResponseHeaders(
            mimeType,
            isSvg,
            'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
          ),
        });
      }
    } catch {
      // Supabase Storage not configured on local-only production deployment
    }
  }

  return new NextResponse('Not found', { status: 404 });
}
