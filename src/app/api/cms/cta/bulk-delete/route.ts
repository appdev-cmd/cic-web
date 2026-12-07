import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { deleteCtas } from '@/features/cta/server/mutations';

export async function POST(request: NextRequest) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'cta', 'delete') && !can(principal, 'contents', 'delete')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const body = await request.json();
    const ids = Array.isArray(body.ids) ? body.ids : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: 'Danh sách ID không được rỗng.' }, { status: 400 });
    }

    const { count } = await deleteCtas(ids, principal);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    return createSafeErrorResponse(err, 'Không thể xóa danh sách CTA.');
  }
}
