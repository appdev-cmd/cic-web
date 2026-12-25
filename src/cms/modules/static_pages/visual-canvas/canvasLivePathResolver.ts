/**
 * Resolves live `data-page-builder-*` bindings directly from the DOM node so
 * reused elements inside stateful sections (tabs, carousels, master-detail views)
 * never submit stale closure paths captured during the initial canvas enhancement pass.
 */

export type CanvasPath = Array<string | number>;

function parseCanvasPath(raw: string | undefined): CanvasPath | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((part) => typeof part === 'string' || typeof part === 'number')
    ) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function readLiveConfigPath(node: HTMLElement, fallbackPath: CanvasPath): CanvasPath {
  return parseCanvasPath(node.dataset.pageBuilderConfigPath) ?? fallbackPath;
}

export function readLiveMediaBinding(
  mediaNode: HTMLElement,
  fallbackPath: CanvasPath,
  fallbackMediaId: string,
  lookupValue: (path: CanvasPath) => unknown,
): { path: CanvasPath; mediaId: string } {
  const livePath = parseCanvasPath(mediaNode.dataset.pageBuilderMediaPath) ?? fallbackPath;
  const domMediaId = mediaNode.dataset.pageBuilderMediaId;
  if (typeof domMediaId === 'string' && domMediaId.length > 0) {
    return { path: livePath, mediaId: domMediaId };
  }
  const lookedUp = lookupValue(livePath);
  const resolvedMediaId =
    typeof lookedUp === 'string' || typeof lookedUp === 'number'
      ? String(lookedUp)
      : fallbackMediaId;
  return { path: livePath, mediaId: resolvedMediaId };
}
