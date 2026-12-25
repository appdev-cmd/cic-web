import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { HomeHeroTickerItemModel } from '@/shared/page-content/models';

type TickerMode = 'custom_text' | 'manual_news' | 'auto_hot' | undefined;

function toPlainTickerItems(titles: readonly string[]): HomeHeroTickerItemModel[] {
  return titles.map((title) => ({ title }));
}

function mapNewsTickerRows(rows: readonly Record<string, unknown>[]): HomeHeroTickerItemModel[] {
  const items: HomeHeroTickerItemModel[] = [];
  for (const row of rows) {
    const title = String(row.title ?? '').trim();
    if (!title) continue;
    const rawId = Number(row.id);
    const id = Number.isInteger(rawId) && rawId > 0 ? rawId : undefined;
    const rawAlias = String(row.alias ?? '').trim();
    const slug = rawAlias || (id !== undefined ? String(id) : undefined);
    items.push({ id, title, slug });
  }
  return items;
}

/**
 * Resolves homepage hero ticker items with news IDs/slugs so public links navigate directly to detail pages.
 * Matches CMS `HotNewsTickerEditor` default behavior by treating an unset `tickerMode` as `'auto_hot'`.
 */
export async function resolveHomeHeroTickerItems(
  heroConfig: Record<string, unknown>,
  isEn: boolean,
): Promise<HomeHeroTickerItemModel[]> {
  const sql = getPostgresClient();
  const rawMarquee =
    Array.isArray(heroConfig.marqueeTexts) && heroConfig.marqueeTexts.length > 0
      ? heroConfig.marqueeTexts
      : Array.isArray(heroConfig.tickerItems) && heroConfig.tickerItems.length > 0
        ? heroConfig.tickerItems
        : [];
  const marqueeTexts = rawMarquee
    .map((item: unknown) => String(item ?? '').trim())
    .filter((text: string) => text.length > 0);

  const tickerMode: TickerMode =
    heroConfig.tickerMode === 'custom_text' ||
    heroConfig.tickerMode === 'manual_news' ||
    heroConfig.tickerMode === 'auto_hot'
      ? heroConfig.tickerMode
      : undefined;

  const rawLimit = Number(heroConfig.tickerLimit);
  const tickerLimit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(20, Math.round(rawLimit)) : 6;

  const manualIds = Array.isArray(heroConfig.tickerNewsIds)
    ? heroConfig.tickerNewsIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
    : [];

  if (tickerMode === 'custom_text' && marqueeTexts.length > 0) {
    return toPlainTickerItems(marqueeTexts);
  }

  try {
    if (tickerMode === 'manual_news' && manualIds.length > 0) {
      const pickedRows = isEn
        ? await sql`
            SELECT
              id,
              COALESCE(NULLIF(btrim(title_en), ''), title) AS title,
              COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias
            FROM cic_news
            WHERE published = true AND id = ANY(${manualIds})
          `
        : await sql`
            SELECT id, title, alias
            FROM cic_news
            WHERE published = true AND id = ANY(${manualIds})
          `;
      const byId = new Map<number, HomeHeroTickerItemModel>();
      for (const item of mapNewsTickerRows(pickedRows)) {
        if (item.id !== undefined) {
          byId.set(item.id, item);
        }
      }
      const ordered = manualIds
        .map((id) => byId.get(id))
        .filter((item): item is HomeHeroTickerItemModel => Boolean(item));
      if (ordered.length > 0) return ordered;
      if (marqueeTexts.length > 0) return toPlainTickerItems(marqueeTexts);
    }

    const localeTitleSql = isEn
      ? sql`AND NULLIF(btrim(title_en), '') IS NOT NULL`
      : sql`AND NULLIF(btrim(title), '') IS NOT NULL`;
    const selectCols = isEn
      ? sql`id, title_en AS title, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias`
      : sql`id, title, alias`;

    let hotNewsRows = await sql`
      SELECT ${selectCols}
      FROM cic_news
      WHERE published = true
        AND is_hot = true
        AND (start_time IS NULL OR start_time <= NOW())
        AND coalesce(category_id, 0) <> 11
        AND coalesce(category_name, '') NOT ILIKE '%cổ đông%'
        AND coalesce(category_name, '') NOT ILIKE '%báo cáo%'
        AND coalesce(category_name, '') NOT ILIKE '%điều lệ%'
        ${localeTitleSql}
      ORDER BY
        CASE WHEN coalesce(ordering, 0) > 0 THEN ordering ELSE 999 END ASC,
        coalesce(start_time, created_time) DESC NULLS LAST,
        id DESC
      LIMIT ${tickerLimit}
    `;

    if (hotNewsRows.length === 0) {
      hotNewsRows = await sql`
        SELECT ${selectCols}
        FROM cic_news
        WHERE published = true
          AND (start_time IS NULL OR start_time <= NOW())
          AND coalesce(category_id, 0) <> 11
          AND coalesce(category_name, '') NOT ILIKE '%cổ đông%'
          AND coalesce(category_name, '') NOT ILIKE '%báo cáo%'
          AND coalesce(category_name, '') NOT ILIKE '%điều lệ%'
          ${localeTitleSql}
        ORDER BY coalesce(start_time, created_time) DESC NULLS LAST, id DESC
        LIMIT ${tickerLimit}
      `;
    }

    const liveItems = mapNewsTickerRows(hotNewsRows);
    return liveItems.length > 0 ? liveItems : toPlainTickerItems(marqueeTexts);
  } catch (tickerErr) {
    console.warn('[homeHeroTickerResolver] Failed to load hot news ticker:', tickerErr);
    return toPlainTickerItems(marqueeTexts);
  }
}
