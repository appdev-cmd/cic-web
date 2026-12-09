import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { getEmailLogById } from '@/lib/email/logs';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'email_templates', 'view') && !can(principal, 'contents', 'view')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const numericId = Number(id);
    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: 'ID nhật ký email không hợp lệ.' }, { status: 400 });
    }

    const log = await getEmailLogById(numericId);
    if (!log) {
      return NextResponse.json({ error: 'Không tìm thấy bản ghi nhật ký email.' }, { status: 404 });
    }

    return NextResponse.json({ log });
  } catch (err: unknown) {
    return createSafeErrorResponse(err, 'Lỗi khi tải chi tiết nhật ký email.');
  }
}
