import 'server-only';
import nodemailer from 'nodemailer';
import type { ResolvedMailRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import { assertSafeSmtpHost } from '@/server/security/smtpHostGuard';
import { redactSensitiveText } from '@/server/crypto/redact';
import type { IEmailProvider, ProviderSendInput, ProviderSendOutcome } from '../types';

function normalizeRecipientAddresses(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const normalized: string[] = [];
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) {
      normalized.push(item.trim());
    } else if (item && typeof item === 'object' && 'address' in item) {
      const addr = (item as { address?: unknown }).address;
      if (typeof addr === 'string' && addr.trim()) {
        normalized.push(addr.trim());
      }
    }
  }
  return Array.from(new Set(normalized));
}

export class SmtpEmailProvider implements IEmailProvider {
  readonly name = 'smtp' as const;
  readonly displayName = 'SMTP';
  private readonly cfg: ResolvedMailRuntimeConfig;

  constructor(cfg: ResolvedMailRuntimeConfig) {
    this.cfg = cfg;
  }

  describeTarget(): string {
    return `${this.cfg.host}:${this.cfg.port} (${this.cfg.secure ? 'SSL/TLS' : 'STARTTLS / Plain'})`;
  }

  private createTransporter() {
    if (!this.cfg.isConfigured) return null;
    return nodemailer.createTransport({
      host: this.cfg.host,
      port: this.cfg.port,
      secure: this.cfg.secure,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: {
        user: this.cfg.user,
        pass: this.cfg.pass,
      },
    });
  }

  private sanitizeError(raw: unknown, fallback: string): string {
    const message = raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : fallback;
    return redactSensitiveText(message || fallback, [this.cfg.pass, this.cfg.user]).slice(0, 500);
  }

  async verify(): Promise<{ ok: boolean; error?: string }> {
    const transporter = this.createTransporter();
    if (!transporter) {
      return {
        ok: false,
        error: 'SMTP chưa được cấu hình đủ Host / Username / Password trong CMS hoặc ENV.',
      };
    }

    try {
      await assertSafeSmtpHost(this.cfg.host, { requireDnsResolution: false });
      await transporter.verify();
      return { ok: true };
    } catch (error: unknown) {
      return {
        ok: false,
        error: this.sanitizeError(error, 'Không thể kết nối máy chủ SMTP'),
      };
    }
  }

  async send(input: ProviderSendInput): Promise<ProviderSendOutcome> {
    const transporter = this.createTransporter();
    if (!transporter) {
      return {
        provider: this.name,
        status: 'failed',
        accepted: [],
        rejected: input.to,
        error: 'SMTP chưa được cấu hình đủ Host / Username / Password.',
      };
    }

    try {
      await assertSafeSmtpHost(this.cfg.host, { requireDnsResolution: false });

      const info = await transporter.sendMail({
        from: { name: input.fromName, address: input.fromAddress },
        to: input.to,
        bcc: input.bcc.length > 0 ? input.bcc : undefined,
        subject: input.subject,
        html: input.html,
        text: input.text,
        replyTo: input.replyTo || input.fromAddress,
      });

      const accepted = normalizeRecipientAddresses(info.accepted);
      const rejected = normalizeRecipientAddresses(info.rejected);
      const previewUrl = nodemailer.getTestMessageUrl(info);
      const rawResponse: Record<string, unknown> = {
        response: typeof info.response === 'string' ? info.response : undefined,
        envelope: info.envelope ?? undefined,
        accepted,
        rejected,
      };

      if (accepted.length === 0) {
        const suffix = rejected.length > 0 ? ` (${rejected.join(', ')})` : '';
        return {
          provider: this.name,
          status: 'failed',
          providerMessageId: info.messageId,
          accepted,
          rejected,
          previewUrl,
          error: `Máy chủ SMTP không chấp nhận người nhận nào${suffix}.`,
          rawResponse,
        };
      }

      if (rejected.length > 0) {
        return {
          provider: this.name,
          status: 'failed',
          providerMessageId: info.messageId,
          accepted,
          rejected,
          previewUrl,
          error: `Máy chủ SMTP từ chối người nhận: ${rejected.join(', ')}`,
          rawResponse,
        };
      }

      return {
        provider: this.name,
        status: 'sent',
        providerMessageId: info.messageId,
        accepted,
        rejected,
        previewUrl,
        rawResponse,
      };
    } catch (error: unknown) {
      const safeError = this.sanitizeError(error, 'Failed to send email via SMTP transporter');
      console.error('[Email Provider SMTP Error]', safeError);
      return {
        provider: this.name,
        status: 'failed',
        accepted: [],
        rejected: input.to,
        error: safeError,
      };
    }
  }
}
