-- Migration: Persist Canonical Paths, Facet/Detail SEO Templates, Missing Hub Modules, and Active Redirect Index

ALTER TABLE cic_web.cic_config_modules
  ADD COLUMN IF NOT EXISTS canonical_path TEXT,
  ADD COLUMN IF NOT EXISTS canonical_path_en TEXT,
  ADD COLUMN IF NOT EXISTS facet_templates JSONB,
  ADD COLUMN IF NOT EXISTS facet_templates_en JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Clean legacy Vietnamese values mistakenly copied into *_en title columns
UPDATE cic_web.cic_config_modules
SET value_seo_title_en = NULL
WHERE value_seo_title_en IS NOT NULL
  AND value_seo_title IS NOT NULL
  AND btrim(value_seo_title_en) = btrim(value_seo_title)
  AND btrim(value_seo_title_en) IN ('Sản phẩm', 'Tin tức', 'Liên hệ', 'Tìm kiếm');

-- Ensure identity sequence is synced past existing max id
SELECT setval(
  pg_get_serial_sequence('cic_web.cic_config_modules', 'id'),
  COALESCE((SELECT MAX(id) FROM cic_web.cic_config_modules), 1),
  true
);

-- Add missing hub module configurations (services:home, projects:home, events:home)
INSERT INTO cic_web.cic_config_modules (
  module, view, published, ordering, title, title_en, seo_indexable
)
SELECT 'services', 'home', true, '12', 'Dịch vụ', 'Services', true
WHERE NOT EXISTS (
  SELECT 1 FROM cic_web.cic_config_modules WHERE module = 'services' AND view = 'home'
);

INSERT INTO cic_web.cic_config_modules (
  module, view, published, ordering, title, title_en, seo_indexable
)
SELECT 'projects', 'home', true, '13', 'Dự án', 'Projects', true
WHERE NOT EXISTS (
  SELECT 1 FROM cic_web.cic_config_modules WHERE module = 'projects' AND view = 'home'
);

INSERT INTO cic_web.cic_config_modules (
  module, view, published, ordering, title, title_en, seo_indexable
)
SELECT 'events', 'home', true, '14', 'Sự kiện', 'Events', true
WHERE NOT EXISTS (
  SELECT 1 FROM cic_web.cic_config_modules WHERE module = 'events' AND view = 'home'
);

-- Optimize lookup for active redirects (lowercase trimmed source_path)
CREATE INDEX IF NOT EXISTS idx_cic_redirects_active_source_lower
  ON cic_web.cic_redirects (LOWER(TRIM(source_path)))
  WHERE is_active = true;
