import 'server-only';
import type { Sql } from 'postgres';
import type { CmsPrincipal } from '@/server/auth/guards';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { withTransaction } from '@/server/db/postgres';
import { moveServiceToTrash } from '@/features/trash/server/adapters/service';
import type { ServiceInput } from '../schemas/serviceInput';
import type { ServiceLocale } from '../types';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { FEATURED_CONTENT_LIMITS } from '@/cms/modules/featuredContentPolicy';
import { enforceFeaturedSlotCapacity } from '@/server/cms/featured-slots';
import {
  mergeServicesPageConfig,
  SERVICES_PAGE_CONFIG_KEY,
} from '../domain/serviceCatalogContract';
import {
  parseServiceLandingConfig,
  type ServiceLandingBlock,
  type ServiceLandingConfig,
} from '../domain/serviceLandingContract';

const cleanHtml = (value: string) => sanitizeHtmlContent(value);
const nullIfEmpty = (value?: string | null) => {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
};

function sanitizeLandingBlockHtml(block: ServiceLandingBlock): ServiceLandingBlock {
  switch (block.type) {
    case 'overview_highlights':
      return { ...block, introHtml: block.introHtml ? cleanHtml(block.introHtml) : '' };
    case 'solutions_group':
      return {
        ...block,
        footnoteHtml: block.footnoteHtml ? cleanHtml(block.footnoteHtml) : '',
        items: block.items.map((item) => ({
          ...item,
          bodyHtml: item.bodyHtml ? cleanHtml(item.bodyHtml) : '',
        })),
      };
    case 'feature_gallery':
      return { ...block, bodyHtml: block.bodyHtml ? cleanHtml(block.bodyHtml) : '' };
    default:
      return block;
  }
}

function sanitizeLandingConfigJson(raw?: string | null): string | null {
  const parsed = parseServiceLandingConfig(raw);
  if (!parsed) return null;
  const sanitized: ServiceLandingConfig = {
    ...parsed,
    blocks: parsed.blocks.map(sanitizeLandingBlockHtml),
  };
  return JSON.stringify(sanitized);
}

async function validate(sql: Sql, locale: ServiceLocale, id: number | null, input: ServiceInput) {
  const aliasColumn = locale === 'en' ? 'alias_en' : 'alias';
  if (
    (
      await sql.unsafe(
        `SELECT 1 FROM cic_services WHERE lower(btrim(${aliasColumn}))=lower(btrim($1)) AND ($2::int IS NULL OR id<>$2)`,
        [input.alias, id]
      )
    ).length
  ) {
    throw new Error('Alias đã được dịch vụ khác sử dụng.');
  }
  if (locale === 'vi' && input.alias_en?.trim()) {
    if (
      (
        await sql.unsafe(
          `SELECT 1 FROM cic_services WHERE lower(btrim(alias_en))=lower(btrim($1)) AND ($2::int IS NULL OR id<>$2)`,
          [input.alias_en.trim(), id]
        )
      ).length
    ) {
      throw new Error('Alias Tiếng Anh đã được dịch vụ khác sử dụng.');
    }
  }
  const ids = [...new Set(input.relatedProductIds)];
  if (ids.length && (await sql.unsafe(`SELECT id FROM cic_products WHERE id=ANY($1::int[])`, [ids])).length !== ids.length) {
    throw new Error('Sản phẩm liên quan không hợp lệ.');
  }

  const configRows = await sql<Array<{ value: string | null; value_en: string | null }>>`
    SELECT value, value_en
    FROM cic_config
    WHERE lower(btrim(name)) = ${SERVICES_PAGE_CONFIG_KEY}
    ORDER BY id DESC
    LIMIT 1
  `;
  const configured = mergeServicesPageConfig(configRows[0]?.value, configRows[0]?.value_en);
  if (!configured.domains.some((domain) => domain.key === input.categoryKey)) {
    throw new Error('Lĩnh vực dịch vụ không hợp lệ hoặc đã bị xóa khỏi cấu hình.');
  }
  const reservedDomainSlugs = new Set(
    configured.domains.flatMap((domain) => [
      domain.slugVi.toLowerCase(),
      domain.slugEn.toLowerCase(),
    ]),
  );
  if (reservedDomainSlugs.has(input.alias.trim().toLowerCase())) {
    throw new Error('Alias trùng với đường dẫn nhóm dịch vụ.');
  }
  if (locale === 'vi' && input.alias_en?.trim() && reservedDomainSlugs.has(input.alias_en.trim().toLowerCase())) {
    throw new Error('Alias Tiếng Anh trùng với đường dẫn nhóm dịch vụ.');
  }
}

export async function saveService(locale: ServiceLocale, id: number | null, input: ServiceInput, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    await validate(sql, locale, id, input);
    const before = id
      ? (await sql.unsafe(`SELECT id,title,alias,title_en,alias_en,published FROM cic_services WHERE id=$1 FOR UPDATE`, [id]))[0]
      : null;
    if (id && !before) throw new Error('Không tìm thấy dịch vụ.');

    const effectiveOrdering =
      input.ordering >= 1 && input.ordering <= FEATURED_CONTENT_LIMITS.service
        ? await enforceFeaturedSlotCapacity(sql, {
            table: 'cic_services',
            featuredColumn: null,
            maxSlots: FEATURED_CONTENT_LIMITS.service,
            currentId: id,
            requestedOrdering: input.ordering,
          })
        : input.ordering;

    let rows;
    if (locale === 'en' && id) {
      const sanitizedLandingEn = sanitizeLandingConfigJson(input.landingConfigEn || input.landingConfig);
      const values = [
        input.title_en?.trim() || input.title,
        input.alias_en?.trim() || input.alias,
        input.summary_en?.trim() || input.summary,
        cleanHtml(input.content_en?.trim() ? input.content_en : input.content),
        input.tags,
        input.categoryKey,
        input.image,
        input.seo_title_en?.trim() || input.seoTitle,
        input.seo_keyword_en?.trim() || input.seoKeywords,
        input.seo_description_en?.trim() || input.seoDescription,
        input.layoutMode,
        input.themeAccent,
        input.cardVisualPreset,
        sanitizedLandingEn,
        input.published ? 1 : 0,
        effectiveOrdering,
      ];
      const columns = [
        'title_en',
        'alias_en',
        'summary_en',
        'content_en',
        'tags',
        'category_name',
        'image',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
        'layout_mode',
        'theme_accent',
        'card_visual_preset',
        'landing_config_en',
        'published',
        'ordering',
      ];
      rows = await sql.unsafe(
        `UPDATE cic_services SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(',')},updated_time=now() WHERE id=$${values.length + 1} RETURNING id,COALESCE(NULLIF(btrim(title_en),''),title) AS title`,
        [...values, id]
      );
    } else {
      const isEnInsert = locale === 'en';
      const sanitizedLandingVi = sanitizeLandingConfigJson(input.landingConfig);
      const sanitizedLandingEn = sanitizeLandingConfigJson(input.landingConfigEn);
      const values = [
        input.title,
        input.alias,
        input.summary,
        cleanHtml(input.content),
        input.tags,
        input.categoryKey,
        input.image,
        input.seoTitle,
        input.seoKeywords,
        input.seoDescription,
        input.layoutMode,
        input.themeAccent,
        input.cardVisualPreset,
        sanitizedLandingVi,
        sanitizedLandingEn ?? (isEnInsert ? sanitizedLandingVi : null),
        input.published ? 1 : 0,
        effectiveOrdering,
        isEnInsert ? (input.title_en?.trim() || input.title) : nullIfEmpty(input.title_en),
        isEnInsert ? (input.alias_en?.trim() || input.alias) : nullIfEmpty(input.alias_en),
        isEnInsert ? (input.summary_en?.trim() || input.summary) : nullIfEmpty(input.summary_en),
        isEnInsert
          ? cleanHtml(input.content_en?.trim() ? input.content_en : input.content)
          : input.content_en?.trim()
          ? cleanHtml(input.content_en)
          : null,
        isEnInsert ? (input.seo_title_en?.trim() || input.seoTitle) : nullIfEmpty(input.seo_title_en),
        isEnInsert ? (input.seo_keyword_en?.trim() || input.seoKeywords) : nullIfEmpty(input.seo_keyword_en),
        isEnInsert ? (input.seo_description_en?.trim() || input.seoDescription) : nullIfEmpty(input.seo_description_en),
      ];
      const columns = [
        'title',
        'alias',
        'summary',
        'content',
        'tags',
        'category_name',
        'image',
        'seo_title',
        'seo_keyword',
        'seo_description',
        'layout_mode',
        'theme_accent',
        'card_visual_preset',
        'landing_config',
        'landing_config_en',
        'published',
        'ordering',
        'title_en',
        'alias_en',
        'summary_en',
        'content_en',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
      ];
      rows = id
        ? await sql.unsafe(
            `UPDATE cic_services SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(',')},updated_time=now() WHERE id=$${values.length + 1} RETURNING id,title`,
            [...values, id]
          )
        : await sql.unsafe(
            `INSERT INTO cic_services(${columns.join(',')},created_time,updated_time) VALUES(${values.map((_, index) => `$${index + 1}`).join(',')},now(),now()) RETURNING id,title`,
            values
          );
    }

    const row = rows[0];
    await sql.unsafe(`DELETE FROM cic_services_products_rel WHERE service_id=$1`, [row.id]);
    for (const [ordering, productId] of [...new Set(input.relatedProductIds)].entries()) {
      await sql.unsafe(`INSERT INTO cic_services_products_rel(service_id,product_id,ordering) VALUES($1,$2,$3)`, [
        row.id,
        productId,
        ordering,
      ]);
    }
    await writeAuditEvent(
      actor,
      {
        action: id ? AUDIT_ACTIONS.SERVICE_UPDATED : AUDIT_ACTIONS.SERVICE_CREATED,
        entityType: AUDIT_ENTITY_TYPES.SERVICE,
        entityId: String(row.id),
        entityTitle: String(row.title),
        module: 'services',
        workspace: locale,
        result: 'success',
        before,
        after: input,
      },
      sql
    );
    return { id: String(row.id) };
  });
}

export async function setServicesPublished(
  locale: ServiceLocale,
  ids: number[],
  published: boolean,
  actor: CmsPrincipal
) {
  return withTransaction(async (sql) => {
    const rows = await sql.unsafe(
      `UPDATE cic_services SET published=$1,updated_time=now() WHERE id=ANY($2::int[]) RETURNING id,title`,
      [published ? 1 : 0, ids]
    );
    if (rows.length !== new Set(ids).size) throw new Error('Một hoặc nhiều dịch vụ không tồn tại.');
    for (const row of rows) {
      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.SERVICE_STATUS_CHANGED,
          entityType: AUDIT_ENTITY_TYPES.SERVICE,
          entityId: String(row.id),
          entityTitle: String(row.title),
          module: 'services',
          workspace: locale,
          result: 'success',
          after: { published },
        },
        sql
      );
    }
  });
}

export async function trashService(locale: ServiceLocale, id: number, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const moved = await moveServiceToTrash(sql, locale, id, actor.legacyUserId);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.SERVICE_TRASHED,
        entityType: AUDIT_ENTITY_TYPES.SERVICE,
        entityId: String(id),
        entityTitle: moved.title,
        module: 'services',
        workspace: locale,
        result: 'success',
        after: { trashId: moved.trashId },
      },
      sql
    );
    return moved;
  });
}
