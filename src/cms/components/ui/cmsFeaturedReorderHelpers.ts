export interface CmsFeaturedCandidateItem {
  id: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
  published: boolean;
}

export interface CmsUnifiedOrderSavePayload {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  pinnedChanged: boolean;
  nonFeaturedChanged: boolean;
}

export const NON_FEATURED_SORT_BASE = 100;

export function computeInitialReorderLists(params: {
  publishedItems: CmsFeaturedCandidateItem[];
  itemById: Map<string, CmsFeaturedCandidateItem>;
  initialPinnedIds: string[];
  initialNonFeaturedIds?: string[];
  quickPinItemId?: string | null;
  maxSlots: number;
}): { validPinned: string[]; defaultNonFeatured: string[] } {
  const {
    publishedItems,
    itemById,
    initialPinnedIds,
    initialNonFeaturedIds,
    quickPinItemId,
    maxSlots,
  } = params;

  const validPinned = initialPinnedIds
    .filter((id) => itemById.has(id))
    .slice(0, maxSlots);

  if (
    quickPinItemId &&
    itemById.has(quickPinItemId) &&
    !validPinned.includes(quickPinItemId)
  ) {
    if (validPinned.length < maxSlots) {
      validPinned.push(quickPinItemId);
    } else if (maxSlots > 0) {
      validPinned[maxSlots - 1] = quickPinItemId;
    }
  }

  const pinnedSet = new Set(validPinned);
  const rawBaseNonFeatured = (
    initialNonFeaturedIds && initialNonFeaturedIds.length > 0
      ? initialNonFeaturedIds
      : publishedItems.map((i) => i.id)
  ).filter((id) => itemById.has(id) && !pinnedSet.has(id));

  const seenNonFeatured = new Set(rawBaseNonFeatured);
  const missingNonFeatured = publishedItems
    .map((i) => i.id)
    .filter((id) => !pinnedSet.has(id) && !seenNonFeatured.has(id));

  return {
    validPinned,
    defaultNonFeatured: [...rawBaseNonFeatured, ...missingNonFeatured],
  };
}

/**
 * Ghim một mục từ Nhóm Thường lên Nhóm Nổi bật và tự động đồng bộ danh sách Nhóm Thường.
 * Nếu Nhóm Nổi bật đã đầy (`maxSlots`), mục bị đẩy khỏi vị trí cuối Nổi bật sẽ chuyển xuống đầu Nhóm Thường.
 */
export function pinItemIntoUnifiedOrder(params: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  id: string;
  maxSlots: number;
}): { pinnedIds: string[]; nonFeaturedIds: string[] } {
  const { pinnedIds, nonFeaturedIds, id, maxSlots } = params;
  const withoutPinned = pinnedIds.filter((item) => item !== id);
  const withoutNonFeatured = nonFeaturedIds.filter((item) => item !== id);

  if (maxSlots <= 0) {
    return { pinnedIds: withoutPinned, nonFeaturedIds: [id, ...withoutNonFeatured] };
  }

  if (withoutPinned.length >= maxSlots) {
    const combined = [id, ...withoutPinned];
    const nextPinned = combined.slice(0, maxSlots);
    const evicted = combined.slice(maxSlots);
    const nextNonFeatured = [
      ...evicted,
      ...withoutNonFeatured.filter((item) => !evicted.includes(item)),
    ];
    return { pinnedIds: nextPinned, nonFeaturedIds: nextNonFeatured };
  }

  return {
    pinnedIds: [...withoutPinned, id],
    nonFeaturedIds: withoutNonFeatured,
  };
}

/**
 * Gỡ một mục khỏi Nhóm Nổi bật và đưa ngay xuống đầu (#1) Nhóm Thường để tiếp tục quản lý thứ tự.
 */
export function unpinItemFromUnifiedOrder(params: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  id: string;
}): { pinnedIds: string[]; nonFeaturedIds: string[] } {
  const { pinnedIds, nonFeaturedIds, id } = params;
  const nextPinned = pinnedIds.filter((item) => item !== id);
  const nextNonFeatured = [id, ...nonFeaturedIds.filter((item) => item !== id)];
  return { pinnedIds: nextPinned, nonFeaturedIds: nextNonFeatured };
}

function areArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function didReorderListsChange(params: {
  initialPinnedIds: string[];
  initialNonFeaturedIds: string[];
  nextPinnedIds: string[];
  nextNonFeaturedIds: string[];
}): {
  pinnedChanged: boolean;
  nonFeaturedChanged: boolean;
  changedNonFeaturedPrefixIds: string[];
} {
  const pinnedChanged = !areArraysEqual(
    params.initialPinnedIds,
    params.nextPinnedIds
  );

  const nextPinnedSet = new Set(params.nextPinnedIds);
  const baseRemaining = params.initialNonFeaturedIds.filter(
    (id) => !nextPinnedSet.has(id)
  );

  let idxNext = params.nextNonFeaturedIds.length - 1;
  let idxBase = baseRemaining.length - 1;
  while (
    idxNext >= 0 &&
    idxBase >= 0 &&
    params.nextNonFeaturedIds[idxNext] === baseRemaining[idxBase]
  ) {
    idxNext--;
    idxBase--;
  }

  const unmatchedPrefixCount = idxNext + 1;
  if (unmatchedPrefixCount <= 0) {
    return {
      pinnedChanged,
      nonFeaturedChanged: false,
      changedNonFeaturedPrefixIds: [],
    };
  }

  const prefixLen = Math.min(
    params.nextNonFeaturedIds.length,
    Math.max(unmatchedPrefixCount, 30)
  );

  return {
    pinnedChanged,
    nonFeaturedChanged: true,
    changedNonFeaturedPrefixIds: params.nextNonFeaturedIds.slice(0, prefixLen),
  };
}

export function moveIdInList(
  list: string[],
  index: number,
  direction: -1 | 1
): string[] {
  const nextIdx = index + direction;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  if (!moved) return list;
  copy.splice(nextIdx, 0, moved);
  return copy;
}

export function moveIdToTop(list: string[], id: string): string[] {
  const idx = list.indexOf(id);
  if (idx <= 0) return list;
  const copy = [...list];
  const [moved] = copy.splice(idx, 1);
  if (!moved) return list;
  return [moved, ...copy];
}

export function moveIdToPosition(
  list: string[],
  id: string,
  oneBasedPosition: number
): string[] {
  const fromIdx = list.indexOf(id);
  if (fromIdx === -1 || !Number.isFinite(oneBasedPosition)) return list;
  const clampedTargetIdx = Math.max(
    0,
    Math.min(list.length - 1, Math.round(oneBasedPosition) - 1)
  );
  if (fromIdx === clampedTargetIdx) return list;
  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  if (!moved) return list;
  copy.splice(clampedTargetIdx, 0, moved);
  return copy;
}

export function reorderIdsByDrag(
  list: string[],
  sourceId: string,
  targetId: string
): string[] {
  if (!sourceId || !targetId || sourceId === targetId) return list;
  const fromIdx = list.indexOf(sourceId);
  const toIdx = list.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return list;
  const copy = [...list];
  const [moved] = copy.splice(fromIdx, 1);
  if (!moved) return list;
  copy.splice(toIdx, 0, moved);
  return copy;
}

/**
 * Bật/tắt nhanh 1 mục vào đầu danh sách Nổi bật (1-click Star button):
 * - Nếu đang ghim -> gỡ khỏi Nổi bật và đưa lên đầu Nhóm Thường.
 * - Nếu chưa ghim -> chèn vào #1 Nổi bật; nếu vượt quá `maxSlots` thì mục cuối tự động chuyển xuống đầu Nhóm Thường.
 */
export function toggleQuickPinInLists(params: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  targetId: string;
  maxSlots: number;
}): { pinnedIds: string[]; nonFeaturedIds: string[]; wasPinned: boolean } {
  const { pinnedIds, nonFeaturedIds, targetId, maxSlots } = params;
  const isCurrentlyPinned = pinnedIds.includes(targetId);

  if (isCurrentlyPinned) {
    const next = unpinItemFromUnifiedOrder({
      pinnedIds,
      nonFeaturedIds,
      id: targetId,
    });
    return { ...next, wasPinned: true };
  }

  const withoutPinned = pinnedIds.filter((id) => id !== targetId);
  const withoutNonFeatured = nonFeaturedIds.filter((id) => id !== targetId);
  const combined = [targetId, ...withoutPinned];
  const nextPinned = combined.slice(0, maxSlots);
  const evicted = combined.slice(maxSlots);
  const nextNonFeatured = [
    ...evicted,
    ...withoutNonFeatured.filter((id) => !evicted.includes(id)),
  ];
  return {
    pinnedIds: nextPinned,
    nonFeaturedIds: nextNonFeatured,
    wasPinned: false,
  };
}
