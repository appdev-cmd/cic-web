import 'server-only';
import type { Sql } from 'postgres';
import type { CmsPrincipal } from '@/server/auth/guards';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { withTransaction } from '@/server/db/postgres';
import { moveEventToTrash } from '@/features/trash/server/adapters/event';
import type { EventInput } from '../schemas/eventInput';
import type { EventLocale } from '../types';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { parseVietnamTimestampMs, toVietnamIsoTimestamp } from '@/shared/lib/vietnam-time';
import { FEATURED_CONTENT_LIMITS } from '@/cms/modules/featuredContentPolicy';
import { enforceFeaturedSlotCapacity } from '@/server/cms/featured-slots';

const cleanHtml = (value: string) => sanitizeHtmlContent(value);
const nullIfEmpty = (value?: string | null) => {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
};

async function validate(
  sql: Sql,
  locale: EventLocale,
  id: number | null,
  input: EventInput
) {
  const aliasColumn = locale === 'en' ? 'alias_en' : 'alias';
  const dup = await sql.unsafe(
    `SELECT 1 FROM cic_event WHERE lower(btrim(${aliasColumn})) = lower(btrim($1)) AND ($2::int IS NULL OR id <> $2)`,
    [input.alias, id]
  );
  if (dup.length > 0) {
    throw new Error('Alias đã được sự kiện khác sử dụng.');
  }
  if (locale === 'vi' && input.alias_en?.trim()) {
    const dupEn = await sql.unsafe(
      `SELECT 1 FROM cic_event WHERE lower(btrim(alias_en)) = lower(btrim($1)) AND ($2::int IS NULL OR id <> $2)`,
      [input.alias_en.trim(), id]
    );
    if (dupEn.length > 0) {
      throw new Error('Alias Tiếng Anh đã được sự kiện khác sử dụng.');
    }
  }

  // Ràng buộc thời gian kết thúc phải sau thời gian bắt đầu (chuẩn hóa GMT+7)
  const start = parseVietnamTimestampMs(input.timeEvent);
  const end = parseVietnamTimestampMs(input.endTime);
  if (start === null || end === null || end <= start) {
    throw new Error('Thời gian kết thúc phải sau thời gian bắt đầu.');
  }
}

export async function saveEvent(
  locale: EventLocale,
  id: number | null,
  input: EventInput,
  actor: CmsPrincipal
) {
  return withTransaction(async (sql) => {
    await validate(sql, locale, id, input);

    const before = id
      ? (
          await sql.unsafe(
            `SELECT id, title, alias, title_en, alias_en, published, is_hot FROM cic_event WHERE id = $1 FOR UPDATE`,
            [id]
          )
        )[0]
      : null;

    if (id && !before) throw new Error('Không tìm thấy sự kiện.');

    // Tự động cân bằng giới hạn sự kiện nổi bật (tối đa 4 — tự đẩy #4 xuống Thường nếu vượt)
    const effectiveOrdering = input.isHot
      ? await enforceFeaturedSlotCapacity(sql, {
          table: 'cic_event',
          featuredColumn: 'is_hot',
          maxSlots: FEATURED_CONTENT_LIMITS.event,
          currentId: id,
          requestedOrdering: input.ordering,
        })
      : input.ordering;

    let rows;
    if (locale === 'en' && id) {
      const values = [
        input.title_en?.trim() || input.title,
        input.alias_en?.trim() || input.alias,
        input.chu_de_en?.trim() || input.chuDe,
        input.place_en?.trim() || input.place,
        new Date(toVietnamIsoTimestamp(input.timeEvent)).toISOString(),
        new Date(toVietnamIsoTimestamp(input.endTime)).toISOString(),
        input.specificTime,
        input.linkDangky,
        input.summary_en?.trim() || input.summary,
        cleanHtml(input.content_en?.trim() ? input.content_en : input.content),
        input.image,
        input.tags.join(', '),
        input.published,
        input.isHot,
        input.showInHomepage,
        effectiveOrdering,
        input.seo_title_en?.trim() || input.seoTitle,
        input.seo_keyword_en?.trim() || input.seoKeyword,
        input.seo_description_en?.trim() || input.seoDescription,
        input.tawkTo,
        input.productsRelated.join(','),
        input.newsRelated.join(','),
        input.eventRelated.join(','),
      ];
      const columns = [
        'title_en',
        'alias_en',
        'chu_de_en',
        'place_en',
        'time_event',
        'end_time',
        'specific_time',
        'link_dangky',
        'summary_en',
        'content_en',
        'image',
        'tags',
        'published',
        'is_hot',
        'show_in_homepage',
        'ordering',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
        'tawk_to',
        'products_related',
        'news_related',
        'event_related',
      ];
      rows = await sql.unsafe(
        `UPDATE cic_event 
         SET ${columns.map((c, i) => `${c} = $${i + 1}`).join(',')}, updated_time = now(), author_last_id = $${values.length + 1} 
         WHERE id = $${values.length + 2} 
         RETURNING id, COALESCE(NULLIF(btrim(title_en),''), title) AS title`,
        [...values, actor.legacyUserId, id]
      );
    } else {
      const isEnInsert = locale === 'en';
      const values = [
        input.title,
        input.alias,
        input.chuDe,
        input.place,
        new Date(toVietnamIsoTimestamp(input.timeEvent)).toISOString(),
        new Date(toVietnamIsoTimestamp(input.endTime)).toISOString(),
        input.specificTime,
        input.linkDangky,
        input.summary,
        cleanHtml(input.content),
        input.image,
        input.tags.join(', '),
        input.published,
        input.isHot,
        input.showInHomepage,
        effectiveOrdering,
        input.seoTitle,
        input.seoKeyword,
        input.seoDescription,
        input.tawkTo,
        input.productsRelated.join(','),
        input.newsRelated.join(','),
        input.eventRelated.join(','),
        isEnInsert ? (input.title_en?.trim() || input.title) : nullIfEmpty(input.title_en),
        isEnInsert ? (input.alias_en?.trim() || input.alias) : nullIfEmpty(input.alias_en),
        isEnInsert ? (input.chu_de_en?.trim() || input.chuDe) : nullIfEmpty(input.chu_de_en),
        isEnInsert ? (input.place_en?.trim() || input.place) : nullIfEmpty(input.place_en),
        isEnInsert ? (input.summary_en?.trim() || input.summary) : nullIfEmpty(input.summary_en),
        isEnInsert
          ? cleanHtml(input.content_en?.trim() ? input.content_en : input.content)
          : input.content_en?.trim()
          ? cleanHtml(input.content_en)
          : null,
        isEnInsert ? (input.seo_title_en?.trim() || input.seoTitle) : nullIfEmpty(input.seo_title_en),
        isEnInsert ? (input.seo_keyword_en?.trim() || input.seoKeyword) : nullIfEmpty(input.seo_keyword_en),
        isEnInsert ? (input.seo_description_en?.trim() || input.seoDescription) : nullIfEmpty(input.seo_description_en),
      ];

      const columns = [
        'title',
        'alias',
        'chu_de',
        'place',
        'time_event',
        'end_time',
        'specific_time',
        'link_dangky',
        'summary',
        'content',
        'image',
        'tags',
        'published',
        'is_hot',
        'show_in_homepage',
        'ordering',
        'seo_title',
        'seo_keyword',
        'seo_description',
        'tawk_to',
        'products_related',
        'news_related',
        'event_related',
        'title_en',
        'alias_en',
        'chu_de_en',
        'place_en',
        'summary_en',
        'content_en',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
      ];

      rows = id
        ? await sql.unsafe(
            `UPDATE cic_event 
             SET ${columns.map((c, i) => `${c} = $${i + 1}`).join(',')}, updated_time = now(), author_last_id = $${values.length + 1} 
             WHERE id = $${values.length + 2} 
             RETURNING id, title`,
            [...values, actor.legacyUserId, id]
          )
        : await sql.unsafe(
            `INSERT INTO cic_event(${columns.join(',')}, created_time, updated_time, author_id, author_last_id) 
             VALUES(${values.map((_, i) => `$${i + 1}`).join(',')}, now(), now(), $${values.length + 1}, $${values.length + 1}) 
             RETURNING id, title`,
            [...values, actor.legacyUserId]
          );
    }

    const row = rows[0];

    await writeAuditEvent(
      actor,
      {
        action: id ? AUDIT_ACTIONS.EVENT_UPDATED : AUDIT_ACTIONS.EVENT_CREATED,
        entityType: AUDIT_ENTITY_TYPES.EVENT,
        entityId: String(row.id),
        entityTitle: String(row.title),
        module: 'events',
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

export async function setEventsPublished(
  locale: EventLocale,
  ids: number[],
  published: boolean,
  actor: CmsPrincipal
) {
  return withTransaction(async (sql) => {
    const rows = await sql.unsafe(
      `UPDATE cic_event 
       SET published = $1, updated_time = now(), author_last_id = $2 
       WHERE id = ANY($3::int[]) 
       RETURNING id, title`,
      [published, actor.legacyUserId, ids]
    );

    if (rows.length !== new Set(ids).size) {
      throw new Error('Một hoặc nhiều sự kiện không tồn tại.');
    }

    for (const row of rows) {
      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.EVENT_STATUS_CHANGED,
          entityType: AUDIT_ENTITY_TYPES.EVENT,
          entityId: String(row.id),
          entityTitle: String(row.title),
          module: 'events',
          workspace: locale,
          result: 'success',
          after: { published },
        },
        sql
      );
    }
  });
}

export async function trashEvent(
  locale: EventLocale,
  id: number,
  actor: CmsPrincipal
) {
  return withTransaction(async (sql) => {
    const moved = await moveEventToTrash(sql, locale, id, actor.legacyUserId);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.EVENT_TRASHED,
        entityType: AUDIT_ENTITY_TYPES.EVENT,
        entityId: String(id),
        entityTitle: moved.title,
        module: 'events',
        workspace: locale,
        result: 'success',
        after: { trashId: moved.trashId },
      },
      sql
    );
    return moved;
  });
}
