-- Add Landing Page Builder columns to cic_services (idempotent)
-- Safe for existing rows: defaults to 'article' mode with 'orange' accent and 'image' card visual preset.

ALTER TABLE cic_services
  ADD COLUMN IF NOT EXISTS layout_mode VARCHAR(20) NOT NULL DEFAULT 'article',
  ADD COLUMN IF NOT EXISTS theme_accent VARCHAR(20) NOT NULL DEFAULT 'orange',
  ADD COLUMN IF NOT EXISTS card_visual_preset VARCHAR(40) NOT NULL DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS landing_config TEXT,
  ADD COLUMN IF NOT EXISTS landing_config_en TEXT;
