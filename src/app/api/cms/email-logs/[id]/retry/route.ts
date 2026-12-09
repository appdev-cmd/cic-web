import { NextRequest, NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { retryEmailLog } from '@/lib/email/transporter';
import { writeAuditEvent } from '@/server/audit/writer';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'email_templates', 'edit') && !can(principal, 'contents', 'edit')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const { log, result } = await retryEmailLog(id);

    await writeAuditEvent(principal, {
      action: AUDIT_ACTIONS.EMAIL_LOG_RETRIED,
      entityType: AUDIT_ENTITY_TYPES.EMAIL_LOG,
      entityId: log.id,
      entityTitle: log.subject,
      module: 'email_templates',
      workspace: log.workspace === 'en' ? 'en' : log.workspace === 'vi' ? 'vi' : 'global',
      result: result.success ? 'success' : 'failed',
      resultMessage: result.error,
      metadata: {
        provider: result.provider,
        status: result.status,
        messageId: result.messageId,
        attemptCount: log.attemptCount,
        toRecipients: log.toRecipients,
      },
    });

    return NextResponse.json({
      success: result.success,
      log,
      result,
    });
  } catch (err: unknown) {
    return createSafeErrorResponse(err, 'Lỗi khi gửi lại email.');
  }
}
