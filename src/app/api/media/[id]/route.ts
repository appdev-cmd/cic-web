import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { MEDIA_BUCKET } from '@/features/media/constants';
import { getPostgresClient } from '@/server/db/postgres';
import {
  buildMediaResponseHeaders,
  tryReadSafeLocalMedia,
} from '@/server/media/localMediaResponder';
import {
  getProtectedProductIdsForMediaAsset,
  isRequestAuthorizedForProtectedProductIds,
} from '@/server/media/protectedProductDownloads';
import { createSupabaseAdminClient } from '@/server/supabase/admin';

const MEDIA_CACHE_TTL_MS = 1800_000; // 30 mins
const signedUrlCache = new Map<string, { url: string; mimeType: string | null; expiresAt: number }>();

const LOCAL_UPLOAD_MEDIA_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads', MEDIA_BUCKET),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads', MEDIA_BUCKET),
];

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const decodedId = decodeURIComponent(id || '').trim();
    const variantParam = req.nextUrl.searchParams.get('variant')?.trim() || '';
    const isDownload = req.nextUrl.searchParams.get('download')?.trim() === '1';

    if (!decodedId) {
      return NextResponse.json({ error: 'Asset ID or path is required' }, { status: 400 });
    }

    let resolvedAssetId: string | null = null;
    let storagePath: string | null = null;
    let mimeType: string | null = null;
    let filename: string | null = null;

    // Strict lookup against cic_media_assets (and optional cic_media_variants),
    // always requiring parent deleted_at IS NULL.
    const sql = getPostgresClient();
    if (variantParam && /^\d+$/.test(variantParam)) {
      const variantRows = await sql<{ asset_id: number; storage_path: string; format: string | null }[]>`
        SELECT v.asset_id, v.storage_path, v.format
        FROM cic_media_variants v
        JOIN cic_media_assets a ON a.id = v.asset_id
        WHERE v.id = ${Number(variantParam)}
          AND (a.id::text = ${decodedId} OR a.storage_path = ${decodedId})
          AND a.deleted_at IS NULL
        LIMIT 1
      `;
      if (variantRows.length > 0) {
        resolvedAssetId = String(variantRows[0].asset_id);
        storagePath = variantRows[0].storage_path;
        const fmt = (variantRows[0].format || 'webp').toLowerCase();
        mimeType = fmt === 'jpg' ? 'image/jpeg' : `image/${fmt}`;
      }
    }

    if (!storagePath) {
      const rows = await sql<{ id: number; storage_path: string; mime_type: string | null; filename: string | null }[]>`
        SELECT id, storage_path, mime_type, filename
        FROM cic_media_assets
        WHERE (id::text = ${decodedId} OR storage_path = ${decodedId}) AND deleted_at IS NULL
        LIMIT 1
      `;
      if (rows.length > 0) {
        resolvedAssetId = String(rows[0].id);
        storagePath = rows[0].storage_path;
        mimeType = rows[0].mime_type;
        filename = rows[0].filename;
      }
    }

    if (!storagePath) {
      return NextResponse.json({ error: 'Media asset not found' }, { status: 404 });
    }

    let isProtectedAsset = false;
    const isMediaImageOrVideo = Boolean(
      mimeType && (mimeType.startsWith('image/') || mimeType.startsWith('video/')),
    );
    if (!isMediaImageOrVideo) {
      const protectedIds = await getProtectedProductIdsForMediaAsset(resolvedAssetId ?? storagePath);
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

    const safeDownloadName = (filename || path.basename(storagePath)).replace(/["\r\n\\/]/g, '_');

    // 1. Priority: serve exported local media files directly from disk (no external Supabase call needed)
    const storageSegments = storagePath.replace(/^\/+/, '').split('/').filter(Boolean);
    const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_MEDIA_ROOTS, storageSegments, mimeType);
    if (localFile) {
      const headers = buildMediaResponseHeaders(
        localFile.contentType,
        localFile.isSvg,
        isProtectedAsset ? 'private, no-store' : undefined,
      );
      if (isDownload && !localFile.isSvg) {
        headers['Content-Disposition'] = `attachment; filename="${safeDownloadName}"`;
      }
      return new NextResponse(new Uint8Array(localFile.body), {
        status: 200,
        headers,
      });
    }

    // 2. Fallback: sign live Supabase Storage URL (hybrid mode for newly uploaded CMS files)
    const isSvg = mimeType === 'image/svg+xml' || storagePath.toLowerCase().endsWith('.svg');
    if (!isProtectedAsset) {
      const cacheKey = `${variantParam ? `${decodedId}:v:${variantParam}` : decodedId}${isDownload ? ':dl' : ''}`;
      const cached = signedUrlCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.redirect(cached.url, {
          status: 307,
          headers: buildMediaResponseHeaders(
            cached.mimeType,
            isSvg,
            'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
          ),
        });
      }
    }

    let signedUrl: string | null = null;
    try {
      const downloadOption = isSvg ? { download: true } : isDownload ? { download: safeDownloadName || true } : undefined;
      const { data, error } = await createSupabaseAdminClient()
        .storage.from(MEDIA_BUCKET)
        .createSignedUrl(storagePath, isProtectedAsset ? 120 : 43200, downloadOption);
      if (!error && data?.signedUrl) {
        signedUrl = data.signedUrl;
      }
    } catch {
      // Supabase Storage env vars not configured on pure PostgreSQL/local-media deployments
      return NextResponse.json({ error: 'Media asset unavailable locally or in storage' }, { status: 404 });
    }

    if (!signedUrl) {
      return NextResponse.json({ error: 'Media asset not found in storage' }, { status: 404 });
    }

    if (!isProtectedAsset) {
      const cacheKey = `${variantParam ? `${decodedId}:v:${variantParam}` : decodedId}${isDownload ? ':dl' : ''}`;
      signedUrlCache.set(cacheKey, { url: signedUrl, mimeType, expiresAt: Date.now() + MEDIA_CACHE_TTL_MS });
    }

    return NextResponse.redirect(signedUrl, {
      status: 307,
      headers: buildMediaResponseHeaders(
        mimeType,
        isSvg,
        isProtectedAsset ? 'private, no-store' : 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
      ),
    });
  } catch (error) {
    console.error('Media resolver error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
