import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type {
  EmailAudienceType,
  EmailDeliveryStatus,
  EmailLogDetail,
  EmailLogListFilters,
  EmailLogListResult,
  EmailLogMetadata,
  EmailLogStats,
  EmailLogSummary,
  EmailProviderName,
  EmailWebhookEventInput,
  EmailWebhookEventRecord,
  ProviderSendOutcome,
} from './types';

type EmailLogRow = {
  id: string | number;
  provider: EmailProviderName;
  provider_message_id: string | null;
  status: EmailDeliveryStatus;
  from_address: string;
  to_recipients: string[] | null;
  bcc_recipients: string[] | null;
  reply_to: string | null;
  subject: string;
  html_body: string | null;
  text_body: string | null;
  source_module: string;
  source_entity_type: string | null;
  source_entity_id: string | null;
  audience: EmailAudienceType | null;
  workspace: 'vi' | 'en' | null;
  template_id: string | number | null;
  accepted_recipients: string[] | null;
  rejected_recipients: string[] | null;
  error_message: string | null;
  provider_response: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  attempt_count: number;
  last_attempt_at: Date | string;
  sent_at: Date | string | null;
  delivered_at: Date | string | null;
  bounced_at: Date | string | null;
  webhook_events: EmailWebhookEventRecord[] | null;
  created_at: Date | string;
  updated_at: Date | string;
};

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function parseWebhookEvents(value: unknown): EmailWebhookEventRecord[] {
  if (Array.isArray(value)) return value as EmailWebhookEventRecord[];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed as EmailWebhookEventRecord[];
    } catch {
      return [];
    }
  }
  return [];
}

function mapSummaryRow(row: EmailLogRow): EmailLogSummary {
  return {
    id: String(row.id),
    provider: row.provider,
    providerMessageId: row.provider_message_id,
    status: row.status,
    fromAddress: row.from_address,
    toRecipients: Array.isArray(row.to_recipients) ? row.to_recipients : [],
    bccRecipients: Array.isArray(row.bcc_recipients) ? row.bcc_recipients : [],
    replyTo: row.reply_to,
    subject: row.subject,
    sourceModule: row.source_module,
    sourceEntityType: row.source_entity_type,
    sourceEntityId: row.source_entity_id,
    audience: row.audience,
    workspace: row.workspace,
    templateId: row.template_id !== null && row.template_id !== undefined ? String(row.template_id) : null,
    acceptedRecipients: Array.isArray(row.accepted_recipients) ? row.accepted_recipients : [],
    rejectedRecipients: Array.isArray(row.rejected_recipients) ? row.rejected_recipients : [],
    errorMessage: row.error_message,
    metadata: parseJsonObject(row.metadata),
    attemptCount: Number(row.attempt_count || 1),
    lastAttemptAt: toIso(row.last_attempt_at) || new Date().toISOString(),
    sentAt: toIso(row.sent_at),
    deliveredAt: toIso(row.delivered_at),
    bouncedAt: toIso(row.bounced_at),
    createdAt: toIso(row.created_at) || new Date().toISOString(),
    updatedAt: toIso(row.updated_at) || new Date().toISOString(),
  };
}

function mapDetailRow(row: EmailLogRow): EmailLogDetail {
  return {
    ...mapSummaryRow(row),
    htmlBody: row.html_body,
    textBody: row.text_body,
    providerResponse: row.provider_response ? parseJsonObject(row.provider_response) : null,
    webhookEvents: parseWebhookEvents(row.webhook_events),
  };
}

function parseTemplateId(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export interface RecordEmailAttemptInput {
  fromAddress: string;
  to: string[];
  bcc: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  outcome: ProviderSendOutcome;
  metadata?: EmailLogMetadata;
}

export async function recordEmailAttempt(input: RecordEmailAttemptInput): Promise<string | undefined> {
  try {
    const sql = getPostgresClient();
    const meta = input.metadata || {};
    const sourceModule = meta.sourceModule || 'other';
    const shouldRedact = Boolean(meta.redactBody || sourceModule === 'auth');

    const storedHtml = shouldRedact ? null : input.html;
    const storedText = shouldRedact ? null : input.text;
    const storedMetadata: Record<string, unknown> = {
      ...(meta.extra || {}),
      ...(shouldRedact ? { bodyRedacted: true } : {}),
    };

    const templateIdNum = parseTemplateId(meta.templateId);
    const sentAt = input.outcome.status === 'sent' ? new Date() : null;

    const [inserted] = await sql<Array<{ id: string | number }>>`
      INSERT INTO public.cic_email_logs (
        provider,
        provider_message_id,
        status,
        from_address,
        to_recipients,
        bcc_recipients,
        reply_to,
        subject,
        html_body,
        text_body,
        source_module,
        source_entity_type,
        source_entity_id,
        audience,
        workspace,
        template_id,
        accepted_recipients,
        rejected_recipients,
        error_message,
        provider_response,
        metadata,
        attempt_count,
        last_attempt_at,
        sent_at,
        created_at,
        updated_at
      ) VALUES (
        ${input.outcome.provider},
        ${input.outcome.providerMessageId ?? null},
        ${input.outcome.status},
        ${input.fromAddress},
        ${sql.array(input.to, 1009)},
        ${sql.array(input.bcc, 1009)},
        ${input.replyTo ?? null},
        ${input.subject.slice(0, 500)},
        ${storedHtml},
        ${storedText},
        ${sourceModule},
        ${meta.sourceEntityType ?? null},
        ${meta.sourceEntityId ?? null},
        ${meta.audience ?? null},
        ${meta.workspace ?? null},
        ${templateIdNum},
        ${sql.array(input.outcome.accepted, 1009)},
        ${sql.array(input.outcome.rejected, 1009)},
        ${input.outcome.error ? input.outcome.error.slice(0, 1000) : null},
        ${input.outcome.rawResponse ? sql.json(input.outcome.rawResponse as never) : null},
        ${sql.json(storedMetadata as never)},
        1,
        now(),
        ${sentAt},
        now(),
        now()
      )
      RETURNING id
    `;

    return inserted?.id !== undefined ? String(inserted.id) : undefined;
  } catch (err) {
    console.error('[EmailLogs] Failed to record email log:', err);
    return undefined;
  }
}

export async function updateEmailLogAttempt(logId: string | number, outcome: ProviderSendOutcome): Promise<void> {
  const numericId = Number(logId);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return;

  const sql = getPostgresClient();
  const isSent = outcome.status === 'sent';

  await sql`
    UPDATE public.cic_email_logs
    SET
      provider = ${outcome.provider},
      provider_message_id = ${outcome.providerMessageId ?? null},
      status = ${outcome.status},
      accepted_recipients = ${sql.array(outcome.accepted, 1009)},
      rejected_recipients = ${sql.array(outcome.rejected, 1009)},
      error_message = ${outcome.error ? outcome.error.slice(0, 1000) : null},
      provider_response = ${outcome.rawResponse ? sql.json(outcome.rawResponse as never) : null},
      attempt_count = attempt_count + 1,
      last_attempt_at = now(),
      sent_at = CASE WHEN ${isSent} THEN COALESCE(sent_at, now()) ELSE sent_at END,
      updated_at = now()
    WHERE id = ${numericId}
  `;
}

/**
 * Atomically claims an eligible email log row for retry by setting status = 'queued'.
 * Returns null if the row does not exist, is already being retried ('queued'), has already
 * succeeded ('sent' | 'delivered'), or is a redacted auth email.
 */
export async function claimEmailLogForRetry(logId: string | number): Promise<EmailLogDetail | null> {
  const numericId = Number(logId);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return null;

  const sql = getPostgresClient();
  const [row] = await sql<EmailLogRow[]>`
    UPDATE public.cic_email_logs
    SET
      status = 'queued',
      updated_at = now()
    WHERE id = ${numericId}
      AND status IN ('failed', 'simulated', 'bounced')
      AND source_module <> 'auth'
      AND COALESCE((metadata->>'bodyRedacted')::boolean, false) = false
    RETURNING
      id,
      provider,
      provider_message_id,
      status,
      from_address,
      to_recipients,
      bcc_recipients,
      reply_to,
      subject,
      html_body,
      text_body,
      source_module,
      source_entity_type,
      source_entity_id,
      audience,
      workspace,
      template_id,
      accepted_recipients,
      rejected_recipients,
      error_message,
      provider_response,
      metadata,
      attempt_count,
      last_attempt_at,
      sent_at,
      delivered_at,
      bounced_at,
      webhook_events,
      created_at,
      updated_at
  `;

  return row ? mapDetailRow(row) : null;
}

/**
 * Level 2 webhook updater (e.g. Resend / SendGrid / SES delivery & bounce webhooks).
 * Guarantees atomic idempotency via eventId and monotonic status transitions so late
 * delivered events cannot downgrade bounced or complained statuses.
 */
export async function applyEmailWebhookEvent(event: EmailWebhookEventInput): Promise<boolean> {
  if (!event.providerMessageId.trim()) return false;

  const sql = getPostgresClient();
  const occurredAt = event.occurredAt || new Date().toISOString();
  const eventId = event.eventId?.trim() || null;
  const newStatus: EmailDeliveryStatus = event.eventType;
  const eventEntry: EmailWebhookEventRecord[] = [
    {
      ...(eventId ? { eventId } : {}),
      type: event.eventType,
      occurredAt,
      payload: event.payload,
    },
  ];

  const updated = await sql<Array<{ id: string | number }>>`
    UPDATE public.cic_email_logs
    SET
      status = CASE
        WHEN ${newStatus}::text = 'complained' THEN 'complained'
        WHEN ${newStatus}::text = 'bounced' THEN
          CASE WHEN status = 'complained' THEN status ELSE 'bounced' END
        WHEN ${newStatus}::text = 'delivered' THEN
          CASE WHEN status IN ('bounced', 'complained') THEN status ELSE 'delivered' END
        ELSE status
      END,
      error_message = COALESCE(${event.errorMessage ?? null}, error_message),
      delivered_at = CASE WHEN ${event.eventType === 'delivered'} THEN COALESCE(delivered_at, ${occurredAt}::timestamptz) ELSE delivered_at END,
      bounced_at = CASE WHEN ${event.eventType === 'bounced' || event.eventType === 'complained'} THEN COALESCE(bounced_at, ${occurredAt}::timestamptz) ELSE bounced_at END,
      webhook_events = COALESCE(webhook_events, '[]'::jsonb) || ${sql.json(eventEntry as never)},
      updated_at = now()
    WHERE provider = ${event.provider}
      AND provider_message_id = ${event.providerMessageId}
      AND (
        ${eventId}::text IS NULL
        OR NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(COALESCE(webhook_events, '[]'::jsonb)) AS elem
          WHERE elem->>'eventId' = ${eventId}
        )
      )
    RETURNING id
  `;

  return updated.length > 0;
}

export async function getEmailLogStats(): Promise<EmailLogStats> {
  const sql = getPostgresClient();
  const [row] = await sql<Array<{
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    simulated: number;
    bounced: number;
    complained: number;
  }>>`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status = 'sent')::int AS sent,
      COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered,
      COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
      COUNT(*) FILTER (WHERE status = 'simulated')::int AS simulated,
      COUNT(*) FILTER (WHERE status = 'bounced')::int AS bounced,
      COUNT(*) FILTER (WHERE status = 'complained')::int AS complained
    FROM public.cic_email_logs
  `;

  return {
    total: Number(row?.total ?? 0),
    sent: Number(row?.sent ?? 0),
    delivered: Number(row?.delivered ?? 0),
    failed: Number(row?.failed ?? 0),
    simulated: Number(row?.simulated ?? 0),
    bounced: Number(row?.bounced ?? 0),
    complained: Number(row?.complained ?? 0),
  };
}

export async function listEmailLogs(filters: EmailLogListFilters = {}): Promise<EmailLogListResult> {
  const sql = getPostgresClient();
  const page = Math.max(1, Number(filters.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(filters.pageSize) || 20));
  const offset = (page - 1) * pageSize;

  const statusFilter = filters.status && filters.status !== 'all' ? filters.status : null;
  const sourceFilter = filters.sourceModule && filters.sourceModule !== 'all' ? filters.sourceModule : null;
  const providerFilter = filters.provider && filters.provider !== 'all' ? filters.provider : null;
  const searchTerm = filters.search?.trim() ? `%${filters.search.trim()}%` : null;

  const [[countRow], rows, stats] = await Promise.all([
    sql<Array<{ total: number }>>`
      SELECT COUNT(*)::int AS total
      FROM public.cic_email_logs
      WHERE (${statusFilter}::text IS NULL OR status = ${statusFilter})
        AND (${sourceFilter}::text IS NULL OR source_module = ${sourceFilter})
        AND (${providerFilter}::text IS NULL OR provider = ${providerFilter})
        AND (
          ${searchTerm}::text IS NULL
          OR subject ILIKE ${searchTerm}
          OR COALESCE(provider_message_id, '') ILIKE ${searchTerm}
          OR array_to_string(to_recipients, ',') ILIKE ${searchTerm}
        )
    `,
    sql<EmailLogRow[]>`
      SELECT
        id,
        provider,
        provider_message_id,
        status,
        from_address,
        to_recipients,
        bcc_recipients,
        reply_to,
        subject,
        NULL::text AS html_body,
        NULL::text AS text_body,
        source_module,
        source_entity_type,
        source_entity_id,
        audience,
        workspace,
        template_id,
        accepted_recipients,
        rejected_recipients,
        error_message,
        NULL::jsonb AS provider_response,
        metadata,
        attempt_count,
        last_attempt_at,
        sent_at,
        delivered_at,
        bounced_at,
        '[]'::jsonb AS webhook_events,
        created_at,
        updated_at
      FROM public.cic_email_logs
      WHERE (${statusFilter}::text IS NULL OR status = ${statusFilter})
        AND (${sourceFilter}::text IS NULL OR source_module = ${sourceFilter})
        AND (${providerFilter}::text IS NULL OR provider = ${providerFilter})
        AND (
          ${searchTerm}::text IS NULL
          OR subject ILIKE ${searchTerm}
          OR COALESCE(provider_message_id, '') ILIKE ${searchTerm}
          OR array_to_string(to_recipients, ',') ILIKE ${searchTerm}
        )
      ORDER BY created_at DESC, id DESC
      LIMIT ${pageSize}
      OFFSET ${offset}
    `,
    getEmailLogStats(),
  ]);

  return {
    logs: rows.map(mapSummaryRow),
    total: Number(countRow?.total ?? 0),
    page,
    pageSize,
    stats,
  };
}

export async function getEmailLogById(id: string | number): Promise<EmailLogDetail | null> {
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return null;

  const sql = getPostgresClient();
  const [row] = await sql<EmailLogRow[]>`
    SELECT
      id,
      provider,
      provider_message_id,
      status,
      from_address,
      to_recipients,
      bcc_recipients,
      reply_to,
      subject,
      html_body,
      text_body,
      source_module,
      source_entity_type,
      source_entity_id,
      audience,
      workspace,
      template_id,
      accepted_recipients,
      rejected_recipients,
      error_message,
      provider_response,
      metadata,
      attempt_count,
      last_attempt_at,
      sent_at,
      delivered_at,
      bounced_at,
      webhook_events,
      created_at,
      updated_at
    FROM public.cic_email_logs
    WHERE id = ${numericId}
    LIMIT 1
  `;

  return row ? mapDetailRow(row) : null;
}
