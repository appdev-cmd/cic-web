import { NextRequest, NextResponse } from 'next/server';
import { getCurrentCmsPrincipal } from '@/server/auth/guards';
import { verifyProductDownloadCookie } from '@/server/forms/thankYouGate';
import { serveAuthorizedProductDocument } from '@/server/media/productDownloadService';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rawId = (await params).id?.trim() ?? '';
  if (!/^\d+$/.test(rawId)) {
    return NextResponse.json(
      { error: 'Mã sản phẩm không hợp lệ.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const productId = Number(rawId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json(
      { error: 'Mã sản phẩm không hợp lệ.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const cookiePayload = await verifyProductDownloadCookie(productId);
  const cmsAdmin = cookiePayload ? null : await getCurrentCmsPrincipal().catch(() => null);

  if (!cookiePayload && !cmsAdmin) {
    return NextResponse.json(
      { error: 'Vui lòng điền thông tin đăng ký trước khi tải tài liệu.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const docId = request.nextUrl.searchParams.get('doc') ?? '';
  const locale = request.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'vi';

  return serveAuthorizedProductDocument(productId, docId, locale);
}
