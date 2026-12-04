import 'server-only';
import type { Sql } from 'postgres';

export type NewsLocale = 'vi' | 'en';
export const NEWS_PLACEMENT_LIMIT = 6;
export type NewsPlacement = 'hot' | 'home';

const columnByPlacement: Record<NewsPlacement, 'is_hot' | 'show_in_homepage'> = {
  hot: 'is_hot',
  home: 'show_in_homepage',
};

/**
 * Enforces the bounded featured slot limit (6 items) for News placements (`is_hot` / `show_in_homepage`).
 * When pinning an article would exceed `NEWS_PLACEMENT_LIMIT`, excess tail articles are automatically
 * demoted back to Normal instead of blocking the editor with an error.
 */
export async function assertNewsPlacementCapacity(
  sql: Sql,
  _locale: NewsLocale,
  placement: NewsPlacement,
  articleId: number | null,
) {
  const table = 'cic_news';
  const column = columnByPlacement[placement];
  const otherColumn = placement === 'hot' ? 'show_in_homepage' : 'is_hot';

  await sql.unsafe('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`${table}:${column}`]);

  const rows = await sql.unsafe<{ id: number; ordering: number | null }[]>(
    `SELECT id, ordering
     FROM ${table}
     WHERE ${column} IS TRUE AND ($1::int IS NULL OR id <> $1)
     ORDER BY
       CASE WHEN coalesce(ordering, 0) BETWEEN 1 AND ${NEWS_PLACEMENT_LIMIT} THEN ordering ELSE ${NEWS_PLACEMENT_LIMIT} + 1000 END ASC,
       id DESC`,
    [articleId],
  );

  const keepCount = Math.max(0, NEWS_PLACEMENT_LIMIT - 1);
  const demoteIds = rows.slice(keepCount).map((row) => Number(row.id));
  if (demoteIds.length > 0) {
    await sql.unsafe(
      `UPDATE ${table}
       SET ${column} = false,
           ordering = CASE
             WHEN NOT coalesce(${otherColumn}, false) AND coalesce(ordering, 0) < 50 THEN 50
             ELSE ordering
           END,
           updated_time = now()
       WHERE id = ANY($1::int[])`,
      [demoteIds],
    );
  }
}
