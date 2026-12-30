import path from 'node:path';
import { NextResponse } from 'next/server';
import {
  buildLegacyMediaFallbackResponse,
  buildMediaResponseHeaders,
  tryReadSafeLocalMedia,
} from '@/server/media/localMediaResponder';

const LOCAL_UPLOAD_IMAGE_ROOTS = [
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'public', 'upload_images'),
  path.resolve(/* turbopackIgnore: true */ process.cwd(), 'upload_images'),
];

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  const localFile = await tryReadSafeLocalMedia(LOCAL_UPLOAD_IMAGE_ROOTS, segments);
  if (localFile) {
    return new NextResponse(new Uint8Array(localFile.body), {
      status: 200,
      headers: buildMediaResponseHeaders(localFile.contentType, localFile.isSvg),
    });
  }

  const encodedPath = segments.map((seg) => encodeURIComponent(seg)).join('/');
  return buildLegacyMediaFallbackResponse(request, `/upload_images/${encodedPath}`);
}
