import 'server-only';
import { cache } from 'react';
import { unstable_cache, revalidateTag } from 'next/cache';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import type { CmsPrincipal } from '@/server/auth/guards';
import { getPostgresClient, withTransaction } from '@/server/db/postgres';
import {
  CONTACT_PAGE_CONFIG_KEY,
  contactPageConfigSaveSchema,
  mergeContactPageConfig,
  pickContactPageConfigView,
  type ContactPageConfigBilingual,
  type ContactPageConfigView,
} from '../domain/contactPageConfig';

const CACHE_TAG = 'contact-page-config';

const fetchContactPageConfigRaw = unstable_cache(
  async (): Promise<ContactPageConfigBilingual> => {
    const sql = getPostgresClient();
    const rows = await sql<Array<{ value: string | null; value_en: string | null }>>`
      SELECT value, value_en
      FROM cic_config
      WHERE lower(btrim(name)) = ${CONTACT_PAGE_CONFIG_KEY}
      ORDER BY id DESC
      LIMIT 1
    `;
    const row = rows[0];
    return mergeContactPageConfig(row?.value, row?.value_en);
  },
  ['contact-page-config-v1'],
  { revalidate: 120, tags: [CACHE_TAG] },
);

export function invalidateContactPageConfigCache(): void {
  revalidateTag(CACHE_TAG, 'max');
  revalidateTag('public-home-page', 'max');
}

export async function getCmsContactPageConfig(): Promise<ContactPageConfigBilingual> {
  const sql = getPostgresClient();
  const rows = await sql<Array<{ value: string | null; value_en: string | null }>>`
    SELECT value, value_en
    FROM cic_config
    WHERE lower(btrim(name)) = ${CONTACT_PAGE_CONFIG_KEY}
    ORDER BY id DESC
    LIMIT 1
  `;
  const row = rows[0];
  return mergeContactPageConfig(row?.value, row?.value_en);
}

export const getPublicContactPageConfig = cache(
  async (locale: 'vi' | 'en' = 'vi'): Promise<ContactPageConfigView> => {
    try {
      const config = await fetchContactPageConfigRaw();
      return pickContactPageConfigView(config, locale);
    } catch (err) {
      console.error('[getPublicContactPageConfig fallback]:', err);
      return pickContactPageConfigView(mergeContactPageConfig(null, null), locale);
    }
  },
);

export async function saveContactPageConfig(
  input: unknown,
  actor: CmsPrincipal,
): Promise<ContactPageConfigBilingual> {
  const parsed = contactPageConfigSaveSchema.parse(input);
  const viJson = JSON.stringify(parsed.vi);
  const enJson = JSON.stringify(parsed.en);

  await withTransaction(async (tx) => {
    const existing = await tx<Array<{ id: number }>>`
      SELECT id
      FROM cic_config
      WHERE lower(btrim(name)) = ${CONTACT_PAGE_CONFIG_KEY}
      ORDER BY id DESC
      LIMIT 1
    `;

    if (existing[0]?.id) {
      await tx`
        UPDATE cic_config
        SET
          value = ${viJson},
          value_en = ${enJson},
          published = true
        WHERE id = ${existing[0].id}
      `;
    } else {
      await tx`
        INSERT INTO cic_config (name, value, value_en, published, ordering, title, title_en)
        VALUES (
          ${CONTACT_PAGE_CONFIG_KEY},
          ${viJson},
          ${enJson},
          true,
          999,
          'Cấu hình nội dung trang Liên hệ',
          'Contact Page Content Configuration'
        )
      `;
    }

    // Keep topic options synchronized inside cic_form_fields for both Home & Contact forms
    const viTopicOptions = parsed.vi.topics.map((t) => t.label);
    const enTopicOptions = parsed.en.topics.map((t) => t.label);
    await tx`
      UPDATE cic_form_fields f
      SET
        label = CASE WHEN fm.workspace = 'en' THEN ${parsed.en.topicLabel} ELSE ${parsed.vi.topicLabel} END,
        options_config = CASE WHEN fm.workspace = 'en' THEN ${tx.json(enTopicOptions)} ELSE ${tx.json(viTopicOptions)} END
      FROM cic_forms fm
      WHERE f.form_id = fm.id
        AND fm.code IN ('form_home_contact', 'form_contact_request')
        AND f.field_key = 'topic'
    `;

    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SETTINGS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SYSTEM_SETTINGS,
        entityId: CONTACT_PAGE_CONFIG_KEY,
        entityTitle: 'Cấu hình nội dung trang Liên hệ',
        module: 'settings',
        workspace: 'global',
        result: 'success',
        after: {
          viTitle: `${parsed.vi.heroTitleLine1} ${parsed.vi.heroTitleLine2}`,
          enTitle: `${parsed.en.heroTitleLine1} ${parsed.en.heroTitleLine2}`,
          intentCardsCount: parsed.vi.intentCards.length,
          topicsCount: parsed.vi.topics.length,
        },
      },
      tx,
    );
  });

  invalidateContactPageConfigCache();
  return parsed;
}
