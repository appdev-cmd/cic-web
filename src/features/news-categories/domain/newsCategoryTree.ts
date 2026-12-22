export interface NewsCategoryTreeNodeInput {
  id: string;
  name: string;
  ordering?: number | null;
  parentId?: string | null;
  parent_id?: string | null;
}

export type NewsCategoryTreeNode<T extends NewsCategoryTreeNodeInput> = T & {
  depth: number;
  parentName: string | null;
  pathLabel: string;
};

const getParentId = (item: NewsCategoryTreeNodeInput): string | null => {
  const raw = item.parentId ?? item.parent_id ?? null;
  if (raw == null || raw === '') return null;
  return String(raw);
};

const compareCategoryOrder = (
  a: NewsCategoryTreeNodeInput,
  b: NewsCategoryTreeNodeInput,
): number => {
  const orderDiff = (a.ordering ?? 0) - (b.ordering ?? 0);
  if (orderDiff !== 0) return orderDiff;
  const idDiff = Number(a.id) - Number(b.id);
  if (Number.isFinite(idDiff) && idDiff !== 0) return idDiff;
  return a.name.localeCompare(b.name, 'vi');
};

/**
 * Builds a flat depth-first ordered tree list from news categories, keeping
 * children grouped under their parent and preserving orphan rows at depth 0.
 */
export function buildNewsCategoryTree<T extends NewsCategoryTreeNodeInput>(
  items: readonly T[],
): Array<NewsCategoryTreeNode<T>> {
  const byId = new Map<string, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const childrenByParent = new Map<string | null, T[]>();
  for (const item of items) {
    const parentId = getParentId(item);
    const key = parentId && byId.has(parentId) && parentId !== item.id ? parentId : null;
    const list = childrenByParent.get(key) ?? [];
    list.push(item);
    childrenByParent.set(key, list);
  }

  for (const list of childrenByParent.values()) {
    list.sort(compareCategoryOrder);
  }

  const result: Array<NewsCategoryTreeNode<T>> = [];
  const visited = new Set<string>();

  const visit = (parentKey: string | null, depth: number, ancestorNames: string[]) => {
    const siblings = childrenByParent.get(parentKey);
    if (!siblings) return;
    for (const item of siblings) {
      if (visited.has(item.id)) continue;
      visited.add(item.id);
      const nextAncestors = [...ancestorNames, item.name];
      const parentName = ancestorNames.length > 0 ? ancestorNames[ancestorNames.length - 1] ?? null : null;
      result.push({
        ...item,
        depth,
        parentName,
        pathLabel: nextAncestors.join(' › '),
      });
      visit(item.id, depth + 1, nextAncestors);
    }
  };

  visit(null, 0, []);

  // Defensive fallback for cyclic graphs where a node was never reached from root
  for (const item of items) {
    if (!visited.has(item.id)) {
      visited.add(item.id);
      result.push({
        ...item,
        depth: 0,
        parentName: null,
        pathLabel: item.name,
      });
    }
  }

  return result;
}

/**
 * Returns a Set containing `rootId` and all of its descendant category IDs.
 */
export function collectNewsCategoryDescendantIds<T extends NewsCategoryTreeNodeInput>(
  rootId: string,
  items: readonly T[],
): Set<string> {
  const result = new Set<string>([rootId]);
  const childrenByParent = new Map<string, string[]>();

  for (const item of items) {
    const parentId = getParentId(item);
    if (!parentId || parentId === item.id) continue;
    const list = childrenByParent.get(parentId) ?? [];
    list.push(item.id);
    childrenByParent.set(parentId, list);
  }

  const queue: string[] = [rootId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const children = childrenByParent.get(current);
    if (!children) continue;
    for (const childId of children) {
      if (!result.has(childId)) {
        result.add(childId);
        queue.push(childId);
      }
    }
  }

  return result;
}
