import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import {
  getProtectedProductIdsForImagePath,
  isRequestAuthorizedForProtectedProductIds,
} from '@/server/media/protectedProductDownloads';

const PUBLIC_IMAGE_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'images');
const IMAGE_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'images');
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

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  const relPath = segments.join(path.sep);
  const posixRelPath = segments.join('/');
  const isDownload = new URL(request.url).searchParams.get('download') === '1';
  const publicTarget = path.resolve(/* turbopackIgnore: true */ PUBLIC_IMAGE_ROOT, relPath);
  const legacyTarget = path.resolve(/* turbopackIgnore: true */ IMAGE_ROOT, relPath);

  const isPublicSafe = publicTarget === PUBLIC_IMAGE_ROOT || publicTarget.startsWith(`${PUBLIC_IMAGE_ROOT}${path.sep}`);
  const isLegacySafe = legacyTarget === IMAGE_ROOT || legacyTarget.startsWith(`${IMAGE_ROOT}${path.sep}`);
  if (!isPublicSafe || !isLegacySafe) return new NextResponse('Not found', { status: 404 });

  const ext = path.extname(legacyTarget).toLowerCase();
  const isLegacyTienichExe =
    ext === '.exe' &&
    segments[0] === 'upload_file' &&
    segments[1] === 'legacy_tienich' &&
    segments.length === 3;
  const type = isLegacyTienichExe ? 'application/octet-stream' : contentTypes[ext];
  if (!type) return new NextResponse('Not found', { status: 404 });

  const safeDownloadName = path.basename(legacyTarget).replace(/["\r\n\\/]/g, '_') || 'download';
  const isSvg = type === 'image/svg+xml' || ext === '.svg';

  let isProtectedAsset = false;
  if (segments[0]?.toLowerCase() === 'upload_file' && !type.startsWith('image/')) {
    const protectedIds = await getProtectedProductIdsForImagePath(posixRelPath);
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

  const cacheControl = isProtectedAsset
    ? 'private, no-store'
    : 'public, max-age=86400, stale-while-revalidate=604800';

  const buildHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': type,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    };
    if (isSvg) {
      headers['Content-Disposition'] = 'attachment';
      headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
    } else if (isLegacyTienichExe || isDownload) {
      headers['Content-Disposition'] = `attachment; filename="${safeDownloadName}"`;
    }
    return headers;
  };

  for (const candidate of [publicTarget, legacyTarget]) {
    try {
      const body = await readFile(candidate);
      return new NextResponse(body, { headers: buildHeaders() });
    } catch {
      // Try next location
    }
  }

  // Fallback for serverless deployments (e.g. Vercel) where local root /images/ is not bundled:
  // redirect legacy media paths to canonical cic.com.vn origin.
  const mappedLegacyUrl = LEGACY_TIENICH_FALLBACK_MAP[posixRelPath];
  if (mappedLegacyUrl) {
    return NextResponse.redirect(mappedLegacyUrl, {
      status: 307,
      headers: {
        'Cache-Control': cacheControl,
      },
    });
  }

  const encodedPath = segments.map((seg) => encodeURIComponent(seg)).join('/');
  return NextResponse.redirect(`${LEGACY_MEDIA_ORIGIN}/images/${encodedPath}`, {
    status: 307,
    headers: {
      'Cache-Control': cacheControl,
    },
  });
}
