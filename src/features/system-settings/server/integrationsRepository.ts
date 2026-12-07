import 'server-only';
import type { Sql } from 'postgres';
import { getPostgresClient } from '@/server/db/postgres';
import { encryptSecret, maskSecretForDisplay } from '@/server/crypto/secretBox';
import type { IntegrationCategory, IntegrationKey } from '../domain/integrations';

export type IntegrationWriteEntry =
  | {
      key: IntegrationKey;
      category: IntegrationCategory;
      isSecret: true;
      value: string;
    }
  | {
      key: IntegrationKey;
      category: IntegrationCategory;
      isSecret: false;
      value: string;
    };

export async function deleteIntegrationKeys(
  keys: readonly IntegrationKey[],
  tx?: Sql
): Promise<void> {
  if (keys.length === 0) return;
  const sql = tx ?? getPostgresClient();
  await sql`
    DELETE FROM public.cic_system_integrations
    WHERE setting_key IN ${sql([...keys])}
  `;
}

export async function upsertIntegrationEntries(
  entries: readonly IntegrationWriteEntry[],
  actorLegacyUserId: number,
  tx?: Sql
): Promise<Array<{ key: IntegrationKey; operation: 'updated' | 'cleared_to_env' }>> {
  const sql = tx ?? getPostgresClient();
  const auditChanges: Array<{ key: IntegrationKey; operation: 'updated' | 'cleared_to_env' }> = [];

  for (const entry of entries) {
    const trimmed = entry.value.trim();

    if (!trimmed) {
      await sql`
        DELETE FROM public.cic_system_integrations
        WHERE setting_key = ${entry.key}
      `;
      auditChanges.push({ key: entry.key, operation: 'cleared_to_env' });
      continue;
    }

    if (entry.isSecret) {
      const encrypted = encryptSecret(trimmed, entry.key);
      const maskedHint = maskSecretForDisplay(trimmed);
      await sql`
        INSERT INTO public.cic_system_integrations (
          setting_key,
          category,
          is_secret,
          value_text,
          encrypted_value,
          masked_hint,
          updated_at,
          updated_by
        ) VALUES (
          ${entry.key},
          ${entry.category},
          TRUE,
          NULL,
          ${encrypted},
          ${maskedHint},
          NOW(),
          ${actorLegacyUserId}
        )
        ON CONFLICT (setting_key) DO UPDATE SET
          category = EXCLUDED.category,
          is_secret = TRUE,
          value_text = NULL,
          encrypted_value = EXCLUDED.encrypted_value,
          masked_hint = EXCLUDED.masked_hint,
          updated_at = NOW(),
          updated_by = EXCLUDED.updated_by
      `;
      auditChanges.push({ key: entry.key, operation: 'updated' });
      continue;
    }

    await sql`
      INSERT INTO public.cic_system_integrations (
        setting_key,
        category,
        is_secret,
        value_text,
        encrypted_value,
        masked_hint,
        updated_at,
        updated_by
      ) VALUES (
        ${entry.key},
        ${entry.category},
        FALSE,
        ${trimmed},
        NULL,
        NULL,
        NOW(),
        ${actorLegacyUserId}
      )
      ON CONFLICT (setting_key) DO UPDATE SET
        category = EXCLUDED.category,
        is_secret = FALSE,
        value_text = EXCLUDED.value_text,
        encrypted_value = NULL,
        masked_hint = NULL,
        updated_at = NOW(),
        updated_by = EXCLUDED.updated_by
    `;
    auditChanges.push({ key: entry.key, operation: 'updated' });
  }

  return auditChanges;
}
