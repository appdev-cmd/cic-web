import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { retrySubmissionDelivery } from '@/features/forms/server/mutations';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string; delId: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'edit')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id, subId, delId } = await params;
    const result = await retrySubmissionDelivery(id, subId, delId, principal);

    return NextResponse.json({
      success: result.status === 'success',
      result,
    });
  } catch (err: unknown) {
    return createSafeErrorResponse(err, 'Lỗi khi thử gửi lại chuyển phát.');
  }
}
