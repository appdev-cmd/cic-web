import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { listEmailLogs } from '@/lib/email/logs';
import type { EmailDeliveryStatus, EmailProviderName } from '@/lib/email/types';

export async function GET(request: NextRequest) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'email_templates', 'view') && !can(principal, 'contents', 'view')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page') || '1') || 1;
    const pageSize = Number(searchParams.get('pageSize') || '20') || 20;
    const status = (searchParams.get('status') || 'all') as EmailDeliveryStatus | 'all';
    const sourceModule = searchParams.get('sourceModule') || 'all';
    const provider = (searchParams.get('provider') || 'all') as EmailProviderName | 'all';
    const search = searchParams.get('search') || '';

    const data = await listEmailLogs({
      page,
      pageSize,
      status,
      sourceModule,
      provider,
      search,
    });

    return NextResponse.json(data);
  } catch (err: unknown) {
    return createSafeErrorResponse(err, 'Lỗi khi tải lịch sử gửi email.');
  }
}
