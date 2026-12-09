import 'server-only';
import type { IEmailProvider, ProviderSendInput, ProviderSendOutcome } from '../types';

export class SimulatedEmailProvider implements IEmailProvider {
  readonly name = 'simulated' as const;
  readonly displayName = 'Mô phỏng';

  describeTarget(): string {
    return 'Chưa cấu hình';
  }

  async verify(): Promise<{ ok: boolean; error?: string }> {
    return {
      ok: false,
      error: 'SMTP chưa được cấu hình đủ Host / Username / Password trong CMS hoặc ENV.',
    };
  }

  async send(input: ProviderSendInput): Promise<ProviderSendOutcome> {
    const messageId = `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    console.info(
      `[Email Provider (Simulated)] To: ${input.to.join(', ')} | BCC: ${input.bcc.join(', ') || 'none'} | Subject: ${input.subject}`
    );

    return {
      provider: this.name,
      status: 'simulated',
      providerMessageId: messageId,
      accepted: [],
      rejected: [],
      error: 'Chưa cấu hình máy chủ gửi email (SMTP). Email chỉ được mô phỏng, chưa gửi đi.',
      rawResponse: {
        simulated: true,
        reason: 'mail_provider_not_configured',
      },
    };
  }
}
