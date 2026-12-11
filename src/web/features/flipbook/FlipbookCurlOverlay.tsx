'use client';

import React, { useEffect, useRef } from 'react';
import type { FlipAnimationState, FlipbookDisplayMode } from './FlipbookBookStage';
import { renderDoubleSpreadCurlFrame, renderSinglePageCurlFrame } from './flipbookCurlRenderer';
import type { RenderPriority } from './usePdfFlipbookDocument';

interface FlipbookCurlOverlayProps {
  displayMode: FlipbookDisplayMode;
  flipAnim: FlipAnimationState;
  pageWidth: number;
  pageHeight: number;
  renderWidth: number;
  getCachedCanvas: (pageNumber: number, targetWidth: number) => HTMLCanvasElement | null;
  requestPageCanvas: (
    pageNumber: number,
    targetWidth: number,
    priority?: RenderPriority
  ) => Promise<HTMLCanvasElement>;
  onComplete: (animKey: number) => void;
}

const CURL_DURATION_MS = 620;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const FlipbookCurlOverlay: React.FC<FlipbookCurlOverlayProps> = ({
  displayMode,
  flipAnim,
  pageWidth,
  pageHeight,
  renderWidth,
  getCachedCanvas,
  requestPageCanvas,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const bookWidth = displayMode === 'double' ? pageWidth * 2 : pageWidth;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onComplete(flipAnim.key);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onComplete(flipAnim.key);
      return;
    }

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.max(1, Math.round(bookWidth * dpr));
    canvas.height = Math.max(1, Math.round(pageHeight * dpr));

    // Warm any needed transition pages asynchronously without blocking frame pacing.
    const candidates = [
      flipAnim.fromSpread[0],
      flipAnim.fromSpread[1],
      flipAnim.toSpread[0],
      flipAnim.toSpread[1],
    ];
    for (const pageNum of candidates) {
      if (pageNum !== null && !getCachedCanvas(pageNum, renderWidth)) {
        void requestPageCanvas(pageNum, renderWidth, 'high').catch(() => {});
      }
    }

    const resolveCanvas = (pageNum: number | null): HTMLCanvasElement | null =>
      pageNum !== null ? getCachedCanvas(pageNum, renderWidth) : null;

    let rafId = 0;
    let startTime: number | null = null;
    let cancelled = false;

    const drawForElapsed = (linearT: number) => {
      const eased = easeInOutCubic(Math.max(0, Math.min(1, linearT)));
      const isNext = flipAnim.direction === 'next';
      const progress = isNext ? eased : 1 - eased;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (displayMode === 'single') {
        const frontPage = isNext ? flipAnim.fromSpread[0] : flipAnim.toSpread[0];
        const underPage = isNext ? flipAnim.toSpread[0] : flipAnim.fromSpread[0];
        renderSinglePageCurlFrame(ctx, {
          width: pageWidth,
          height: pageHeight,
          progress,
          frontCanvas: resolveCanvas(frontPage),
          underCanvas: resolveCanvas(underPage),
        });
      } else {
        const leftSpread = isNext ? flipAnim.fromSpread : flipAnim.toSpread;
        const rightSpread = isNext ? flipAnim.toSpread : flipAnim.fromSpread;
        renderDoubleSpreadCurlFrame(ctx, {
          pageWidth,
          pageHeight,
          progress,
          leftBase: resolveCanvas(leftSpread[0]),
          rightFront: resolveCanvas(leftSpread[1]),
          leftBack: resolveCanvas(rightSpread[0]),
          rightUnder: resolveCanvas(rightSpread[1]),
          hasLeftBasePage: leftSpread[0] !== null,
          hasRightFrontPage: leftSpread[1] !== null,
          hasLeftBackPage: rightSpread[0] !== null,
          hasRightUnderPage: rightSpread[1] !== null,
        });
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (cancelled) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const linearT = Math.min(1, elapsed / CURL_DURATION_MS);

      drawForElapsed(linearT);

      if (linearT < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onComplete(flipAnim.key);
      }
    };

    drawForElapsed(0);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [
    bookWidth,
    displayMode,
    flipAnim,
    getCachedCanvas,
    onComplete,
    pageHeight,
    pageWidth,
    renderWidth,
    requestPageCanvas,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-flipbook-curl-canvas="true"
      style={{ width: bookWidth, height: pageHeight }}
      className="pointer-events-none absolute inset-0 z-30 block"
      aria-hidden="true"
    />
  );
};
