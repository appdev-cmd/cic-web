import path from 'node:path';
import { NextResponse } from 'next/server';
import { MEDIA_BUCKET } from '@/features/media/constants';
import {
  buildMediaResponseHeaders,
  MEDIA_CONTENT_TYPES,
  tryReadSafeLocalMedia,
} from '@/server/media/localMediaResponder';
import {
  getProtectedProductIdsForUploadStoragePath,
  isRequestAuthorizedForProtectedProductIds,
} from '@/server/media/protectedProductDownloads';
import { createSupabaseAdminClient } from '@/server/supabase/admin';

const LOCAL_UPLOAD_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads'),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads'),
];

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  let isProtectedAsset = false;

  if (segments[0] === MEDIA_BUCKET && segments.length > 1) {
    const storagePath = segments.slice(1).join('/');
    const ext = path.extname(storagePath).toLowerCase();
    const mimeType = MEDIA_CONTENT_TYPES[ext];
    if (mimeType && !mimeType.startsWith('image/') && !mimeType.startsWith('video/')) {
      const protectedIds = await getProtectedProductIdsForUploadStoragePath(storagePath);
      if (protectedIds !== null) {
        isProtectedAsset = true;
        const authorized = await isRequestAuthorizedForProtectedProductIds(protectedIds);
        if (!authorized) {
          return NextResponse.json(
            { error: 'Tài liệu sản phẩm yêu cầu đăng ký thông tin trước khi tải.' },
            { status: 403, headers: { 'Cache-Control': 'no-store' } },
          );
        }
      }
    }
  }

  const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_ROOTS, segments);
  if (localFile) {
    return new NextResponse(new Uint8Array(localFile.body), {
      status: 200,
      headers: buildMediaResponseHeaders(
        localFile.contentType,
        localFile.isSvg,
        isProtectedAsset ? 'private, no-store' : undefined,
      ),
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
        .createSignedUrl(storagePath, isProtectedAsset ? 120 : 43200, isSvg ? { download: true } : undefined);
      if (!error && data?.signedUrl) {
        return NextResponse.redirect(data.signedUrl, {
          status: 307,
          headers: buildMediaResponseHeaders(
            mimeType,
            isSvg,
            isProtectedAsset ? 'private, no-store' : 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
          ),
        });
      }
    } catch {
      // Supabase Storage not configured on local-only production deployment
    }
  }

  return new NextResponse('Not found', { status: 404 });
}
