CREATE TABLE IF NOT EXISTS public.cic_system_integrations (
  setting_key TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('gemini', 'smtp')),
  is_secret BOOLEAN NOT NULL DEFAULT FALSE,
  value_text TEXT,
  encrypted_value TEXT,
  masked_hint TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by INTEGER
);

ALTER TABLE public.cic_system_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cic_system_integrations FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.cic_system_integrations FROM PUBLIC, anon, authenticated;
