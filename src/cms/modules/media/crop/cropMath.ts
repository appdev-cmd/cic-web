export type AspectRatioPreset = '16:9' | '4:3' | '1:1' | '3:2' | 'custom';

export type CropHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

/** Crop rectangle expressed in percentages (0..100) of the rotated image bounds. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PixelCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AspectRatioOption {
  id: AspectRatioPreset;
  label: string;
  ratio: number | null;
  desc: string;
}

export const ASPECT_RATIOS: readonly AspectRatioOption[] = [
  { id: '16:9', label: '16:9', ratio: 16 / 9, desc: 'Banner / Header' },
  { id: '4:3', label: '4:3', ratio: 4 / 3, desc: 'Bài viết / Card' },
  { id: '1:1', label: '1:1', ratio: 1, desc: 'Vuông / Thumbnail' },
  { id: '3:2', label: '3:2', ratio: 3 / 2, desc: 'Nhiếp ảnh' },
  { id: 'custom', label: 'Tự do', ratio: null, desc: 'Kéo góc & cạnh' },
];

export const MIN_CROP_PERCENT = 5;

export function normalizeRotation(deg: number): 0 | 90 | 180 | 270 {
  const normalized = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  if (normalized === 90 || normalized === 180 || normalized === 270) return normalized;
  return 0;
}

export function getRotatedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotation: number
): { width: number; height: number } {
  const safeW = Math.max(1, naturalWidth || 1200);
  const safeH = Math.max(1, naturalHeight || 800);
  const deg = normalizeRotation(rotation);
  return deg === 90 || deg === 270 ? { width: safeH, height: safeW } : { width: safeW, height: safeH };
}

export function computePresetCropRect(
  imgWidth: number,
  imgHeight: number,
  targetRatio: number | null
): CropRect {
  if (targetRatio === null) {
    return { x: 10, y: 10, width: 80, height: 80 };
  }

  const imgRatio = Math.max(0.01, imgWidth / Math.max(1, imgHeight));
  let width = 90;
  let height = 90;

  if (imgRatio >= targetRatio) {
    height = 90;
    width = Math.min(100, height * (targetRatio / imgRatio));
  } else {
    width = 90;
    height = Math.min(100, width * (imgRatio / targetRatio));
  }

  return {
    x: (100 - width) / 2,
    y: (100 - height) / 2,
    width,
    height,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes the next crop rectangle for moving or resizing via any of the 8 handles.
 * Supports both free-form (`lockedRatio === null`) and aspect-locked resizing.
 */
export function applyCropInteraction(
  start: CropRect,
  handle: CropHandle,
  deltaXPercent: number,
  deltaYPercent: number,
  lockedRatio: number | null,
  imgAspect: number
): CropRect {
  if (handle === 'move') {
    return {
      x: clamp(start.x + deltaXPercent, 0, 100 - start.width),
      y: clamp(start.y + deltaYPercent, 0, 100 - start.height),
      width: start.width,
      height: start.height,
    };
  }

  const startRight = start.x + start.width;
  const startBottom = start.y + start.height;

  // Free-form resizing (each edge moves independently, clamped cleanly within [0, 100])
  if (lockedRatio === null) {
    let left = start.x;
    let right = startRight;
    let top = start.y;
    let bottom = startBottom;

    if (handle.includes('w')) {
      left = clamp(start.x + deltaXPercent, 0, startRight - MIN_CROP_PERCENT);
    }
    if (handle.includes('e')) {
      right = clamp(startRight + deltaXPercent, start.x + MIN_CROP_PERCENT, 100);
    }
    if (handle.includes('n')) {
      top = clamp(start.y + deltaYPercent, 0, startBottom - MIN_CROP_PERCENT);
    }
    if (handle.includes('s')) {
      bottom = clamp(startBottom + deltaYPercent, start.y + MIN_CROP_PERCENT, 100);
    }

    return {
      x: left,
      y: top,
      width: Math.max(MIN_CROP_PERCENT, right - left),
      height: Math.max(MIN_CROP_PERCENT, bottom - top),
    };
  }

  // Aspect-ratio locked resizing: widthPercent / heightPercent = lockedRatio / imgAspect
  const pctRatio = lockedRatio / Math.max(0.01, imgAspect);

  const movesW = handle.includes('w');
  const movesE = handle.includes('e');
  const movesN = handle.includes('n');
  const movesS = handle.includes('s');

  // Anchor opposite corner/edge
  const anchorX = movesW ? startRight : movesE ? start.x : start.x + start.width / 2;
  const anchorY = movesN ? startBottom : movesS ? start.y : start.y + start.height / 2;

  // Compute maximum allowed width/height given the anchor
  const maxWidthFromX = movesW
    ? anchorX
    : movesE
    ? 100 - anchorX
    : Math.min(anchorX, 100 - anchorX) * 2;
  const maxHeightFromY = movesN
    ? anchorY
    : movesS
    ? 100 - anchorY
    : Math.min(anchorY, 100 - anchorY) * 2;

  const maxWidth = Math.min(maxWidthFromX, maxHeightFromY * pctRatio);
  const minWidth = Math.max(MIN_CROP_PERCENT, MIN_CROP_PERCENT * pctRatio);

  let desiredWidth: number;
  if (handle === 'n' || handle === 's') {
    const rawHeight = movesN ? startBottom - (start.y + deltaYPercent) : startBottom + deltaYPercent - start.y;
    desiredWidth = rawHeight * pctRatio;
  } else if (handle === 'w' || handle === 'e') {
    desiredWidth = movesW ? startRight - (start.x + deltaXPercent) : startRight + deltaXPercent - start.x;
  } else {
    const byX = movesW ? startRight - (start.x + deltaXPercent) : startRight + deltaXPercent - start.x;
    const byY = (movesN ? startBottom - (start.y + deltaYPercent) : startBottom + deltaYPercent - start.y) * pctRatio;
    desiredWidth = Math.abs(deltaXPercent) >= Math.abs(deltaYPercent) ? byX : byY;
  }

  const nextWidth = clamp(desiredWidth, Math.min(minWidth, maxWidth), maxWidth);
  const nextHeight = nextWidth / pctRatio;

  const nextX = movesW ? anchorX - nextWidth : movesE ? anchorX : anchorX - nextWidth / 2;
  const nextY = movesN ? anchorY - nextHeight : movesS ? anchorY : anchorY - nextHeight / 2;

  return {
    x: clamp(nextX, 0, 100 - nextWidth),
    y: clamp(nextY, 0, 100 - nextHeight),
    width: nextWidth,
    height: nextHeight,
  };
}

export function cropRectToPixels(rect: CropRect, imgWidth: number, imgHeight: number): PixelCropRect {
  const x = clamp(Math.round((rect.x / 100) * imgWidth), 0, Math.max(0, imgWidth - 1));
  const y = clamp(Math.round((rect.y / 100) * imgHeight), 0, Math.max(0, imgHeight - 1));
  const width = clamp(Math.round((rect.width / 100) * imgWidth), 1, imgWidth - x);
  const height = clamp(Math.round((rect.height / 100) * imgHeight), 1, imgHeight - y);
  return { x, y, width, height };
}

export function updateCropByPixelSize(
  current: CropRect,
  nextPixelWidth: number,
  nextPixelHeight: number,
  imgWidth: number,
  imgHeight: number
): CropRect {
  const safeW = clamp(Math.round(nextPixelWidth), 16, imgWidth);
  const safeH = clamp(Math.round(nextPixelHeight), 16, imgHeight);
  const widthPct = (safeW / imgWidth) * 100;
  const heightPct = (safeH / imgHeight) * 100;

  return {
    x: clamp(current.x, 0, 100 - widthPct),
    y: clamp(current.y, 0, 100 - heightPct),
    width: widthPct,
    height: heightPct,
  };
}

export function formatMediaSizeKb(kb: number): string {
  if (!Number.isFinite(kb) || kb <= 0) return '0 KB';
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}
