import nodemailer from 'nodemailer';
import {
  resolveMailRuntimeConfig,
  type ResolvedMailRuntimeConfig,
} from '@/features/system-settings/server/integrationsResolver';
import { assertSafeSmtpHost } from '@/server/security/smtpHostGuard';
import { redactSensitiveText } from '@/server/crypto/redact';
import { escapeHtml } from './tokens';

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

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  bcc?: string | string[];
  replyTo?: string;
}

export interface SendMailResult {
  success: boolean;
  messageId?: string;
  simulated?: boolean;
  previewUrl?: string | false;
  error?: string;
}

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

function createTransporterFromConfig(cfg: ResolvedMailRuntimeConfig) {
  if (!cfg.isConfigured) return null;
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export async function getResolvedAdminNotificationEmail(): Promise<string> {
  const cfg = await resolveMailRuntimeConfig();
  return cfg.adminNotificationEmail || cfg.fromAddress || 'nampt@cic.com.vn';
}

export async function verifyAndSendTestEmail(recipientEmail: string): Promise<SendMailResult> {
  const cfg = await resolveMailRuntimeConfig();
  const transporter = createTransporterFromConfig(cfg);
  if (!transporter) {
    return {
      success: false,
      simulated: true,
      error: 'SMTP chưa được cấu hình đủ Host / Username / Password trong CMS hoặc ENV.',
    };
  }

  try {
    await assertSafeSmtpHost(cfg.host, { requireDnsResolution: false });
    await transporter.verify();
    const safeHost = escapeHtml(cfg.host);
    const info = await transporter.sendMail({
      from: { name: cfg.fromName, address: cfg.fromAddress },
      to: recipientEmail,
      subject: '[CIC CMS] Kiểm tra kết nối Email SMTP thành công',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h3 style="color: #ea580c; margin-top: 0;">Kiểm tra cấu hình Email SMTP — CIC CMS</h3>
          <p>Email này được gửi thử nghiệm thành công từ trang <strong>Cấu hình Hệ thống (/cms/settings)</strong>.</p>
          <p style="font-size: 13px; color: #475569;">Máy chủ SMTP: <code>${safeHost}:${cfg.port}</code> (${cfg.secure ? 'SSL/TLS' : 'STARTTLS / Plain'})</p>
        </div>
      `,
      text: `Kiem tra cau hinh Email SMTP thanh cong tu CIC CMS (${cfg.host}:${cfg.port}).`,
      replyTo: cfg.fromAddress,
    });
    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info),
    };
  } catch (error: unknown) {
    const rawMsg = error instanceof Error ? error.message : 'Không thể kết nối máy chủ SMTP';
    return {
      success: false,
      simulated: false,
      error: redactSensitiveText(rawMsg, [cfg.pass, cfg.user]).slice(0, 240),
    };
  }
}

export async function sendEmail({ to, subject, html, text, bcc, replyTo }: SendMailOptions): Promise<SendMailResult> {
  const cfg = await resolveMailRuntimeConfig();
  const fromName = cfg.fromName || 'CIC Technology & Consultancy';
  const fromAddress = cfg.fromAddress || 'noreply@cic.com.vn';
  const hasExplicitAdminBcc =
    cfg.sources.adminNotificationEmail === 'cms' || Boolean(process.env.ADMIN_NOTIFICATION_EMAIL?.trim());
  const configuredAdminBcc = hasExplicitAdminBcc ? cfg.adminNotificationEmail : undefined;
  const effectiveBcc =
    bcc ?? (configuredAdminBcc && !Array.isArray(to) && to !== configuredAdminBcc ? configuredAdminBcc : undefined);

  const transporter = createTransporterFromConfig(cfg);

  // If SMTP is not configured, simulate safely
  if (!transporter) {
    console.info(
      `[Email Transporter (Simulated)]\nTo: ${Array.isArray(to) ? to.join(', ') : to}\nSubject: ${subject}\nBCC: ${effectiveBcc || 'none'}\nLength: ${(html || text || '').length} chars`
    );
    return {
      success: true,
      simulated: true,
      messageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
  }

  try {
    await assertSafeSmtpHost(cfg.host, { requireDnsResolution: false });
    const info = await transporter.sendMail({
      from: { name: fromName, address: fromAddress },
      to,
      subject,
      html: html || (text ? `<pre>${text}</pre>` : ''),
      text: text || (html ? html.replace(/<[^>]+>/g, ' ') : ''),
      bcc: effectiveBcc,
      replyTo: replyTo || fromAddress,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);

    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
      previewUrl,
    };
  } catch (error: any) {
    const safeMessage = redactSensitiveText(
      error?.message || 'Failed to send email via SMTP transporter',
      [cfg.pass, cfg.user]
    );
    console.error('[Email Transporter Error]', safeMessage);
    return {
      success: false,
      error: safeMessage,
    };
  }
}
