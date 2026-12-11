'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FlipbookPageSurface } from './FlipbookPageSurface';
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

  // Determine visible static leaves beneath any active 3D turning leaf.
  const baseSpread: FlipbookSpread = flipAnim
    ? displayMode === 'single'
      ? flipAnim.direction === 'next'
        ? flipAnim.toSpread
        : flipAnim.fromSpread
      : flipAnim.direction === 'next'
        ? [flipAnim.fromSpread[0], flipAnim.toSpread[1]]
        : [flipAnim.toSpread[0], flipAnim.fromSpread[1]]
    : currentSpread;

  return (
    <div
      className="relative flex-1 w-full h-full flex items-center justify-center overflow-auto px-3 sm:px-14 pt-3 pb-20"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Side floating Previous Arrow */}
      <button
        type="button"
        disabled={!canPrev}
        onClick={() => onStep(-1)}
        aria-label={isEn ? 'Previous page' : 'Trang trước'}
        className="hidden sm:flex fixed left-3 md:left-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-slate-950/75 hover:bg-orange-600 text-white border border-white/15 shadow-xl items-center justify-center backdrop-blur-md transition-colors disabled:opacity-25 disabled:hover:bg-slate-950/75 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Side floating Next Arrow */}
      <button
        type="button"
        disabled={!canNext}
        onClick={() => onStep(1)}
        aria-label={isEn ? 'Next page' : 'Trang tiếp'}
        className="hidden sm:flex fixed right-3 md:right-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-slate-950/75 hover:bg-orange-600 text-white border border-white/15 shadow-xl items-center justify-center backdrop-blur-md transition-colors disabled:opacity-25 disabled:hover:bg-slate-950/75 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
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
          className="flipbook-perspective relative origin-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] rounded-sm"
          style={{
            width: bookWidth,
            height: pageHeight,
            transform: `scale(${zoom})`,
          }}
        >
          {displayMode === 'single' ? (
            <div className="relative w-full h-full">
              <div className="relative w-full h-full overflow-hidden rounded-[2px] bg-white">
                <FlipbookPageSurface
                  pageNumber={baseSpread[0]}
                  width={pageWidth}
                  height={pageHeight}
                  renderWidth={renderWidth}
                  isEn={isEn}
                  side="single"
                  getCachedCanvas={getCachedCanvas}
                  requestPageCanvas={requestPageCanvas}
                />
                {flipAnim && (
                  <div
                    className={`pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-slate-950/35 via-slate-950/15 to-transparent ${
                      flipAnim.direction === 'next' ? 'fb-single-cast-next' : 'fb-single-cast-prev'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>

              {flipAnim && (
                <div
                  key={flipAnim.key}
                  data-flipbook-turning-leaf="single"
                  onAnimationEnd={(e) => {
                    if (e.currentTarget === e.target) {
                      onFlipAnimationEnd(flipAnim.key);
                    }
                  }}
                  style={{
                    width: pageWidth,
                    height: pageHeight,
                    transformOrigin: 'left center',
                  }}
                  className={`flipbook-face pointer-events-none absolute inset-0 z-30 rounded-[2px] border-r border-slate-300/80 shadow-[14px_0_32px_rgba(15,23,42,0.34)] ${
                    flipAnim.direction === 'next' ? 'fb-single-flip-next' : 'fb-single-flip-prev'
                  }`}
                >
                  <FlipbookPageSurface
                    pageNumber={
                      flipAnim.direction === 'next'
                        ? flipAnim.fromSpread[0]
                        : flipAnim.toSpread[0]
                    }
                    width={pageWidth}
                    height={pageHeight}
                    renderWidth={renderWidth}
                    isEn={isEn}
                    side="single"
                    getCachedCanvas={getCachedCanvas}
                    requestPageCanvas={requestPageCanvas}
                  />
                  <div
                    className={`pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-slate-950/30 via-transparent to-white/15 ${
                      flipAnim.direction === 'next'
                        ? 'fb-single-leaf-shade-next'
                        : 'fb-single-leaf-shade-prev'
                    }`}
                    aria-hidden="true"
                  />
                </div>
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
            <div className="relative flex w-full h-full">
              <FlipbookPageSurface
                pageNumber={baseSpread[0]}
                width={pageWidth}
                height={pageHeight}
                renderWidth={renderWidth}
                isEn={isEn}
                side="left"
                getCachedCanvas={getCachedCanvas}
                requestPageCanvas={requestPageCanvas}
              />
              <FlipbookPageSurface
                pageNumber={baseSpread[1]}
                width={pageWidth}
                height={pageHeight}
                renderWidth={renderWidth}
                isEn={isEn}
                side="right"
                getCachedCanvas={getCachedCanvas}
                requestPageCanvas={requestPageCanvas}
              />

              {/* Subtle center binding divider */}
              <div
                className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-px w-[2px] bg-slate-950/20 z-20"
                aria-hidden="true"
              />

              {flipAnim && (
                <div
                  key={flipAnim.key}
                  onAnimationEnd={(e) => {
                    if (e.currentTarget === e.target) {
                      onFlipAnimationEnd(flipAnim.key);
                    }
                  }}
                  style={{
                    left: flipAnim.direction === 'next' ? pageWidth : 0,
                    width: pageWidth,
                    height: pageHeight,
                    transformOrigin:
                      flipAnim.direction === 'next' ? 'left center' : 'right center',
                  }}
                  className={`flipbook-leaf-3d pointer-events-none absolute top-0 z-30 ${
                    flipAnim.direction === 'next' ? 'fb-anim-next' : 'fb-anim-prev-double'
                  }`}
                >
                  <div className="flipbook-face absolute inset-0">
                    <FlipbookPageSurface
                      pageNumber={
                        flipAnim.direction === 'next'
                          ? flipAnim.fromSpread[1]
                          : flipAnim.fromSpread[0]
                      }
                      width={pageWidth}
                      height={pageHeight}
                      renderWidth={renderWidth}
                      isEn={isEn}
                      side={flipAnim.direction === 'next' ? 'right' : 'left'}
                      getCachedCanvas={getCachedCanvas}
                      requestPageCanvas={requestPageCanvas}
                    />
                  </div>
                  <div className="flipbook-face flipbook-face-back absolute inset-0">
                    <FlipbookPageSurface
                      pageNumber={
                        flipAnim.direction === 'next'
                          ? flipAnim.toSpread[0]
                          : flipAnim.toSpread[1]
                      }
                      width={pageWidth}
                      height={pageHeight}
                      renderWidth={renderWidth}
                      isEn={isEn}
                      side={flipAnim.direction === 'next' ? 'left' : 'right'}
                      getCachedCanvas={getCachedCanvas}
                      requestPageCanvas={requestPageCanvas}
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-slate-950/12 via-white/10 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="fb-shadow-pulse pointer-events-none absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/15" />
                </div>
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
