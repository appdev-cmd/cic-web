export type EmailProviderName = 'smtp' | 'resend' | 'simulated';

export type EmailDeliveryStatus =
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'bounced'
  | 'complained'
  | 'failed'
  | 'simulated';

export type EmailSourceModule =
  | 'form_submission'
  | 'contact'
  | 'customer_interaction'
  | 'event_registration'
  | 'customer_request_reassign'
  | 'auth'
  | 'system_test'
  | 'other';

export type EmailAudienceType = 'customer' | 'internal' | 'system';

export interface EmailLogMetadata {
  sourceModule?: EmailSourceModule;
  sourceEntityType?: string | null;
  sourceEntityId?: string | null;
  audience?: EmailAudienceType;
  templateId?: string | number | null;
  workspace?: 'vi' | 'en' | null;
  redactBody?: boolean;
  skipLog?: boolean;
  extra?: Record<string, unknown>;
}

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  bcc?: string | string[];
  replyTo?: string;
  metadata?: EmailLogMetadata;
}

export interface SendMailResult {
  success: boolean;
  status: EmailDeliveryStatus;
  provider: EmailProviderName;
  messageId?: string;
  logId?: string;
  simulated?: boolean;
  accepted?: string[];
  rejected?: string[];
  previewUrl?: string | false;
  error?: string;
}

export interface ProviderSendInput {
  fromName: string;
  fromAddress: string;
  to: string[];
  bcc: string[];
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

export interface ProviderSendOutcome {
  provider: EmailProviderName;
  status: EmailDeliveryStatus;
  providerMessageId?: string;
  accepted: string[];
  rejected: string[];
  previewUrl?: string | false;
  error?: string;
  rawResponse?: Record<string, unknown>;
}

export interface IEmailProvider {
  readonly name: EmailProviderName;
  readonly displayName: string;
  describeTarget(): string;
  verify(): Promise<{ ok: boolean; error?: string }>;
  send(input: ProviderSendInput): Promise<ProviderSendOutcome>;
}

export interface EmailWebhookEventRecord {
  eventId?: string;
  type: string;
  occurredAt: string;
  payload?: Record<string, unknown>;
}

export interface EmailWebhookEventInput {
  provider: EmailProviderName;
  providerMessageId: string;
  eventId?: string;
  eventType: 'delivered' | 'bounced' | 'complained';
  occurredAt?: string;
  errorMessage?: string;
  payload?: Record<string, unknown>;
}

export interface EmailLogSummary {
  id: string;
  provider: EmailProviderName;
  providerMessageId: string | null;
  status: EmailDeliveryStatus;
  fromAddress: string;
  toRecipients: string[];
  bccRecipients: string[];
  replyTo: string | null;
  subject: string;
  sourceModule: EmailSourceModule | string;
  sourceEntityType: string | null;
  sourceEntityId: string | null;
  audience: EmailAudienceType | null;
  workspace: 'vi' | 'en' | null;
  templateId: string | null;
  acceptedRecipients: string[];
  rejectedRecipients: string[];
  errorMessage: string | null;
  metadata: Record<string, unknown>;
  attemptCount: number;
  lastAttemptAt: string;
  sentAt: string | null;
  deliveredAt: string | null;
  bouncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogDetail extends EmailLogSummary {
  htmlBody: string | null;
  textBody: string | null;
  providerResponse: Record<string, unknown> | null;
  webhookEvents: EmailWebhookEventRecord[];
}

export interface EmailLogStats {
  total: number;
  sent: number;
  delivered: number;
  failed: number;
  simulated: number;
  bounced: number;
  complained: number;
}

export interface EmailLogListFilters {
  page?: number;
  pageSize?: number;
  status?: EmailDeliveryStatus | 'all';
  sourceModule?: string;
  provider?: EmailProviderName | 'all';
  search?: string;
}

export interface EmailLogListResult {
  logs: EmailLogSummary[];
  total: number;
  page: number;
  pageSize: number;
  stats: EmailLogStats;
}
