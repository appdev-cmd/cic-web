import 'server-only';

import type { Sql } from 'postgres';
import { moveProductToTrash } from '@/features/trash/server/adapters/product';
import { writeAuditEvent } from '@/server/audit/writer';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import type { CmsPrincipal } from '@/server/auth/guards';
import { withTransaction } from '@/server/db/postgres';
import type { ProductInput } from '../schemas/productInput';
import type { ProductLocale } from '../types';
import { invalidateProductCache } from './queries';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { FEATURED_CONTENT_LIMITS } from '@/cms/modules/featuredContentPolicy';
import { enforceFeaturedSlotCapacity } from '@/server/cms/featured-slots';

const TABLES = {
  p: 'cic_products',
  c: 'cic_products_categories',
  cr: 'cic_products_categories_rel',
  b: 'cic_manufactories',
  a: 'cic_application',
  ar: 'cic_products_applications_rel',
  t: 'cic_products_types',
  rr: 'cic_products_related_rel',
  im: 'cic_products_images',
} as const;

const cleanHtml = (value: string) => sanitizeHtmlContent(value);

async function validateRelations(sql: Sql, locale: ProductLocale, id: number | null, value: ProductInput) {
  const isEn = locale === 'en';
  const aliasCol = isEn ? 'alias_en' : 'alias';
  const aliasVal = isEn ? (value.alias_en?.trim() || value.alias) : value.alias;
  if ((await sql.unsafe(`SELECT 1 FROM ${TABLES.p} WHERE lower(btrim(${aliasCol}))=lower(btrim($1)) AND ($2::int IS NULL OR id<>$2) LIMIT 1`, [aliasVal, id])).length) {
    throw new Error('Alias đã được sản phẩm khác sử dụng.');
  }
  if (value.relatedProductIds.includes(id ?? -1)) throw new Error('Sản phẩm không thể liên quan chính nó.');
  for (const [table, ids] of [[TABLES.c, value.categoryIds], [TABLES.a, value.applicationIds], [TABLES.p, value.relatedProductIds]] as const) {
    if (ids.length && (await sql.unsafe(`SELECT id FROM ${table} WHERE id=ANY($1::int[])`, [ids])).length !== new Set(ids).size) {
      throw new Error('Quan hệ sản phẩm không hợp lệ.');
    }
  }
  if (value.manufactoryId && !(await sql.unsafe(`SELECT 1 FROM ${TABLES.b} WHERE id=$1`, [value.manufactoryId])).length) throw new Error('Hãng sản xuất không hợp lệ.');
  if (value.typeId && !(await sql.unsafe(`SELECT 1 FROM ${TABLES.t} WHERE id=$1`, [value.typeId])).length) throw new Error('Loại sản phẩm không hợp lệ.');
}

function buildEnFields(locale: ProductLocale, value: ProductInput, before: Record<string, unknown> | null) {
  if (locale === 'en') {
    return {
      name_en: value.name_en?.trim() || value.name,
      alias_en: value.alias_en?.trim() || value.alias,
      summary_en: value.summary_en?.trim() || value.summary,
      description_en: cleanHtml(value.description_en?.trim() || value.description),
      feature_details_en: cleanHtml(value.feature_details_en?.trim() || value.feature_details),
      seo_title_en: value.seo_title_en?.trim() || value.seo_title,
      seo_keyword_en: value.seo_keyword_en?.trim() || value.seo_keyword,
      seo_description_en: value.seo_description_en?.trim() || value.seo_description,
    };
  }
  return {
    name_en: value.name_en?.trim() || String(before?.name_en ?? '').trim() || value.name,
    alias_en: value.alias_en?.trim() || String(before?.alias_en ?? '').trim() || value.alias,
    summary_en: value.summary_en !== undefined && value.summary_en !== '' ? value.summary_en : String(before?.summary_en ?? ''),
    description_en: cleanHtml(value.description_en !== undefined && value.description_en !== '' ? value.description_en : String(before?.description_en ?? '')),
    feature_details_en: cleanHtml(value.feature_details_en !== undefined && value.feature_details_en !== '' ? value.feature_details_en : String(before?.feature_details_en ?? '')),
    seo_title_en: value.seo_title_en !== undefined && value.seo_title_en !== '' ? value.seo_title_en : String(before?.seo_title_en ?? ''),
    seo_keyword_en: value.seo_keyword_en !== undefined && value.seo_keyword_en !== '' ? value.seo_keyword_en : String(before?.seo_keyword_en ?? ''),
    seo_description_en: value.seo_description_en !== undefined && value.seo_description_en !== '' ? value.seo_description_en : String(before?.seo_description_en ?? ''),
  };
}

export async function saveProduct(locale: ProductLocale, id: number | null, value: ProductInput, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    await validateRelations(sql, locale, id, value);
    const before = id
      ? (await sql.unsafe(`SELECT id,name,alias,name_en,alias_en,summary_en,description_en,feature_details_en,seo_title_en,seo_keyword_en,seo_description_en,published,is_hot FROM ${TABLES.p} WHERE id=$1 FOR UPDATE`, [id]))[0]
      : null;
    if (id && !before) throw new Error('Không tìm thấy sản phẩm.');

    const effectiveOrdering = value.is_hot
      ? await enforceFeaturedSlotCapacity(sql, {
          table: 'cic_products',
          featuredColumn: 'is_hot',
          maxSlots: FEATURED_CONTENT_LIMITS.product,
          currentId: id,
          requestedOrdering: value.ordering,
        })
      : value.ordering;

    const en = buildEnFields(locale, value, before as Record<string, unknown> | null);
    const downloadValues = Array.from({ length: 6 }, (_, index) => [
      value.downloads[index]?.name ?? '',
      value.downloads[index]?.file ?? '',
      value.downloads[index]?.link ?? '',
    ]).flat();
    const downloadCols = Array.from({ length: 6 }, (_, index) => `file_name${index + 1},file_download${index + 1},link_download${index + 1}`).join(',');

    const sharedCols = `code,other_languages1,video,tawk_to,image,icon,price,tags,is_hot,teamview,ordering,landing_page,file_catalogue,file_price,link_catalogue,file_driver_name,file_driver,link_driver,published,manufactory,types_id,${downloadCols}`;
    const sharedData = [
      value.code, value.other_languages1, cleanHtml(value.video), value.tawk_to, value.image, value.icon,
      value.price, value.tags.join(','), value.is_hot, value.teamview, effectiveOrdering, value.landing_page,
      value.file_catalogue, value.file_price, value.link_catalogue, value.file_driver_name, value.file_driver, value.link_driver,
      value.published, value.manufactoryId ? String(value.manufactoryId) : null, value.typeId,
      ...downloadValues,
    ];

    const enCols = `name_en,alias_en,summary_en,description_en,feature_details_en,seo_title_en,seo_keyword_en,seo_description_en`;
    const enData = [en.name_en, en.alias_en, en.summary_en, en.description_en, en.feature_details_en, en.seo_title_en, en.seo_keyword_en, en.seo_description_en];

    const viCols = `name,alias,summary,description,feature_details,seo_title,seo_keyword,seo_description`;
    const viData = [value.name, value.alias, value.summary, cleanHtml(value.description), cleanHtml(value.feature_details), value.seo_title, value.seo_keyword, value.seo_description];

    let row;
    if (id && locale === 'en') {
      const updateCols = `${enCols},${sharedCols}`;
      const updateData = [...enData, ...sharedData];
      [row] = await sql.unsafe(
        `UPDATE ${TABLES.p} SET ${updateCols.split(',').map((column, index) => `${column}=$${index + 1}`).join(',')},edited_time=now() WHERE id=$${updateData.length + 1} RETURNING id, COALESCE(NULLIF(btrim(name_en), ''), name) AS name`,
        [...updateData, id]
      );
    } else if (id) {
      const updateCols = `${viCols},${enCols},${sharedCols}`;
      const updateData = [...viData, ...enData, ...sharedData];
      [row] = await sql.unsafe(
        `UPDATE ${TABLES.p} SET ${updateCols.split(',').map((column, index) => `${column}=$${index + 1}`).join(',')},edited_time=now() WHERE id=$${updateData.length + 1} RETURNING id,name`,
        [...updateData, id]
      );
    } else {
      const insertCols = `${viCols},${enCols},${sharedCols}`;
      const insertData = [...viData, ...enData, ...sharedData];
      [row] = await sql.unsafe(
        `INSERT INTO ${TABLES.p}(${insertCols},hits,show_in_home,is_sell,rating_count,is_new,created_time,edited_time) VALUES(${insertData.map((_, index) => `$${index + 1}`).join(',')},0,false,false,0,false,now(),now()) RETURNING id,name`,
        insertData
      );
    }

    for (const [table, column, ids] of [[TABLES.cr, 'category_id', value.categoryIds], [TABLES.ar, 'application_id', value.applicationIds], [TABLES.rr, 'related_product_id', value.relatedProductIds]] as const) {
      await sql.unsafe(`DELETE FROM ${table} WHERE product_id=$1`, [row.id]);
      for (const [ordering, relationId] of ids.entries()) {
        await sql.unsafe(
          `INSERT INTO ${table}(product_id,${column}${table === TABLES.ar || table === TABLES.rr ? ',ordering' : ''}) VALUES($1,$2${table === TABLES.ar || table === TABLES.rr ? ',$3' : ''})`,
          table === TABLES.ar || table === TABLES.rr ? [row.id, relationId, ordering] : [row.id, relationId]
        );
      }
    }
    if (Array.isArray(value.gallery)) {
      await sql.unsafe(`DELETE FROM ${TABLES.im} WHERE record_id=$1`, [row.id]);
      for (const [ordering, imageUrl] of value.gallery.entries()) {
        await sql.unsafe(
          `INSERT INTO ${TABLES.im}(record_id,image,ordering) VALUES($1,$2,$3)`,
          [row.id, imageUrl, ordering]
        );
      }
    }
    await writeAuditEvent(actor, { action: id ? AUDIT_ACTIONS.PRODUCT_UPDATED : AUDIT_ACTIONS.PRODUCT_CREATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT, entityId: String(row.id), entityTitle: String(row.name), module: 'products', workspace: locale, result: 'success', before, after: value }, sql);
    invalidateProductCache();
    return { id: String(row.id) };
  });
}

export async function setProductsPublished(locale: ProductLocale, ids: number[], published: boolean, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const rows = await sql.unsafe(`UPDATE ${TABLES.p} SET published=$1,edited_time=now() WHERE id=ANY($2::int[]) RETURNING id,name`, [published, ids]);
    if (rows.length !== ids.length) throw new Error('Một hoặc nhiều sản phẩm không tồn tại.');
    for (const row of rows) {
      await writeAuditEvent(actor, { action: AUDIT_ACTIONS.PRODUCT_STATUS_CHANGED, entityType: AUDIT_ENTITY_TYPES.PRODUCT, entityId: String(row.id), entityTitle: String(row.name), module: 'products', workspace: locale, result: 'success', after: { published } }, sql);
    }
    invalidateProductCache();
  });
}

export async function setProductsFeatured(locale: ProductLocale, ids: number[], featured: boolean, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    if (featured) {
      await enforceFeaturedSlotCapacity(sql, {
        table: 'cic_products',
        featuredColumn: 'is_hot',
        maxSlots: FEATURED_CONTENT_LIMITS.product,
        excludeIds: ids,
        incomingCount: ids.length,
        requestedOrdering: 1,
      });
    }
    const rows = await sql.unsafe(`UPDATE ${TABLES.p} SET is_hot=$1,edited_time=now() WHERE id=ANY($2::int[]) RETURNING id,name`, [featured, ids]);
    if (rows.length !== ids.length) throw new Error('Một hoặc nhiều sản phẩm không tồn tại.');
    for (const row of rows) {
      await writeAuditEvent(actor, { action: AUDIT_ACTIONS.PRODUCT_UPDATED, entityType: AUDIT_ENTITY_TYPES.PRODUCT, entityId: String(row.id), entityTitle: String(row.name), module: 'products', workspace: locale, result: 'success', after: { is_hot: featured } }, sql);
    }
    invalidateProductCache();
  });
}

export async function trashProduct(locale: ProductLocale, id: number, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const moved = await moveProductToTrash(sql, locale, id, actor.legacyUserId);
    await writeAuditEvent(actor, { action: AUDIT_ACTIONS.PRODUCT_TRASHED, entityType: AUDIT_ENTITY_TYPES.PRODUCT, entityId: String(id), entityTitle: moved.title, module: 'products', workspace: locale, result: 'success', after: { trashId: moved.trashId } }, sql);
    invalidateProductCache();
    return moved;
  });
}
