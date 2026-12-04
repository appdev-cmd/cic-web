-- Performance indexes for high-frequency CMS queries (idempotent)
-- Eliminates sequential sorts/scans on notifications, email templates, and customer request queues.

CREATE INDEX IF NOT EXISTS idx_cms_notifications_created_at_id
  ON cic_web.cms_notifications (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_cic_email_templates_workspace_updated_at
  ON cic_web.cic_email_templates (workspace, updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_cic_email_template_versions_template_ver
  ON cic_web.cic_email_template_versions (template_id, version_number DESC);

CREATE INDEX IF NOT EXISTS idx_cic_contact_created_time
  ON cic_web.cic_contact (created_time DESC);

CREATE INDEX IF NOT EXISTS idx_cic_product_contact_created_time
  ON cic_web.cic_product_contact (created_time DESC);
