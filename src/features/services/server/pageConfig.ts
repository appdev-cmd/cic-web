import 'server-only';
import type { CmsPrincipal } from '@/server/auth/guards';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { getPostgresClient, withTransaction } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';
import {
  mergeServicesPageConfig,
  pickServicesPageConfigView,
  SERVICES_PAGE_CONFIG_KEY,
  servicesPageConfigSaveSchema,
  type ServicesPageConfigBilingual,
  type ServicesPageConfigView,
} from '../domain/serviceCatalogContract';
import type { ServiceLocale } from '../types';

export async function getCmsServicesPageConfig(): Promise<ServicesPageConfigBilingual> {
  const sql = getPostgresClient();
  const rows = await sql<Array<{ value: string | null; value_en: string | null }>>`
    SELECT value, value_en
    FROM cic_config
    WHERE lower(btrim(name)) = ${SERVICES_PAGE_CONFIG_KEY}
    ORDER BY id DESC
    LIMIT 1
  `;
  const row = rows[0];
  const merged = mergeServicesPageConfig(row?.value, row?.value_en);
  return {
    ...merged,
    heroPrimaryImage: normalizeMediaUrl(merged.heroPrimaryImage) || merged.heroPrimaryImage,
    heroSecondaryImage: normalizeMediaUrl(merged.heroSecondaryImage) || merged.heroSecondaryImage,
  };
}

export async function getPublicServicesPageConfig(
  locale: ServiceLocale = 'vi',
): Promise<ServicesPageConfigView> {
  const config = await getCmsServicesPageConfig();
  return pickServicesPageConfigView(config, locale);
}

export async function saveServicesPageConfig(
  input: unknown,
  actor: CmsPrincipal,
): Promise<ServicesPageConfigBilingual> {
  const parsed = servicesPageConfigSaveSchema.parse(input);
  const heroPrimaryImage = normalizeMediaUrl(parsed.heroPrimaryImage) || parsed.heroPrimaryImage;
  const heroSecondaryImage = normalizeMediaUrl(parsed.heroSecondaryImage) || parsed.heroSecondaryImage;

  const normalized: ServicesPageConfigBilingual = {
    heroPrimaryImage,
    heroSecondaryImage,
    vi: parsed.vi,
    en: parsed.en,
  };

  const viPayload = JSON.stringify({
    ...normalized.vi,
    heroPrimaryImage,
    heroSecondaryImage,
  });
  const enPayload = JSON.stringify({
    ...normalized.en,
    heroPrimaryImage,
    heroSecondaryImage,
  });

  await withTransaction(async (sql) => {
    const existing = await sql<Array<{ id: number; value: string | null; value_en: string | null }>>`
      SELECT id, value, value_en
      FROM cic_config
      WHERE lower(btrim(name)) = ${SERVICES_PAGE_CONFIG_KEY}
      FOR UPDATE
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE cic_config
        SET value = ${viPayload},
            value_en = ${enPayload},
            published = true
        WHERE id = ${existing[0].id}
      `;
    } else {
      await sql`
        INSERT INTO cic_config (name, title, title_en, value, value_en, published, ordering)
        VALUES (
          ${SERVICES_PAGE_CONFIG_KEY},
          ${'Cấu hình trang Dịch vụ'},
          ${'Services Page Configuration'},
          ${viPayload},
          ${enPayload},
          true,
          999
        )
      `;
    }

    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SERVICE_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.SERVICE,
        entityId: SERVICES_PAGE_CONFIG_KEY,
        entityTitle: 'Cấu hình trang Dịch vụ',
        module: 'services',
        workspace: 'vi',
        result: 'success',
        before: existing[0] ?? null,
        after: normalized,
      },
      sql,
    );
  });

  await assignUncategorizedMediaToFolder([heroPrimaryImage, heroSecondaryImage], 'services', 'vi');
  return normalized;
}
