import 'server-only';
import type { Sql } from 'postgres';

export type FeaturedSlotTable = 'cic_event' | 'cic_products' | 'cic_projects' | 'cic_services';
export type FeaturedFlagColumn = 'is_hot' | 'is_featured' | null;

export interface EnforceFeaturedSlotOptions {
  table: FeaturedSlotTable;
  featuredColumn: FeaturedFlagColumn;
  maxSlots: number;
  currentId?: number | null;
  excludeIds?: number[];
  requestedOrdering?: number | null;
  incomingCount?: number;
}

/**
 * Enforces a bounded number of featured/pinned items per CMS module using an
 * advisory transaction lock. When pinning would exceed `maxSlots`, excess tail
 * items are automatically demoted back to Normal (`ordering = 50`) and remaining
 * pinned items are compacted into sequential `1..maxSlots` slots.
 *
 * Returns the resolved starting ordering slot (`1..maxSlots`) for the incoming item(s).
 */
export async function enforceFeaturedSlotCapacity(
  sql: Sql,
  options: EnforceFeaturedSlotOptions
): Promise<number> {
  const { table, featuredColumn, maxSlots } = options;
  const excluded = Array.from(
    new Set([
      ...(options.currentId ? [options.currentId] : []),
      ...(options.excludeIds ?? []),
    ])
  ).filter((n) => Number.isInteger(n) && n > 0);
  const incomingCount = Math.max(1, options.incomingCount ?? (options.excludeIds?.length || 1));
  const keepCount = Math.max(0, maxSlots - incomingCount);

  await sql.unsafe('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
    `${table}:featured_slots`,
  ]);

  const activeCondition = featuredColumn
    ? `${featuredColumn} IS TRUE`
    : `coalesce(ordering, 0) BETWEEN 1 AND ${maxSlots}`;

  const existingRows = await sql.unsafe<{ id: number; ordering: number | null }[]>(
    `SELECT id, ordering
     FROM ${table}
     WHERE (${activeCondition})
       AND (cardinality($1::int[]) = 0 OR NOT (id = ANY($1::int[])))
     ORDER BY
       CASE WHEN coalesce(ordering, 0) BETWEEN 1 AND ${maxSlots} THEN ordering ELSE ${maxSlots} + 1000 END ASC,
       id DESC`,
    [excluded]
  );

  const keepRows = existingRows.slice(0, keepCount);
  const demoteIds = existingRows.slice(keepCount).map((row) => Number(row.id));

  if (demoteIds.length > 0) {
    if (featuredColumn) {
      await sql.unsafe(
        `UPDATE ${table}
         SET ${featuredColumn} = false,
             ordering = CASE WHEN coalesce(ordering, 0) < 50 THEN 50 ELSE ordering END
         WHERE id = ANY($1::int[])`,
        [demoteIds]
      );
    } else {
      await sql.unsafe(
        `UPDATE ${table}
         SET ordering = 50
         WHERE id = ANY($1::int[])`,
        [demoteIds]
      );
    }
  }

  // Clamp requested slot to [1, keepRows.length + 1] (default #1 when unset/out-of-range)
  const rawOrder = Number(options.requestedOrdering ?? 0);
  const targetSlot =
    Number.isInteger(rawOrder) && rawOrder >= 1 && rawOrder <= maxSlots
      ? Math.min(rawOrder, keepRows.length + 1)
      : 1;

  // Compact kept rows around targetSlot so slots 1..N stay gap-free
  if (keepRows.length > 0) {
    const keepIds: number[] = [];
    const keepOrders: number[] = [];
    let nextOrd = 1;
    for (const row of keepRows) {
      if (nextOrd === targetSlot) nextOrd += incomingCount;
      keepIds.push(Number(row.id));
      keepOrders.push(nextOrd);
      nextOrd += 1;
    }

    await sql.unsafe(
      `UPDATE ${table} AS t
       SET ordering = u.ord
       FROM unnest($1::int[], $2::int[]) AS u(id, ord)
       WHERE t.id = u.id`,
      [keepIds, keepOrders]
    );
  }

  return targetSlot;
}
