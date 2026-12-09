import nodemailer from 'nodemailer';
import { resolveMailRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import { AppError } from '@/server/errors';
import { escapeHtml } from './tokens';
import { resolveEmailProvider } from './providers';
import { getEmailLogById, recordEmailAttempt, updateEmailLogAttempt } from './logs';
import type { EmailLogDetail, ProviderSendOutcome, SendMailOptions, SendMailResult } from './types';

export type { SendMailOptions, SendMailResult } from './types';

const isConfigured = Boolean(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

export const mailTransporter = isConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

export function getMailTransporter() {
  const configured = Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );
  if (!configured) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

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

  const safeHost = escapeHtml(cfg.host || 'not-configured');
  const subject = '[CIC CMS] Kiểm tra kết nối Email SMTP thành công';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h3 style="color: #ea580c; margin-top: 0;">Kiểm tra cấu hình Email SMTP — CIC CMS</h3>
      <p>Email này được gửi thử nghiệm thành công từ trang <strong>Cấu hình Hệ thống (/cms/settings)</strong>.</p>
      <p style="font-size: 13px; color: #475569;">Máy chủ SMTP: <code>${safeHost}:${cfg.port}</code> (${cfg.secure ? 'SSL/TLS' : 'STARTTLS / Plain'})</p>
    </div>
  `;
  const text = `Kiem tra cau hinh Email SMTP thanh cong tu CIC CMS (${cfg.host}:${cfg.port}).`;

  const meta = {
    sourceModule: 'system_test' as const,
    sourceEntityType: 'system_settings',
    sourceEntityId: 'integrations:smtp',
    audience: 'system' as const,
  };

  if (provider.name === 'simulated') {
    const errorMessage = 'SMTP chưa được cấu hình đủ Host / Username / Password trong CMS hoặc ENV.';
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
      error: verifyResult.error || 'Không thể kết nối máy chủ SMTP.',
      rawResponse: { stage: 'smtp_verify' },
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
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || 'noreply@cic.com.vn';

  const toRecipients = normalizeEmailArray(to);
  const hasExplicitAdminBcc =
    cfg.sources.adminNotificationEmail === 'cms' || Boolean(process.env.ADMIN_NOTIFICATION_EMAIL?.trim());
  const configuredAdminBcc = hasExplicitAdminBcc ? cfg.adminNotificationEmail.trim() : undefined;

  const effectiveBcc = bcc !== undefined
    ? normalizeEmailArray(bcc)
    : configuredAdminBcc && toRecipients.length === 1 && toRecipients[0] !== configuredAdminBcc
    ? [configuredAdminBcc]
    : [];

  const resolvedHtml = html || (text ? `<pre>${escapeHtml(text)}</pre>` : '');
  const resolvedText = text || (html ? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');
  const resolvedReplyTo = replyTo || fromAddress;

  if (toRecipients.length === 0) {
    const failedOutcome: ProviderSendOutcome = {
      provider: cfg.isConfigured ? 'smtp' : 'simulated',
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

  const provider = resolveEmailProvider(cfg);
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
  const existing = await getEmailLogById(logId);
  if (!existing) {
    throw new AppError('Không tìm thấy nhật ký email để gửi lại.', 'NOT_FOUND');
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

  if (!existing.toRecipients.length) {
    throw new AppError('Bản ghi nhật ký không có người nhận hợp lệ.', 'VALIDATION_ERROR');
  }

  const cfg = await resolveMailRuntimeConfig();
  const provider = resolveEmailProvider(cfg);
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || existing.fromAddress || 'noreply@cic.com.vn';

  const html = existing.htmlBody || (existing.textBody ? `<pre>${escapeHtml(existing.textBody)}</pre>` : '');
  const text = existing.textBody || (existing.htmlBody ? existing.htmlBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

  const outcome = await provider.send({
    fromName,
    fromAddress,
    to: existing.toRecipients,
    bcc: existing.bccRecipients,
    replyTo: existing.replyTo || fromAddress,
    subject: existing.subject,
    html,
    text,
  });

  await updateEmailLogAttempt(existing.id, outcome);

  const updated = await getEmailLogById(existing.id);
  if (!updated) {
    throw new AppError('Không thể đọc lại nhật ký email sau khi thử gửi lại.', 'UNEXPECTED');
  }

  return {
    log: updated,
    result: outcomeToResult(outcome, updated.id),
  };
}
