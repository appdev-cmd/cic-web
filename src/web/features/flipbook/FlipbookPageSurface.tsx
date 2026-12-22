'use client';

import React, { useLayoutEffect, useRef } from 'react';
import type { RenderPriority } from './usePdfFlipbookDocument';

interface FlipbookPageSurfaceProps {
  pageNumber: number | null;
  width: number;
  height: number;
  renderWidth: number;
  isEn: boolean;
  side?: 'left' | 'right' | 'single';
  theme?: 'dark' | 'light';
  getCachedCanvas: (pageNumber: number, targetWidth: number) => HTMLCanvasElement | null;
  requestPageCanvas: (
    pageNumber: number,
    targetWidth: number,
    priority?: RenderPriority
  ) => Promise<HTMLCanvasElement>;
}

function paintCanvasFromOffscreen(
  displayCanvas: HTMLCanvasElement,
  sourceCanvas: HTMLCanvasElement,
  animateFadeIn: boolean
): void {
  if (displayCanvas.width !== sourceCanvas.width) {
    displayCanvas.width = sourceCanvas.width;
  }
  if (displayCanvas.height !== sourceCanvas.height) {
    displayCanvas.height = sourceCanvas.height;
  }
  const ctx = displayCanvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  ctx.drawImage(sourceCanvas, 0, 0, displayCanvas.width, displayCanvas.height);
  displayCanvas.style.transition = animateFadeIn ? 'opacity 140ms ease-out' : 'none';
  displayCanvas.style.opacity = '1';
}

export const FlipbookPageSurface: React.FC<FlipbookPageSurfaceProps> = ({
  pageNumber,
  width,
  height,
  renderWidth,
  isEn,
  side = 'single',
  theme = 'dark',
  getCachedCanvas,
  requestPageCanvas,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const displayCanvas = canvasRef.current;
    if (!displayCanvas) return;

    if (pageNumber === null) {
      displayCanvas.style.transition = 'none';
      displayCanvas.style.opacity = '0';
      return;
    }

    const cached = getCachedCanvas(pageNumber, renderWidth);
    if (cached) {
      paintCanvasFromOffscreen(displayCanvas, cached, false);
      return;
    }

    // Hide stale pixels immediately while waiting for the serialized render queue.
    displayCanvas.style.transition = 'none';
    displayCanvas.style.opacity = '0';
    let cancelled = false;

    void requestPageCanvas(pageNumber, renderWidth, 'high')
      .then((offscreen) => {
        if (cancelled || !canvasRef.current) return;
        paintCanvasFromOffscreen(canvasRef.current, offscreen, true);
      })
      .catch(() => {
        // Ignore cancellation when user turns pages rapidly.
      });

    return () => {
      cancelled = true;
    };
  }, [getCachedCanvas, pageNumber, renderWidth, requestPageCanvas]);

  if (pageNumber === null) {
    return (
      <div
        style={{ width, height }}
        className={
          theme === 'light'
            ? 'relative bg-slate-200/45 border border-slate-200/80 overflow-hidden select-none'
            : 'relative bg-slate-900/20 border border-white/5 overflow-hidden select-none'
        }
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      style={{ width, height }}
      data-flipbook-page={pageNumber}
      className="relative bg-white overflow-hidden select-none shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)]"
    >
      {/* Crisp subtle paper placeholder shown behind unrendered pages */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center bg-[#f8f7f4] text-slate-400 pointer-events-none"
        aria-hidden="true"
      >
        <span className="text-[11px] font-sans tabular-nums tracking-wider uppercase opacity-70">
          {isEn ? `Page ${pageNumber}` : `Trang ${pageNumber}`}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="relative z-10 w-full h-full block"
      />

      {/* Subtle inner book-spine crease shadow for double-page spread depth */}
      {side === 'left' && (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-slate-950/15 via-slate-950/5 to-transparent"
          aria-hidden="true"
        />
      )}
      {side === 'right' && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r from-slate-950/15 via-slate-950/5 to-transparent"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
