import 'server-only';
import { resolveMailRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import { AppError } from '@/server/errors';
import { escapeHtml } from './tokens';
import { resolveEmailProvider } from './providers';
import { claimEmailLogForRetry, getEmailLogById, recordEmailAttempt, updateEmailLogAttempt } from './logs';
import type { EmailLogDetail, ProviderSendOutcome, SendMailOptions, SendMailResult } from './types';

export type { SendMailOptions, SendMailResult } from './types';

function normalizeEmailArray(input: string | string[] | undefined): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : [input];
  const cleaned = rawList
    .flatMap((entry) => String(entry || '').split(','))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  return Array.from(new Set(cleaned));
}

function outcomeToResult(outcome: ProviderSendOutcome, logId?: string): SendMailResult {
  const isSent = outcome.status === 'sent';
  return {
    success: isSent,
    status: outcome.status,
    provider: outcome.provider,
    messageId: outcome.providerMessageId,
    logId,
    simulated: outcome.status === 'simulated',
    accepted: outcome.accepted,
    rejected: outcome.rejected,
    previewUrl: outcome.previewUrl,
    error: outcome.error,
  };
}

export async function getResolvedAdminNotificationEmail(): Promise<string> {
  const cfg = await resolveMailRuntimeConfig();
  return cfg.adminNotificationEmail || cfg.fromAddress || 'nampt@cic.com.vn';
}

export async function verifyAndSendTestEmail(recipientEmail: string): Promise<SendMailResult> {
  const cfg = await resolveMailRuntimeConfig();
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || 'noreply@cic.com.vn';
  const provider = resolveEmailProvider(cfg);
  const toRecipients = normalizeEmailArray(recipientEmail);

  const safeProviderLabel = escapeHtml(provider.displayName);
  const safeTargetLabel = escapeHtml(provider.describeTarget());
  const subject = `[CIC CMS] Kiểm tra kết nối Email ${provider.displayName} thành công`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h3 style="color: #ea580c; margin-top: 0;">Kiểm tra cấu hình Email ${safeProviderLabel} — CIC CMS</h3>
      <p>Email này được gửi thử nghiệm thành công từ trang <strong>Cấu hình Hệ thống (/cms/settings)</strong>.</p>
      <p style="font-size: 13px; color: #475569;">Kênh gửi (${safeProviderLabel}): <code>${safeTargetLabel}</code></p>
    </div>
  `;
  const text = `Kiem tra cau hinh Email ${provider.displayName} thanh cong tu CIC CMS (${provider.describeTarget()}).`;

  const meta = {
    sourceModule: 'system_test' as const,
    sourceEntityType: 'system_settings',
    sourceEntityId: `integrations:${provider.name}`,
    audience: 'system' as const,
  };

  if (provider.name === 'simulated') {
    const errorMessage = 'Máy chủ gửi email chưa được cấu hình đầy đủ trong CMS hoặc ENV.';
    const simulatedOutcome: ProviderSendOutcome = {
      provider: 'simulated',
      status: 'simulated',
      providerMessageId: `sim-test-${Date.now()}`,
      accepted: [],
      rejected: [],
      error: errorMessage,
      rawResponse: { simulated: true, testEmail: true },
    };
    const logId = await recordEmailAttempt({
      fromAddress,
      to: toRecipients,
      bcc: [],
      replyTo: fromAddress,
      subject,
      html,
      text,
      outcome: simulatedOutcome,
      metadata: meta,
    });
    return outcomeToResult(simulatedOutcome, logId);
  }

  const verifyResult = await provider.verify();
  if (!verifyResult.ok) {
    const failedOutcome: ProviderSendOutcome = {
      provider: provider.name,
      status: 'failed',
      accepted: [],
      rejected: toRecipients,
      error: verifyResult.error || `Không thể kết nối tới ${provider.displayName}.`,
      rawResponse: { stage: 'provider_verify' },
    };
    const logId = await recordEmailAttempt({
      fromAddress,
      to: toRecipients,
      bcc: [],
      replyTo: fromAddress,
      subject,
      html,
      text,
      outcome: failedOutcome,
      metadata: meta,
    });
    return outcomeToResult(failedOutcome, logId);
  }

  const outcome = await provider.send({
    fromName,
    fromAddress,
    to: toRecipients,
    bcc: [],
    replyTo: fromAddress,
    subject,
    html,
    text,
  });

  const logId = await recordEmailAttempt({
    fromAddress,
    to: toRecipients,
    bcc: [],
    replyTo: fromAddress,
    subject,
    html,
    text,
    outcome,
    metadata: meta,
  });

  return outcomeToResult(outcome, logId);
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  bcc,
  replyTo,
  metadata,
}: SendMailOptions): Promise<SendMailResult> {
  const cfg = await resolveMailRuntimeConfig();
  const provider = resolveEmailProvider(cfg);
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || 'noreply@cic.com.vn';

  const toRecipients = normalizeEmailArray(to);
  const hasExplicitAdminBcc =
    cfg.sources.adminNotificationEmail === 'cms' || Boolean(process.env.ADMIN_NOTIFICATION_EMAIL?.trim());
  const configuredAdminBcc = hasExplicitAdminBcc ? cfg.adminNotificationEmail.trim() : undefined;
  const isSensitiveAuthEmail = Boolean(metadata?.redactBody || metadata?.sourceModule === 'auth');

  const effectiveBcc = bcc !== undefined
    ? normalizeEmailArray(bcc)
    : isSensitiveAuthEmail
    ? []
    : configuredAdminBcc && toRecipients.length === 1 && toRecipients[0] !== configuredAdminBcc
    ? [configuredAdminBcc]
    : [];

  const resolvedHtml = html || (text ? `<pre>${escapeHtml(text)}</pre>` : '');
  const resolvedText = text || (html ? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');
  const resolvedReplyTo = replyTo || fromAddress;

  if (toRecipients.length === 0) {
    const failedOutcome: ProviderSendOutcome = {
      provider: provider.name,
      status: 'failed',
      accepted: [],
      rejected: [],
      error: 'Không có địa chỉ email người nhận hợp lệ.',
    };
    const logId = metadata?.skipLog
      ? undefined
      : await recordEmailAttempt({
          fromAddress,
          to: [],
          bcc: effectiveBcc,
          replyTo: resolvedReplyTo,
          subject,
          html: resolvedHtml,
          text: resolvedText,
          outcome: failedOutcome,
          metadata,
        });
    return outcomeToResult(failedOutcome, logId);
  }

  const outcome = await provider.send({
    fromName,
    fromAddress,
    to: toRecipients,
    bcc: effectiveBcc,
    replyTo: resolvedReplyTo,
    subject,
    html: resolvedHtml,
    text: resolvedText,
  });

  const logId = metadata?.skipLog
    ? undefined
    : await recordEmailAttempt({
        fromAddress,
        to: toRecipients,
        bcc: effectiveBcc,
        replyTo: resolvedReplyTo,
        subject,
        html: resolvedHtml,
        text: resolvedText,
        outcome,
        metadata,
      });

  return outcomeToResult(outcome, logId);
}

export async function retryEmailLog(
  logId: string | number
): Promise<{ log: EmailLogDetail; result: SendMailResult }> {
  const claimed = await claimEmailLogForRetry(logId);
  if (!claimed) {
    const existing = await getEmailLogById(logId);
    if (!existing) {
      throw new AppError('Không tìm thấy nhật ký email để gửi lại.', 'NOT_FOUND');
    }
    if (existing.status === 'queued') {
      throw new AppError(
        'Email này đang được gửi lại bởi một thao tác khác. Vui lòng chờ giây lát.',
        'CONFLICT'
      );
    }
    if (existing.metadata?.bodyRedacted || existing.sourceModule === 'auth') {
      throw new AppError(
        'Email bảo mật (tài khoản/mật khẩu) không lưu nội dung để gửi lại tự động. Vui lòng thao tác lại tại mục Người dùng.',
        'VALIDATION_ERROR'
      );
    }
    if (existing.status === 'sent' || existing.status === 'delivered') {
      throw new AppError('Email này đã được gửi thành công, không cần gửi lại.', 'VALIDATION_ERROR');
    }
    throw new AppError('Trạng thái hiện tại không cho phép gửi lại email này.', 'VALIDATION_ERROR');
  }

  const cfg = await resolveMailRuntimeConfig();
  const provider = resolveEmailProvider(cfg);
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || claimed.fromAddress || 'noreply@cic.com.vn';

  let outcome: ProviderSendOutcome;
  try {
    if (!claimed.toRecipients.length) {
      outcome = {
        provider: provider.name,
        status: 'failed',
        accepted: [],
        rejected: [],
        error: 'Bản ghi nhật ký không có người nhận hợp lệ.',
      };
    } else {
      const html = claimed.htmlBody || (claimed.textBody ? `<pre>${escapeHtml(claimed.textBody)}</pre>` : '');
      const text =
        claimed.textBody || (claimed.htmlBody ? claimed.htmlBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

      outcome = await provider.send({
        fromName,
        fromAddress,
        to: claimed.toRecipients,
        bcc: claimed.bccRecipients,
        replyTo: claimed.replyTo || fromAddress,
        subject: claimed.subject,
        html,
        text,
      });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Lỗi không xác định khi gửi lại email.';
    outcome = {
      provider: provider.name,
      status: 'failed',
      accepted: [],
      rejected: claimed.toRecipients,
      error: msg,
    };
  }

  await updateEmailLogAttempt(claimed.id, outcome);

  const updated = await getEmailLogById(claimed.id);
  if (!updated) {
    throw new AppError('Không thể đọc lại nhật ký email sau khi thử gửi lại.', 'UNEXPECTED');
  }

  return {
    log: updated,
    result: outcomeToResult(outcome, updated.id),
  };
}
