/* eslint-disable @next/next/no-img-element */
import React, { useRef } from 'react';
import { Crop } from 'lucide-react';
import {
  applyCropInteraction,
  normalizeRotation,
  type AspectRatioPreset,
  type CropHandle,
  type CropRect,
  type PixelCropRect,
} from './cropMath';

interface CropInteractiveCanvasProps {
  imageUrl: string;
  imageAlt: string;
  rotation: number;
  rotatedWidth: number;
  rotatedHeight: number;
  cropBox: CropRect;
  pixelCrop: PixelCropRect;
  selectedPreset: AspectRatioPreset;
  lockedRatio: number | null;
  onImageLoad: (naturalWidth: number, naturalHeight: number) => void;
  onChangeCrop: (next: CropRect) => void;
}

interface HandleDef {
  id: Exclude<CropHandle, 'move'>;
  className: string;
  label: string;
}

const RESIZE_HANDLES: readonly HandleDef[] = [
  { id: 'nw', label: 'Kéo góc trên trái', className: '-top-2 -left-2 h-4 w-4 cursor-nwse-resize rounded-sm' },
  { id: 'ne', label: 'Kéo góc trên phải', className: '-top-2 -right-2 h-4 w-4 cursor-nesw-resize rounded-sm' },
  { id: 'sw', label: 'Kéo góc dưới trái', className: '-bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-sm' },
  { id: 'se', label: 'Kéo góc dưới phải', className: '-bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm' },
  { id: 'n', label: 'Kéo cạnh trên', className: '-top-1.5 left-1/2 h-3 w-8 -translate-x-1/2 cursor-ns-resize rounded-full' },
  { id: 's', label: 'Kéo cạnh dưới', className: '-bottom-1.5 left-1/2 h-3 w-8 -translate-x-1/2 cursor-ns-resize rounded-full' },
  { id: 'w', label: 'Kéo cạnh trái', className: 'top-1/2 -left-1.5 h-8 w-3 -translate-y-1/2 cursor-ew-resize rounded-full' },
  { id: 'e', label: 'Kéo cạnh phải', className: 'top-1/2 -right-1.5 h-8 w-3 -translate-y-1/2 cursor-ew-resize rounded-full' },
];

export const CropInteractiveCanvas: React.FC<CropInteractiveCanvasProps> = ({
  imageUrl,
  imageAlt,
  rotation,
  rotatedWidth,
  rotatedHeight,
  cropBox,
  pixelCrop,
  selectedPreset,
  lockedRatio,
  onImageLoad,
  onChangeCrop,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    handle: CropHandle;
    startClientX: number;
    startClientY: number;
    startCrop: CropRect;
    stageWidth: number;
    stageHeight: number;
  } | null>(null);

  const deg = normalizeRotation(rotation);
  const isSwapped = deg === 90 || deg === 270;
  const imgAspect = rotatedWidth / Math.max(1, rotatedHeight);

  const startInteraction = (handle: CropHandle, event: React.PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCrop: cropBox,
      stageWidth: rect.width,
      stageHeight: rect.height,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    event.preventDefault();

    const deltaXPercent = ((event.clientX - drag.startClientX) / drag.stageWidth) * 100;
    const deltaYPercent = ((event.clientY - drag.startClientY) / drag.stageHeight) * 100;

    const next = applyCropInteraction(
      drag.startCrop,
      drag.handle,
      deltaXPercent,
      deltaYPercent,
      lockedRatio,
      imgAspect
    );
    onChangeCrop(next);
  };

  const endInteraction = (event: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  // Fit exact image aspect box inside max viewport bounds (no black bars!)
  const maxStageHeight = 380;
  const stageMaxWidth = Math.round(maxStageHeight * imgAspect);

  const imgStyle: React.CSSProperties = isSwapped
    ? {
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${(rotatedHeight / rotatedWidth) * 100}%`,
        height: `${(rotatedWidth / rotatedHeight) * 100}%`,
        maxWidth: 'none',
        maxHeight: 'none',
        transform: `translate(-50%, -50%) rotate(${deg}deg)`,
      }
    : {
        width: '100%',
        height: '100%',
        transform: deg !== 0 ? `rotate(${deg}deg)` : undefined,
      };

  const rightMask = Math.max(0, 100 - (cropBox.x + cropBox.width));
  const bottomMask = Math.max(0, 100 - (cropBox.y + cropBox.height));

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <Crop className="h-4 w-4 text-orange-500" /> Vùng cắt ảnh
        </span>
        <span className="text-[11px]">
          {lockedRatio === null
            ? 'Kéo 4 góc hoặc 4 cạnh để tùy chỉnh kích thước tự do'
            : 'Kéo giữa để di chuyển · Kéo góc/cạnh để phóng to/thu nhỏ theo đúng tỉ lệ'}
        </span>
      </div>

      {/* Outer centering frame */}
      <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-700 bg-slate-950 p-4 shadow-inner select-none">
        {/* Exact Image Stage: 100% flush with visible image pixels */}
        <div
          ref={stageRef}
          style={{
            aspectRatio: `${rotatedWidth} / ${rotatedHeight}`,
            width: '100%',
            maxWidth: `${stageMaxWidth}px`,
          }}
          className="relative overflow-visible"
        >
          {/* Clipped image layer */}
          <div className="absolute inset-0 overflow-hidden rounded-sm bg-slate-900">
            <img
              src={imageUrl}
              alt={imageAlt}
              draggable={false}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth > 0 && naturalHeight > 0) {
                  onImageLoad(naturalWidth, naturalHeight);
                }
              }}
              style={imgStyle}
              className="pointer-events-none select-none object-fill"
            />

            {/* 4-sided dark mask leaving the cropped region 100% clear */}
            <div
              style={{ top: 0, left: 0, right: 0, height: `${cropBox.y}%` }}
              className="pointer-events-none absolute bg-slate-950/60"
            />
            <div
              style={{ bottom: 0, left: 0, right: 0, height: `${bottomMask}%` }}
              className="pointer-events-none absolute bg-slate-950/60"
            />
            <div
              style={{ top: `${cropBox.y}%`, height: `${cropBox.height}%`, left: 0, width: `${cropBox.x}%` }}
              className="pointer-events-none absolute bg-slate-950/60"
            />
            <div
              style={{ top: `${cropBox.y}%`, height: `${cropBox.height}%`, right: 0, width: `${rightMask}%` }}
              className="pointer-events-none absolute bg-slate-950/60"
            />
          </div>

          {/* Interactive Draggable & Resizable Crop Box */}
          <div
            onPointerDown={(e) => startInteraction('move', e)}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            onPointerCancel={endInteraction}
            style={{
              left: `${cropBox.x}%`,
              top: `${cropBox.y}%`,
              width: `${cropBox.width}%`,
              height: `${cropBox.height}%`,
              touchAction: 'none',
            }}
            className="absolute cursor-move border-2 border-orange-500 shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
          >
            {/* Rule of Thirds grid */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-r border-white/30" />
              <div className="border-r border-white/30" />
              <div />
            </div>

            {/* Live dimension badge */}
            <div className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-orange-600/95 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
              {selectedPreset === 'custom' ? 'Tự do' : selectedPreset} · {pixelCrop.width}×{pixelCrop.height}
            </div>

            {/* 8 Real Interactive Resize Handles (4 corners + 4 edges) */}
            {RESIZE_HANDLES.map((handle) => (
              <div
                key={handle.id}
                role="slider"
                aria-label={handle.label}
                aria-valuenow={pixelCrop.width}
                onPointerDown={(e) => startInteraction(handle.id, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={endInteraction}
                onPointerCancel={endInteraction}
                style={{ touchAction: 'none' }}
                className={`absolute z-10 border-2 border-orange-600 bg-white shadow-md transition-transform hover:scale-110 ${handle.className}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
