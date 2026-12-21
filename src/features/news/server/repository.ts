import 'server-only';
import type { Sql } from 'postgres';
import type { CmsPrincipal } from '@/server/auth/guards';
import { withTransaction } from '@/server/db/postgres';
import { writeAuditEvent } from '@/server/audit/writer';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { moveNewsToTrash } from '@/features/trash/server/adapters/news';
import { isShareholderCategory } from '../domain/newsSpotlight';
import type { NewsInput } from '../schemas/newsInput';
import { assertNewsPlacementCapacity, type NewsLocale } from './placement';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';

const cleanHtml = (value: string) => sanitizeHtmlContent(value);
const csv = (values: number[]) => [...new Set(values)].join(',');
const nullIfEmpty = (value?: string | null) => {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
};

async function validate(sql: Sql, locale: NewsLocale, id: number | null, value: NewsInput) {
  if (locale === 'en') {
    if (
      (
        await sql.unsafe(
          `SELECT 1 FROM cic_news WHERE (lower(btrim(alias_en))=lower(btrim($1)) OR ($2::int IS NULL AND lower(btrim(alias))=lower(btrim($1)))) AND ($2::int IS NULL OR id<>$2) LIMIT 1`,
          [value.alias, id]
        )
      ).length
    ) {
      throw new Error('Alias đã được bài viết khác sử dụng.');
    }
  } else {
    if (
      (
        await sql.unsafe(
          `SELECT 1 FROM cic_news WHERE lower(btrim(alias))=lower(btrim($1)) AND ($2::int IS NULL OR id<>$2) LIMIT 1`,
          [value.alias, id]
        )
      ).length
    ) {
      throw new Error('Alias đã được bài viết khác sử dụng.');
    }
    if (value.alias_en?.trim()) {
      if (
        (
          await sql.unsafe(
            `SELECT 1 FROM cic_news WHERE lower(btrim(alias_en))=lower(btrim($1)) AND ($2::int IS NULL OR id<>$2) LIMIT 1`,
            [value.alias_en.trim(), id]
          )
        ).length
      ) {
        throw new Error('Alias Tiếng Anh đã được bài viết khác sử dụng.');
      }
    }
  }

  const catRows = await sql.unsafe<Array<{ id: number; alias: string; name: string; parent_id: number | null }>>(
    `SELECT id, alias, name, parent_id FROM cic_news_categories WHERE id=$1`,
    [value.categoryId]
  );
  if (!catRows.length) {
    throw new Error('Danh mục tin tức không hợp lệ.');
  }
  const cat = catRows[0];
  const isShareholderCat =
    isShareholderCategory(cat.alias, cat.name) ||
    String(cat.id) === '11' ||
    String(cat.parent_id ?? '') === '11';
  if (isShareholderCat) {
    value.isHot = false;
    value.showInHomepage = false;
  }
  // Filter out self-reference or stale deleted related IDs gracefully instead of blocking save/publish on legacy articles.
  const filteredRelatedNews = value.relatedNewsIds.filter((relId) => relId !== (id ?? -1));
  if (filteredRelatedNews.length) {
    const validNewsRows = await sql.unsafe<Array<{ id: number }>>(
      `SELECT id FROM cic_news WHERE id=ANY($1::int[])`,
      [filteredRelatedNews]
    );
    const validNewsSet = new Set(validNewsRows.map((r) => Number(r.id)));
    value.relatedNewsIds = filteredRelatedNews.filter((relId) => validNewsSet.has(relId));
  } else {
    value.relatedNewsIds = [];
  }
  if (value.relatedProductIds.length) {
    const validProdRows = await sql.unsafe<Array<{ id: number }>>(
      `SELECT id FROM cic_products WHERE id=ANY($1::int[])`,
      [value.relatedProductIds]
    );
    const validProdSet = new Set(validProdRows.map((r) => Number(r.id)));
    value.relatedProductIds = value.relatedProductIds.filter((relId) => validProdSet.has(relId));
  }
}

export async function saveNews(locale: NewsLocale, id: number | null, value: NewsInput, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    await validate(sql, locale, id, value);
    const before = id
      ? (
          await sql.unsafe(
            `SELECT id,title,alias,title_en,alias_en,published,is_hot,show_in_homepage FROM cic_news WHERE id=$1 FOR UPDATE`,
            [id]
          )
        )[0]
      : null;
    if (id && !before) throw new Error('Không tìm thấy bài viết.');
    if (value.isHot && !before?.is_hot) await assertNewsPlacementCapacity(sql, locale, 'hot', id);
    if (value.showInHomepage && !before?.show_in_homepage) await assertNewsPlacementCapacity(sql, locale, 'home', id);

    const effectiveOrdering =
      (value.isHot || value.showInHomepage) && (value.ordering <= 0 || value.ordering > 6)
        ? 1
        : value.ordering;

    let row;
    if (locale === 'en' && id) {
      const data = [
        value.title_en?.trim() || value.title,
        value.alias_en?.trim() || value.alias,
        value.other_languages1,
        value.categoryId,
        value.summary_en?.trim() || value.summary,
        cleanHtml(value.content_en?.trim() ? value.content_en : value.content),
        value.image,
        cleanHtml(value.video),
        value.fileUpload,
        value.tags.join(','),
        csv(value.relatedNewsIds),
        csv(value.relatedProductIds),
        value.startTime,
        value.endTime || null,
        value.published,
        value.isHot,
        value.showInHomepage,
        effectiveOrdering,
        value.seo_title_en?.trim() || value.seoTitle,
        value.seo_keyword_en?.trim() || value.seoKeyword,
        value.seo_description_en?.trim() || value.seoDescription,
        value.tawkTo,
        actor.fullName,
        actor.legacyUserId,
      ];
      const columns = [
        'title_en',
        'alias_en',
        'other_languages1',
        'category_id',
        'summary_en',
        'content_en',
        'image',
        'video',
        'file_upload',
        'tags',
        'news_related',
        'products_related',
        'start_time',
        'end_time',
        'published',
        'is_hot',
        'show_in_homepage',
        'ordering',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
        'tawk_to',
        'author_last',
        'author_last_id',
      ];
      [row] = await sql.unsafe(
        `UPDATE cic_news SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(',')},updated_time=now() WHERE id=$${data.length + 1} RETURNING id,COALESCE(NULLIF(btrim(title_en),''),title) AS title`,
        [...data, id]
      );
    } else {
      const isEnInsert = locale === 'en';
      const data = [
        isEnInsert ? null : nullIfEmpty(value.title),
        isEnInsert ? null : nullIfEmpty(value.alias),
        value.other_languages1,
        value.categoryId,
        isEnInsert ? null : nullIfEmpty(value.summary),
        isEnInsert ? null : value.content?.trim() ? cleanHtml(value.content) : null,
        value.image,
        cleanHtml(value.video),
        value.fileUpload,
        value.tags.join(','),
        csv(value.relatedNewsIds),
        csv(value.relatedProductIds),
        value.startTime,
        value.endTime || null,
        value.published,
        value.isHot,
        value.showInHomepage,
        effectiveOrdering,
        isEnInsert ? null : nullIfEmpty(value.seoTitle),
        isEnInsert ? null : nullIfEmpty(value.seoKeyword),
        isEnInsert ? null : nullIfEmpty(value.seoDescription),
        value.tawkTo,
        isEnInsert ? nullIfEmpty(value.title_en?.trim() || value.title) : nullIfEmpty(value.title_en),
        isEnInsert ? nullIfEmpty(value.alias_en?.trim() || value.alias) : nullIfEmpty(value.alias_en),
        isEnInsert ? nullIfEmpty(value.summary_en?.trim() || value.summary) : nullIfEmpty(value.summary_en),
        isEnInsert
          ? cleanHtml(value.content_en?.trim() ? value.content_en : value.content)
          : value.content_en?.trim()
          ? cleanHtml(value.content_en)
          : null,
        isEnInsert ? nullIfEmpty(value.seo_title_en?.trim() || value.seoTitle) : nullIfEmpty(value.seo_title_en),
        isEnInsert ? nullIfEmpty(value.seo_keyword_en?.trim() || value.seoKeyword) : nullIfEmpty(value.seo_keyword_en),
        isEnInsert ? nullIfEmpty(value.seo_description_en?.trim() || value.seoDescription) : nullIfEmpty(value.seo_description_en),
        actor.fullName,
        actor.legacyUserId,
      ];
      const columns = [
        'title',
        'alias',
        'other_languages1',
        'category_id',
        'summary',
        'content',
        'image',
        'video',
        'file_upload',
        'tags',
        'news_related',
        'products_related',
        'start_time',
        'end_time',
        'published',
        'is_hot',
        'show_in_homepage',
        'ordering',
        'seo_title',
        'seo_keyword',
        'seo_description',
        'tawk_to',
        'title_en',
        'alias_en',
        'summary_en',
        'content_en',
        'seo_title_en',
        'seo_keyword_en',
        'seo_description_en',
        'author_last',
        'author_last_id',
      ];
      if (id) {
        [row] = await sql.unsafe(
          `UPDATE cic_news SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(',')},updated_time=now() WHERE id=$${data.length + 1} RETURNING id,COALESCE(NULLIF(btrim(title),''),title_en) AS title`,
          [...data, id]
        );
      } else {
        [row] = await sql.unsafe(
          `INSERT INTO cic_news(${columns.join(',')},hits,display_title,is_new,created_time,updated_time,author,author_id) VALUES(${data.map((_, index) => `$${index + 1}`).join(',')},0,true,true,now(),now(),$${data.length - 1},$${data.length}) RETURNING id,COALESCE(NULLIF(btrim(title),''),title_en) AS title`,
          data
        );
      }
    }

    await writeAuditEvent(
      actor,
      {
        action: id ? AUDIT_ACTIONS.NEWS_UPDATED : AUDIT_ACTIONS.NEWS_CREATED,
        entityType: AUDIT_ENTITY_TYPES.NEWS,
        entityId: String(row.id),
        entityTitle: String(row.title),
        module: 'news',
        workspace: locale,
        result: 'success',
        before,
        after: value,
      },
      sql
    );
    return { id: String(row.id) };
  });
}

export async function setNewsPublished(locale: NewsLocale, ids: number[], published: boolean, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const rows = await sql.unsafe(
      `UPDATE cic_news SET published=$1,updated_time=now() WHERE id=ANY($2::int[]) RETURNING id,title`,
      [published, ids]
    );
    if (rows.length !== new Set(ids).size) throw new Error('Một hoặc nhiều bài viết không tồn tại.');
    for (const row of rows) {
      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.NEWS_STATUS_CHANGED,
          entityType: AUDIT_ENTITY_TYPES.NEWS,
          entityId: String(row.id),
          entityTitle: String(row.title),
          module: 'news',
          workspace: locale,
          result: 'success',
          after: { published },
        },
        sql
      );
    }
  });
}

export async function setNewsPlacement(
  locale: NewsLocale,
  id: number,
  placement: 'hot' | 'home',
  enabled: boolean,
  actor: CmsPrincipal
) {
  return withTransaction(async (sql) => {
    const column = placement === 'hot' ? 'is_hot' : 'show_in_homepage';
    const current = (
      await sql.unsafe(`SELECT id,title,${column} enabled FROM cic_news WHERE id=$1 FOR UPDATE`, [id])
    )[0];
    if (!current) throw new Error('Không tìm thấy bài viết.');
    if (enabled && !current.enabled) await assertNewsPlacementCapacity(sql, locale, placement, id);
    await sql.unsafe(`UPDATE cic_news SET ${column}=$1,updated_time=now() WHERE id=$2`, [enabled, id]);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.NEWS_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.NEWS,
        entityId: String(id),
        entityTitle: String(current.title),
        module: 'news',
        workspace: locale,
        result: 'success',
        after: { [column]: enabled },
      },
      sql
    );
  });
}

export async function trashNews(locale: NewsLocale, id: number, actor: CmsPrincipal) {
  return withTransaction(async (sql) => {
    const moved = await moveNewsToTrash(sql, locale, id, actor.legacyUserId);
    await writeAuditEvent(
      actor,
      {
        action: AUDIT_ACTIONS.NEWS_TRASHED,
        entityType: AUDIT_ENTITY_TYPES.NEWS,
        entityId: String(id),
        entityTitle: moved.title,
        module: 'news',
        workspace: locale,
        result: 'success',
        after: { trashId: moved.trashId },
      },
      sql
    );
    return moved;
  });
}
