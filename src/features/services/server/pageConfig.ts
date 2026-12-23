import 'server-only';
import { getCtaByCode } from '@/features/cta/server/queries';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import type { CmsPrincipal } from '@/server/auth/guards';
import { getPostgresClient, withTransaction } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import {
  mergeServicesPageConfig,
  pickServicesPageConfigView,
  SERVICES_PAGE_CONFIG_KEY,
  servicesPageConfigSaveSchema,
  type ServicesPageConfigBilingual,
  type ServicesPageConfigView,
  type ServicesPageResolvedCta,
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
    heroTertiaryImage: normalizeMediaUrl(merged.heroTertiaryImage) || merged.heroTertiaryImage,
    domains: merged.domains.map((domain) => ({
      ...domain,
      image: domain.image ? normalizeMediaUrl(domain.image) || domain.image : '',
    })),
  };
}

export async function getPublicServicesPageConfig(
  locale: ServiceLocale = 'vi',
): Promise<ServicesPageConfigView> {
  const config = await getCmsServicesPageConfig();
  const view = pickServicesPageConfigView(config, locale);

  let resolvedContactCta: ServicesPageResolvedCta | null = null;
  if (view.contactCtaCode) {
    const cta = await getCtaByCode(locale, view.contactCtaCode);
    if (cta && cta.status === 'active') {
      resolvedContactCta = {
        id: cta.id,
        code: cta.code,
        displayText: cta.displayText,
        icon: cta.icon ?? null,
        styleVariant: cta.styleVariant,
        actionType: cta.actionType,
        actionConfig: cta.actionConfig ? Object.fromEntries(Object.entries(cta.actionConfig)) : null,
        formId: cta.formId ?? null,
        mediaAssetId: cta.mediaAssetId ?? null,
      };
    }
  }

  return {
    ...view,
    resolvedContactCta,
  };
}

export async function saveServicesPageConfig(
  input: unknown,
  actor: CmsPrincipal,
): Promise<ServicesPageConfigBilingual> {
  const parsed = servicesPageConfigSaveSchema.parse(input);
  const heroPrimaryImage = normalizeMediaUrl(parsed.heroPrimaryImage) || parsed.heroPrimaryImage;
  const heroSecondaryImage = normalizeMediaUrl(parsed.heroSecondaryImage) || parsed.heroSecondaryImage;
  const heroTertiaryImage = normalizeMediaUrl(parsed.heroTertiaryImage) || parsed.heroTertiaryImage;

  const normalized: ServicesPageConfigBilingual = {
    heroPrimaryImage,
    heroSecondaryImage,
    heroTertiaryImage,
    domains: parsed.domains.map((domain) => ({
      ...domain,
      image: domain.image ? normalizeMediaUrl(domain.image) || domain.image : '',
    })),
    vi: parsed.vi,
    en: parsed.en,
  };

  const viPayload = JSON.stringify({
    ...normalized.vi,
    heroPrimaryImage,
    heroSecondaryImage,
    heroTertiaryImage,
    domains: normalized.domains,
  });
  const enPayload = JSON.stringify({
    ...normalized.en,
    heroPrimaryImage,
    heroSecondaryImage,
    heroTertiaryImage,
    domains: normalized.domains,
  });

  await withTransaction(async (sql) => {
    const allowedDomainKeys = new Set(normalized.domains.map((domain) => domain.key));
    const usedDomainRows = await sql<Array<{ category_name: string }>>`
      SELECT DISTINCT btrim(category_name) AS category_name
      FROM cic_services
      WHERE category_name IS NOT NULL AND btrim(category_name) <> ''
    `;
    const blockedDomain = usedDomainRows.find(
      (row) => row.category_name && !allowedDomainKeys.has(row.category_name),
    );
    if (blockedDomain) {
      throw new Error(
        `Không thể xóa lĩnh vực "${blockedDomain.category_name}" vì đang có dịch vụ thuộc lĩnh vực này. Hãy chuyển dịch vụ sang lĩnh vực khác trước.`,
      );
    }

    const domainSlugs = normalized.domains.flatMap((domain) => [
      domain.slugVi.toLowerCase(),
      domain.slugEn.toLowerCase(),
    ]);
    if (domainSlugs.length > 0) {
      const collidingServices = await sql<Array<{ id: number; title: string | null; alias: string | null; alias_en: string | null }>>`
        SELECT id, title, alias, alias_en
        FROM cic_services
        WHERE lower(btrim(coalesce(alias, ''))) = ANY(${domainSlugs}::text[])
           OR lower(btrim(coalesce(alias_en, ''))) = ANY(${domainSlugs}::text[])
        LIMIT 1
      `;
      if (collidingServices.length > 0) {
        const hit = collidingServices[0];
        throw new Error(
          `Đường dẫn nhóm dịch vụ bị trùng với bài dịch vụ "${hit.title || hit.alias || hit.id}". Vui lòng chọn slug khác.`,
        );
      }
    }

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

  await assignUncategorizedMediaToFolder(
    [
      heroPrimaryImage,
      heroSecondaryImage,
      heroTertiaryImage,
      ...normalized.domains.map((domain) => domain.image).filter(Boolean),
    ],
    'services',
    'vi',
  );
  return normalized;
}
