export const GEMINI_INTEGRATION_KEYS = [
  'gemini_api_key',
  'gemini_model',
  'gemini_fallback_model',
] as const;

export const SMTP_INTEGRATION_KEYS = [
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
  'mail_from_name',
  'mail_from_address',
  'admin_notification_email',
] as const;

export type GeminiIntegrationKey = (typeof GEMINI_INTEGRATION_KEYS)[number];
export type SmtpIntegrationKey = (typeof SMTP_INTEGRATION_KEYS)[number];
export type IntegrationKey = GeminiIntegrationKey | SmtpIntegrationKey;
export type IntegrationCategory = 'gemini' | 'smtp';
export type IntegrationSource = 'cms' | 'env' | 'default' | 'none';

export type IntegrationFieldStatus = {
  key: IntegrationKey;
  /** Value explicitly stored in CMS (empty string if using ENV/default). */
  value: string;
  /** Non-secret fallback hint from server ENV or code default. */
  envHint: string;
  activeSource: IntegrationSource;
  updatedAt: string | null;
};

export type IntegrationSecretStatus = {
  key: IntegrationKey;
  hasDbOverride: boolean;
  hasEnvFallback: boolean;
  activeSource: 'cms' | 'env' | 'none';
  /** Masked preview like ••••••••ABCD; raw secret is NEVER transmitted to client. */
  maskedValue: string;
  updatedAt: string | null;
};

export type CmsGeminiIntegrationsStatus = {
  apiKey: IntegrationSecretStatus;
  model: IntegrationFieldStatus;
  fallbackModel: IntegrationFieldStatus;
  hasEnvSupabaseGateway: boolean;
};

export type CmsSmtpIntegrationsStatus = {
  host: IntegrationFieldStatus;
  port: IntegrationFieldStatus;
  secure: IntegrationFieldStatus;
  user: IntegrationFieldStatus;
  pass: IntegrationSecretStatus;
  fromName: IntegrationFieldStatus;
  fromAddress: IntegrationFieldStatus;
  adminNotificationEmail: IntegrationFieldStatus;
  isConfigured: boolean;
};

export type CmsIntegrationsViewData = {
  gemini: CmsGeminiIntegrationsStatus;
  smtp: CmsSmtpIntegrationsStatus;
  encryptionMode: 'dedicated' | 'derived';
};

export type IntegrationTestGeminiResult = {
  ok: boolean;
  model: string;
  source: 'cms' | 'env' | 'none';
  latencyMs: number;
  message: string;
};

export type IntegrationTestSmtpResult = {
  ok: boolean;
  simulated: boolean;
  host: string;
  source: 'cms' | 'env' | 'none';
  message: string;
};
