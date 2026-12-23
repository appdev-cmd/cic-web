import { NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { listKnownEmbedFormKeys } from '@/features/cta/server/queries';

export async function GET() {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (
      !principal.isAdministrator &&
      !can(principal, 'cta', 'view') &&
      !can(principal, 'contents', 'view')
    ) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const catalog = await listKnownEmbedFormKeys();
    return NextResponse.json({ catalog });
  } catch (err) {
    return createSafeErrorResponse(err, 'Không thể tải danh sách mã form nhúng đã dùng.');
  }
}
