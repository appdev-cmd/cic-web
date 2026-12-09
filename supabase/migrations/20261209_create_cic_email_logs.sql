CREATE TABLE IF NOT EXISTS public.cic_email_logs (
  id BIGSERIAL PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('smtp', 'resend', 'simulated')),
  provider_message_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'bounced', 'complained', 'failed', 'simulated')),
  from_address TEXT NOT NULL,
  to_recipients TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  bcc_recipients TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  reply_to TEXT,
  subject TEXT NOT NULL,
  html_body TEXT,
  text_body TEXT,
  source_module TEXT NOT NULL DEFAULT 'other',
  source_entity_type TEXT,
  source_entity_id TEXT,
  audience TEXT CHECK (audience IS NULL OR audience IN ('customer', 'internal', 'system')),
  workspace TEXT CHECK (workspace IS NULL OR workspace IN ('vi', 'en')),
  template_id BIGINT,
  accepted_recipients TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  rejected_recipients TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  error_message TEXT,
  provider_response JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  bounced_at TIMESTAMPTZ,
  webhook_events JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cic_email_logs_created_at
  ON public.cic_email_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cic_email_logs_status_created
  ON public.cic_email_logs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cic_email_logs_source
  ON public.cic_email_logs (source_module, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cic_email_logs_entity
  ON public.cic_email_logs (source_entity_type, source_entity_id)
  WHERE source_entity_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cic_email_logs_provider_msg
  ON public.cic_email_logs (provider, provider_message_id)
  WHERE provider_message_id IS NOT NULL;

ALTER TABLE public.cic_email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cic_email_logs FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.cic_email_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.cic_email_logs_id_seq FROM PUBLIC, anon, authenticated;
