import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import {
  decryptSecret,
  getEncryptionKeySource,
  maskSecretForDisplay,
} from '@/server/crypto/secretBox';
import type {
  CmsIntegrationsViewData,
  IntegrationFieldStatus,
  IntegrationKey,
  IntegrationSecretStatus,
  IntegrationSource,
} from '../domain/integrations';

type StoredIntegrationRow = {
  setting_key: string;
  category: string;
  is_secret: boolean;
  value_text: string | null;
  encrypted_value: string | null;
  masked_hint: string | null;
  updated_at: Date | string | null;
};

type CachedIntegrationsState = {
  rows: Map<string, StoredIntegrationRow>;
  expiresAt: number;
};

const INTEGRATIONS_CACHE_TTL_MS = 30_000;
const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';
const DEFAULT_GEMINI_FALLBACK_MODEL = 'gemini-2.5-flash';
const DEFAULT_MAIL_FROM_NAME = 'CIC Technology & Consultancy';
const DEFAULT_MAIL_FROM_ADDRESS = 'noreply@cic.com.vn';
const DEFAULT_ADMIN_NOTIFICATION_EMAIL = 'nampt@cic.com.vn';

declare global {
  var __cicIntegrationsCache: CachedIntegrationsState | undefined;
}

export function invalidateIntegrationsCache(): void {
  globalThis.__cicIntegrationsCache = undefined;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

async function loadStoredIntegrationsMap(): Promise<Map<string, StoredIntegrationRow>> {
  const cached = globalThis.__cicIntegrationsCache;
  if (cached && Date.now() < cached.expiresAt) {
    return cached.rows;
  }

  try {
    const sql = getPostgresClient();
    const rows = await sql<StoredIntegrationRow[]>`
      SELECT setting_key, category, is_secret, value_text, encrypted_value, masked_hint, updated_at
      FROM public.cic_system_integrations
    `;
    const map = new Map<string, StoredIntegrationRow>();
    for (const row of rows) {
      map.set(row.setting_key, row);
    }
    globalThis.__cicIntegrationsCache = {
      rows: map,
      expiresAt: Date.now() + INTEGRATIONS_CACHE_TTL_MS,
    };
    return map;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[SystemIntegrations] Unable to read cic_system_integrations; falling back to ENV:', message);
    return new Map();
  }
}

function resolveSecretValue(
  rows: Map<string, StoredIntegrationRow>,
  key: IntegrationKey,
  envValue: string | undefined
): { value: string; source: 'cms' | 'env' | 'none'; maskedHint: string; hasDbOverride: boolean; updatedAt: string | null } {
  const row = rows.get(key);
  if (row?.encrypted_value) {
    const decrypted = decryptSecret(row.encrypted_value, key);
    if (decrypted && decrypted.trim()) {
      const trimmed = decrypted.trim();
      return {
        value: trimmed,
        source: 'cms',
        maskedHint: row.masked_hint || maskSecretForDisplay(trimmed),
        hasDbOverride: true,
        updatedAt: toIsoOrNull(row.updated_at),
      };
    }
  }

  const envTrimmed = (envValue || '').trim();
  if (envTrimmed) {
    return {
      value: envTrimmed,
      source: 'env',
      maskedHint: maskSecretForDisplay(envTrimmed),
      hasDbOverride: false,
      updatedAt: null,
    };
  }

  return {
    value: '',
    source: 'none',
    maskedHint: '',
    hasDbOverride: false,
    updatedAt: null,
  };
}

function resolveTextField(
  rows: Map<string, StoredIntegrationRow>,
  key: IntegrationKey,
  envValue: string | undefined,
  defaultValue = ''
): { value: string; cmsValue: string; envHint: string; source: IntegrationSource; updatedAt: string | null } {
  const row = rows.get(key);
  const cmsValue = typeof row?.value_text === 'string' ? row.value_text.trim() : '';
  const envTrimmed = (envValue || '').trim();
  const envHint = envTrimmed || defaultValue;

  if (cmsValue) {
    return {
      value: cmsValue,
      cmsValue,
      envHint,
      source: 'cms',
      updatedAt: toIsoOrNull(row?.updated_at),
    };
  }

  if (envTrimmed) {
    return {
      value: envTrimmed,
      cmsValue: '',
      envHint,
      source: 'env',
      updatedAt: null,
    };
  }

  if (defaultValue) {
    return {
      value: defaultValue,
      cmsValue: '',
      envHint,
      source: 'default',
      updatedAt: null,
    };
  }

  return {
    value: '',
    cmsValue: '',
    envHint: '',
    source: 'none',
    updatedAt: null,
  };
}

export type ResolvedGeminiRuntimeConfig = {
  apiKey: string;
  model: string;
  fallbackModel: string;
  sources: {
    apiKey: 'cms' | 'env' | 'none';
    model: IntegrationSource;
    fallbackModel: IntegrationSource;
  };
};

export async function resolveGeminiRuntimeConfig(): Promise<ResolvedGeminiRuntimeConfig> {
  const rows = await loadStoredIntegrationsMap();
  const apiKey = resolveSecretValue(rows, 'gemini_api_key', process.env.GEMINI_API_KEY);
  const model = resolveTextField(rows, 'gemini_model', process.env.GEMINI_MODEL, DEFAULT_GEMINI_MODEL);
  const fallbackModel = resolveTextField(
    rows,
    'gemini_fallback_model',
    process.env.GEMINI_FALLBACK_MODEL,
    DEFAULT_GEMINI_FALLBACK_MODEL
  );

  return {
    apiKey: apiKey.value,
    model: model.value,
    fallbackModel: fallbackModel.value,
    sources: {
      apiKey: apiKey.source,
      model: model.source,
      fallbackModel: fallbackModel.source,
    },
  };
}

export type ResolvedMailRuntimeConfig = {
  host: string;
  port: number;
  secure: boolean;
  secureMode: 'auto' | 'true' | 'false';
  user: string;
  pass: string;
  fromName: string;
  fromAddress: string;
  adminNotificationEmail: string;
  isConfigured: boolean;
  sources: {
    host: IntegrationSource;
    port: IntegrationSource;
    secure: IntegrationSource;
    user: IntegrationSource;
    pass: 'cms' | 'env' | 'none';
    fromName: IntegrationSource;
    fromAddress: IntegrationSource;
    adminNotificationEmail: IntegrationSource;
  };
};

export async function resolveMailRuntimeConfig(): Promise<ResolvedMailRuntimeConfig> {
  const rows = await loadStoredIntegrationsMap();
  const host = resolveTextField(rows, 'smtp_host', process.env.SMTP_HOST);
  const portField = resolveTextField(rows, 'smtp_port', process.env.SMTP_PORT, '587');
  const rawEnvSecure = process.env.SMTP_SECURE === 'true' ? 'true' : process.env.SMTP_SECURE === 'false' ? 'false' : 'auto';
  const secureField = resolveTextField(rows, 'smtp_secure', process.env.SMTP_SECURE ? rawEnvSecure : undefined, 'auto');
  const user = resolveTextField(rows, 'smtp_user', process.env.SMTP_USER);
  const pass = resolveSecretValue(rows, 'smtp_pass', process.env.SMTP_PASS);
  const fromName = resolveTextField(rows, 'mail_from_name', process.env.MAIL_FROM_NAME, DEFAULT_MAIL_FROM_NAME);
  const fromAddress = resolveTextField(rows, 'mail_from_address', process.env.MAIL_FROM_ADDRESS, DEFAULT_MAIL_FROM_ADDRESS);
  const adminEmail = resolveTextField(
    rows,
    'admin_notification_email',
    process.env.ADMIN_NOTIFICATION_EMAIL || process.env.MAIL_FROM_ADDRESS,
    DEFAULT_ADMIN_NOTIFICATION_EMAIL
  );

  const parsedPort = Number(portField.value);
  const port = Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : 587;
  const secureMode: 'auto' | 'true' | 'false' =
    secureField.value === 'true' || secureField.value === 'false' ? secureField.value : 'auto';
  const secure = secureMode === 'true' || (secureMode === 'auto' && port === 465);

  return {
    host: host.value,
    port,
    secure,
    secureMode,
    user: user.value,
    pass: pass.value,
    fromName: fromName.value,
    fromAddress: fromAddress.value,
    adminNotificationEmail: adminEmail.value,
    isConfigured: Boolean(host.value && user.value && pass.value),
    sources: {
      host: host.source,
      port: portField.source,
      secure: secureField.source,
      user: user.source,
      pass: pass.source,
      fromName: fromName.source,
      fromAddress: fromAddress.source,
      adminNotificationEmail: adminEmail.source,
    },
  };
}

function toFieldStatus(
  key: IntegrationKey,
  resolved: ReturnType<typeof resolveTextField>
): IntegrationFieldStatus {
  return {
    key,
    value: resolved.cmsValue,
    envHint: resolved.envHint,
    activeSource: resolved.source,
    updatedAt: resolved.updatedAt,
  };
}

function toSecretStatus(
  key: IntegrationKey,
  resolved: ReturnType<typeof resolveSecretValue>,
  hasEnvFallback: boolean
): IntegrationSecretStatus {
  return {
    key,
    hasDbOverride: resolved.hasDbOverride,
    hasEnvFallback,
    activeSource: resolved.source,
    maskedValue: resolved.maskedHint,
    updatedAt: resolved.updatedAt,
  };
}

/**
 * Returns safe integration metadata for CMS Administrators only.
 * Raw API keys and SMTP passwords are NEVER serialized or returned.
 */
export async function getCmsIntegrationsViewData(): Promise<CmsIntegrationsViewData> {
  const rows = await loadStoredIntegrationsMap();

  const geminiApiKey = resolveSecretValue(rows, 'gemini_api_key', process.env.GEMINI_API_KEY);
  const geminiModel = resolveTextField(rows, 'gemini_model', process.env.GEMINI_MODEL, DEFAULT_GEMINI_MODEL);
  const geminiFallback = resolveTextField(
    rows,
    'gemini_fallback_model',
    process.env.GEMINI_FALLBACK_MODEL,
    DEFAULT_GEMINI_FALLBACK_MODEL
  );

  const smtpHost = resolveTextField(rows, 'smtp_host', process.env.SMTP_HOST);
  const smtpPort = resolveTextField(rows, 'smtp_port', process.env.SMTP_PORT, '587');
  const rawEnvSecure = process.env.SMTP_SECURE === 'true' ? 'true' : process.env.SMTP_SECURE === 'false' ? 'false' : 'auto';
  const smtpSecure = resolveTextField(rows, 'smtp_secure', process.env.SMTP_SECURE ? rawEnvSecure : undefined, 'auto');
  const smtpUser = resolveTextField(rows, 'smtp_user', process.env.SMTP_USER);
  const smtpPass = resolveSecretValue(rows, 'smtp_pass', process.env.SMTP_PASS);
  const mailFromName = resolveTextField(rows, 'mail_from_name', process.env.MAIL_FROM_NAME, DEFAULT_MAIL_FROM_NAME);
  const mailFromAddress = resolveTextField(
    rows,
    'mail_from_address',
    process.env.MAIL_FROM_ADDRESS,
    DEFAULT_MAIL_FROM_ADDRESS
  );
  const adminEmail = resolveTextField(
    rows,
    'admin_notification_email',
    process.env.ADMIN_NOTIFICATION_EMAIL || process.env.MAIL_FROM_ADDRESS,
    DEFAULT_ADMIN_NOTIFICATION_EMAIL
  );

  return {
    gemini: {
      apiKey: toSecretStatus('gemini_api_key', geminiApiKey, Boolean(process.env.GEMINI_API_KEY?.trim())),
      model: toFieldStatus('gemini_model', geminiModel),
      fallbackModel: toFieldStatus('gemini_fallback_model', geminiFallback),
      hasEnvSupabaseGateway: Boolean(
        (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)?.trim()
      ),
    },
    smtp: {
      host: toFieldStatus('smtp_host', smtpHost),
      port: toFieldStatus('smtp_port', smtpPort),
      secure: toFieldStatus('smtp_secure', smtpSecure),
      user: toFieldStatus('smtp_user', smtpUser),
      pass: toSecretStatus('smtp_pass', smtpPass, Boolean(process.env.SMTP_PASS?.trim())),
      fromName: toFieldStatus('mail_from_name', mailFromName),
      fromAddress: toFieldStatus('mail_from_address', mailFromAddress),
      adminNotificationEmail: toFieldStatus('admin_notification_email', adminEmail),
      isConfigured: Boolean(smtpHost.value && smtpUser.value && smtpPass.value),
    },
    encryptionMode: getEncryptionKeySource(),
  };
}
