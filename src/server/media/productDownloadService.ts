import 'server-only';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { MEDIA_BUCKET } from '@/shared/constants/media';
import { getPostgresClient } from '@/server/db/postgres';
import {
  MEDIA_CONTENT_TYPES,
  tryReadSafeLocalMedia,
} from '@/server/media/localMediaResponder';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import {
  extractProductDownloadDocuments,
  type ProductDownloadDocument,
} from '@/shared/lib/productDownloads';

const PUBLIC_IMAGE_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'images');
const IMAGE_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'images');
const LOCAL_UPLOAD_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads'),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads'),
];
const LOCAL_UPLOAD_MEDIA_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'uploads', MEDIA_BUCKET),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads', MEDIA_BUCKET),
];

const LEGACY_MEDIA_ORIGIN = 'https://www.cic.com.vn';
const LEGACY_TIENICH_FALLBACK_MAP: Record<string, string> = {
  'upload_file/legacy_tienich/CaiDatKhoa.exe':
    'https://www.cic.com.vn/download/TienIch/KhoaCung/CaiDatKhoa.exe',
  'upload_file/legacy_tienich/MBW-GUIDE.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/MBW-GUIDE.pdf',
  'upload_file/legacy_tienich/MCW_HDSD.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/MCW_HDSD.pdf',
  'upload_file/legacy_tienich/VinaSASHD1.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/VinaSASHD1.pdf',
  'upload_file/legacy_tienich/HDSD-stCAD-4.1.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/HDSD%20stCAD%204.1.pdf',
  'upload_file/legacy_tienich/Huong-dan-su-dung-VNS.doc':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/Huong%20dan%20su%20dung%20VNS.doc',
  'upload_file/legacy_tienich/Escon15_HDSD.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/Escon15_HDSD.pdf',
  'upload_file/legacy_tienich/Huong-dan-KIW2005.pdf':
    'https://www.cic.com.vn/download/TienIch/Huongdansudung/Huong%20dan%20KIW2005.pdf',
  'upload_file/legacy_tienich/rdwdemov6setup.exe':
    'https://www.cic.com.vn/sites/default/files/rdwdemov6setup.exe',
};

function sanitizeHeaderFilename(rawName: string): string {
  const cleaned = rawName.replace(/["\r\n\\/]/g, '_').trim();
  return cleaned || 'download';
}

function buildPrivateAttachmentHeaders(
  contentType: string,
  filename: string,
): Record<string, string> {
  return {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${sanitizeHeaderFilename(filename)}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
}

async function resolvePublishedProductDocuments(
  productId: number,
  locale: 'vi' | 'en',
): Promise<ProductDownloadDocument[] | null> {
  const sql = getPostgresClient();
  const rows = await sql<Record<string, unknown>[]>`
    SELECT id,
      file_name1, file_download1, link_download1,
      file_name2, file_download2, link_download2,
      file_name3, file_download3, link_download3,
      file_name4, file_download4, link_download4,
      file_name5, file_download5, link_download5,
      file_name6, file_download6, link_download6,
      file_catalogue, file_price, link_catalogue,
      file_driver_name, file_driver, link_driver
    FROM cic_products
    WHERE id = ${productId}
      AND published = true
      AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  return extractProductDownloadDocuments(row, locale);
}

async function serveInternalImagePath(internalUrl: string): Promise<NextResponse> {
  const cleanPathname = internalUrl.split('?')[0].split('#')[0];
  const segments = cleanPathname.replace(/^\/images\//, '').split('/').filter(Boolean);
  if (segments.length === 0) {
    return NextResponse.json({ error: 'Invalid file path' }, { status: 404 });
  }

  const relPath = segments.join(path.sep);
  const posixRelPath = segments.join('/');
  const publicTarget = path.resolve(/* turbopackIgnore: true */ PUBLIC_IMAGE_ROOT, relPath);
  const legacyTarget = path.resolve(/* turbopackIgnore: true */ IMAGE_ROOT, relPath);

  const isPublicSafe = publicTarget === PUBLIC_IMAGE_ROOT || publicTarget.startsWith(`${PUBLIC_IMAGE_ROOT}${path.sep}`);
  const isLegacySafe = legacyTarget === IMAGE_ROOT || legacyTarget.startsWith(`${IMAGE_ROOT}${path.sep}`);
  if (!isPublicSafe || !isLegacySafe) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const ext = path.extname(legacyTarget).toLowerCase();
  const isLegacyTienichExe =
    ext === '.exe' &&
    segments[0] === 'upload_file' &&
    segments[1] === 'legacy_tienich' &&
    segments.length === 3;
  const contentType = isLegacyTienichExe ? 'application/octet-stream' : MEDIA_CONTENT_TYPES[ext];
  if (!contentType) {
    return NextResponse.json({ error: 'Unsupported file type' }, { status: 404 });
  }

  const fileName = path.basename(legacyTarget);
  for (const candidate of [publicTarget, legacyTarget]) {
    try {
      const body = await readFile(candidate);
      return new NextResponse(new Uint8Array(body), {
        status: 200,
        headers: buildPrivateAttachmentHeaders(contentType, fileName),
      });
    } catch {
      // Try next directory or fallback origin
    }
  }

  const fallbackLegacyUrl =
    LEGACY_TIENICH_FALLBACK_MAP[posixRelPath] ??
    `${LEGACY_MEDIA_ORIGIN}/images/${segments.map((seg) => encodeURIComponent(seg)).join('/')}`;

  return NextResponse.redirect(fallbackLegacyUrl, {
    status: 302,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

async function serveInternalMediaAsset(assetLookup: string, fallbackName: string): Promise<NextResponse> {
  const sql = getPostgresClient();
  const rows = await sql<{ storage_path: string; mime_type: string | null; filename: string | null }[]>`
    SELECT storage_path, mime_type, filename
    FROM cic_media_assets
    WHERE (id::text = ${assetLookup} OR storage_path = ${assetLookup})
      AND deleted_at IS NULL
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Media asset not found' }, { status: 404 });
  }

  const { storage_path: storagePath, mime_type: mimeType, filename } = rows[0];
  const downloadFilename = filename || path.basename(storagePath) || fallbackName;
  const storageSegments = storagePath.replace(/^\/+/, '').split('/').filter(Boolean);

  const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_MEDIA_ROOTS, storageSegments, mimeType);
  if (localFile) {
    return new NextResponse(new Uint8Array(localFile.body), {
      status: 200,
      headers: buildPrivateAttachmentHeaders(localFile.contentType, downloadFilename),
    });
  }

  try {
    const { data, error } = await createSupabaseAdminClient()
      .storage.from(MEDIA_BUCKET)
      .download(storagePath);
    if (!error && data) {
      const buffer = Buffer.from(await data.arrayBuffer());
      const contentType = mimeType?.trim() || 'application/octet-stream';
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: buildPrivateAttachmentHeaders(contentType, downloadFilename),
      });
    }
  } catch {
    // Fallback to signed URL below if direct buffer download fails
  }

  try {
    const { data, error } = await createSupabaseAdminClient()
      .storage.from(MEDIA_BUCKET)
      .createSignedUrl(storagePath, 120, { download: sanitizeHeaderFilename(downloadFilename) });
    if (!error && data?.signedUrl) {
      return NextResponse.redirect(data.signedUrl, {
        status: 302,
        headers: { 'Cache-Control': 'private, no-store' },
      });
    }
  } catch {
    // Storage unavailable
  }

  return NextResponse.json(
    { error: 'Media asset unavailable locally or in storage' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
  );
}

async function serveInternalUploadPath(internalUrl: string, fallbackName: string): Promise<NextResponse> {
  const cleanPathname = internalUrl.split('?')[0].split('#')[0];
  const segments = cleanPathname.replace(/^\/uploads\//, '').split('/').filter(Boolean);
  const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_ROOTS, segments);
  if (localFile) {
    return new NextResponse(new Uint8Array(localFile.body), {
      status: 200,
      headers: buildPrivateAttachmentHeaders(localFile.contentType, path.basename(cleanPathname) || fallbackName),
    });
  }

  if (segments[0] === MEDIA_BUCKET && segments.length > 1) {
    return serveInternalMediaAsset(segments.slice(1).join('/'), fallbackName);
  }

  return NextResponse.json({ error: 'File not found' }, { status: 404 });
}

/**
 * Streams or safely redirects an authorized product document by product ID and document slot ID.
 */
export async function serveAuthorizedProductDocument(
  productId: number,
  docId: string,
  locale: 'vi' | 'en' = 'vi',
): Promise<NextResponse> {
  const documents = await resolvePublishedProductDocuments(productId, locale);
  if (!documents || documents.length === 0) {
    return NextResponse.json(
      { error: 'Product or documents not found' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const trimmedDocId = docId.trim();
  const targetDoc = trimmedDocId
    ? documents.find((doc) => doc.id === trimmedDocId)
    : documents[0];

  if (!targetDoc) {
    return NextResponse.json(
      { error: 'Requested document not found' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (/^https?:\/\//i.test(targetDoc.url)) {
    return NextResponse.redirect(targetDoc.url, {
      status: 302,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  if (targetDoc.url.startsWith('/images/')) {
    return serveInternalImagePath(targetDoc.url);
  }

  if (targetDoc.url.startsWith('/api/media/')) {
    const rawId = targetDoc.url.slice('/api/media/'.length).split('?')[0];
    return serveInternalMediaAsset(decodeURIComponent(rawId).trim(), targetDoc.name);
  }

  if (targetDoc.url.startsWith('/uploads/')) {
    return serveInternalUploadPath(targetDoc.url, targetDoc.name);
  }

  return NextResponse.json(
    { error: 'Unsupported document source' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
  );
}
