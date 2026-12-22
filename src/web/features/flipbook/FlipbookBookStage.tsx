'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FlipbookPageSurface } from './FlipbookPageSurface';
import { FlipbookCurlOverlay } from './FlipbookCurlOverlay';
import type { RenderPriority } from './usePdfFlipbookDocument';

export type FlipbookSpread = [number | null, number | null];
export type FlipbookDisplayMode = 'single' | 'double';

export interface FlipAnimationState {
  key: number;
  direction: 'next' | 'prev';
  fromSpread: FlipbookSpread;
  toSpread: FlipbookSpread;
}

export function buildSpreads(numPages: number, mode: FlipbookDisplayMode): FlipbookSpread[] {
  if (numPages <= 0) return [];
  if (mode === 'single') {
    const list: FlipbookSpread[] = [];
    for (let p = 1; p <= numPages; p += 1) {
      list.push([p, null]);
    }
    return list;
  }

  const list: FlipbookSpread[] = [[null, 1]];
  for (let p = 2; p <= numPages; p += 2) {
    const right = p + 1 <= numPages ? p + 1 : null;
    list.push([p, right]);
  }
  return list;
}

export function findSpreadIndexForPage(
  spreads: FlipbookSpread[],
  pageOneBased: number
): number {
  const idx = spreads.findIndex(([l, r]) => l === pageOneBased || r === pageOneBased);
  return idx >= 0 ? idx : 0;
}

interface FlipbookBookStageProps {
  displayMode: FlipbookDisplayMode;
  currentSpread: FlipbookSpread;
  pageWidth: number;
  pageHeight: number;
  renderWidth: number;
  zoom: number;
  isEn: boolean;
  canPrev: boolean;
  canNext: boolean;
  theme?: 'dark' | 'light';
  embedded?: boolean;
  flipAnim: FlipAnimationState | null;
  getCachedCanvas: (pageNumber: number, targetWidth: number) => HTMLCanvasElement | null;
  requestPageCanvas: (
    pageNumber: number,
    targetWidth: number,
    priority?: RenderPriority
  ) => Promise<HTMLCanvasElement>;
  onStep: (delta: -1 | 1) => void;
  onFlipAnimationEnd: (animKey: number) => void;
}

export const FlipbookBookStage: React.FC<FlipbookBookStageProps> = ({
  displayMode,
  currentSpread,
  pageWidth,
  pageHeight,
  renderWidth,
  zoom,
  isEn,
  canPrev,
  canNext,
  theme = 'dark',
  embedded = false,
  flipAnim,
  getCachedCanvas,
  requestPageCanvas,
  onStep,
  onFlipAnimationEnd,
}) => {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      onStep(dx < 0 ? 1 : -1);
    }
  };

  const bookWidth = displayMode === 'double' ? pageWidth * 2 : pageWidth;
  const isLight = theme === 'light';
  const arrowBaseClass = isLight
    ? 'w-9 h-9 rounded-full bg-white/95 hover:bg-orange-600 text-slate-700 hover:text-white border border-slate-200 shadow-sm items-center justify-center transition-colors disabled:opacity-30 disabled:hover:bg-white/95 disabled:hover:text-slate-700 disabled:cursor-not-allowed cursor-pointer'
    : 'w-11 h-11 rounded-full bg-slate-950/75 hover:bg-orange-600 text-white border border-white/15 shadow-xl items-center justify-center backdrop-blur-md transition-colors disabled:opacity-25 disabled:hover:bg-slate-950/75 disabled:cursor-not-allowed cursor-pointer';

  return (
    <div
      className={`relative flex-1 w-full h-full flex items-center justify-center overflow-auto ${
        embedded ? 'px-2 sm:px-12 py-4' : 'px-3 sm:px-14 pt-3 pb-20'
      }`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Side floating Previous Arrow */}
      <button
        type="button"
        disabled={!canPrev}
        onClick={() => onStep(-1)}
        aria-label={isEn ? 'Previous page' : 'Trang trước'}
        className={`hidden sm:flex ${
          embedded ? 'absolute left-2.5 sm:left-3.5' : 'fixed left-3 md:left-5'
        } top-1/2 -translate-y-1/2 z-30 ${arrowBaseClass}`}
      >
        <ChevronLeft className={isLight ? 'w-4 h-4' : 'w-5 h-5'} />
      </button>

      {/* Side floating Next Arrow */}
      <button
        type="button"
        disabled={!canNext}
        onClick={() => onStep(1)}
        aria-label={isEn ? 'Next page' : 'Trang tiếp'}
        className={`hidden sm:flex ${
          embedded ? 'absolute right-2.5 sm:right-3.5' : 'fixed right-3 md:right-5'
        } top-1/2 -translate-y-1/2 z-30 ${arrowBaseClass}`}
      >
        <ChevronRight className={isLight ? 'w-4 h-4' : 'w-5 h-5'} />
      </button>

      {/* Scaled Book Container */}
      <div
        className="relative flex items-center justify-center shrink-0 transition-transform duration-200 ease-out"
        style={{
          width: bookWidth * zoom,
          height: pageHeight * zoom,
        }}
      >
        <div
          className={`relative origin-center rounded-sm overflow-hidden ${
            isLight
              ? 'shadow-[0_10px_28px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/10'
              : 'shadow-[0_24px_60px_rgba(0,0,0,0.55)]'
          }`}
          style={{
            width: bookWidth,
            height: pageHeight,
            transform: `scale(${zoom})`,
          }}
        >
          {displayMode === 'single' ? (
            <div className="relative w-full h-full bg-white">
              <FlipbookPageSurface
                pageNumber={currentSpread[0]}
                width={pageWidth}
                height={pageHeight}
                renderWidth={renderWidth}
                isEn={isEn}
                side="single"
                theme={theme}
                getCachedCanvas={getCachedCanvas}
                requestPageCanvas={requestPageCanvas}
              />

              {flipAnim && (
                <FlipbookCurlOverlay
                  key={flipAnim.key}
                  displayMode={displayMode}
                  flipAnim={flipAnim}
                  pageWidth={pageWidth}
                  pageHeight={pageHeight}
                  renderWidth={renderWidth}
                  getCachedCanvas={getCachedCanvas}
                  requestPageCanvas={requestPageCanvas}
                  onComplete={onFlipAnimationEnd}
                />
              )}

              {/* Direct left/right edge click zones for single-click turning */}
              {canPrev && (
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  aria-label={isEn ? 'Previous page area' : 'Nhấn để lật trang trước'}
                  className="absolute inset-y-0 left-0 w-[26%] z-40 bg-transparent cursor-pointer focus:outline-none"
                />
              )}
              {canNext && (
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  aria-label={isEn ? 'Next page area' : 'Nhấn để lật trang tiếp'}
                  className="absolute inset-y-0 right-0 w-[26%] z-40 bg-transparent cursor-pointer focus:outline-none"
                />
              )}
            </div>
          ) : (
            <div className="relative w-full h-full">
              <div className={`relative flex w-full h-full ${flipAnim ? 'opacity-0' : ''}`}>
                <FlipbookPageSurface
                  pageNumber={currentSpread[0]}
                  width={pageWidth}
                  height={pageHeight}
                  renderWidth={renderWidth}
                  isEn={isEn}
                  side="left"
                  theme={theme}
                  getCachedCanvas={getCachedCanvas}
                  requestPageCanvas={requestPageCanvas}
                />
                <FlipbookPageSurface
                  pageNumber={currentSpread[1]}
                  width={pageWidth}
                  height={pageHeight}
                  renderWidth={renderWidth}
                  isEn={isEn}
                  side="right"
                  theme={theme}
                  getCachedCanvas={getCachedCanvas}
                  requestPageCanvas={requestPageCanvas}
                />

                {/* Subtle center binding divider */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-px w-[2px] bg-slate-950/20 z-20"
                  aria-hidden="true"
                />
              </div>

              {flipAnim && (
                <FlipbookCurlOverlay
                  key={flipAnim.key}
                  displayMode={displayMode}
                  flipAnim={flipAnim}
                  pageWidth={pageWidth}
                  pageHeight={pageHeight}
                  renderWidth={renderWidth}
                  getCachedCanvas={getCachedCanvas}
                  requestPageCanvas={requestPageCanvas}
                  onComplete={onFlipAnimationEnd}
                />
              )}

              {/* Direct left/right half click zones for single-click turning */}
              {canPrev && (
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  aria-label={isEn ? 'Previous spread area' : 'Nhấn trang trái để lùi'}
                  className="absolute inset-y-0 left-0 w-1/2 z-40 bg-transparent cursor-pointer focus:outline-none"
                />
              )}
              {canNext && (
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  aria-label={isEn ? 'Next spread area' : 'Nhấn trang phải để tiến'}
                  className="absolute inset-y-0 right-0 w-1/2 z-40 bg-transparent cursor-pointer focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
