'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, RefreshCw } from 'lucide-react';
import type { FlipbookDocumentModel } from '@/features/flipbook/domain/flipbookContract';
import { FlipbookToolbar } from './FlipbookToolbar';
import { FlipbookThumbnailsDrawer } from './FlipbookThumbnailsDrawer';
import {
  buildSpreads,
  findSpreadIndexForPage,
  FlipbookBookStage,
  type FlipAnimationState,
  type FlipbookDisplayMode,
} from './FlipbookBookStage';
import { getRenderBucketWidth, usePdfFlipbookDocument } from './usePdfFlipbookDocument';
import './flipbook.css';

interface FlipbookViewerProps {
  doc: FlipbookDocumentModel;
}

export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({ doc }) => {
  const isEn = doc.locale === 'en';
  const rootRef = useRef<HTMLDivElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const flipKeyRef = useRef(0);

  const [stageSize, setStageSize] = useState({ width: 1200, height: 760 });
  const [userDisplayMode, setUserDisplayMode] = useState<FlipbookDisplayMode | null>(null);
  const [anchorPage, setAnchorPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isThumbnailsOpen, setIsThumbnailsOpen] = useState(false);
  const [flipAnim, setFlipAnim] = useState<FlipAnimationState | null>(null);

  const {
    status,
    progressPercent,
    numPages,
    aspectRatio,
    errorMessage,
    getCachedCanvas,
    requestPageCanvas,
    schedulePrefetch,
    renderThumbnailToCanvas,
    reload,
  } = usePdfFlipbookDocument(doc.pdfUrl, isEn);

  // Measure available stage dimensions smoothly with a 120ms debounce.
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const updateSizeNow = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };

    updateSizeNow();

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(updateSizeNow, 120);
    });
    observer.observe(el);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const canToggleDouble = stageSize.width >= 900 && numPages > 1;
  const displayMode: FlipbookDisplayMode = !canToggleDouble
    ? 'single'
    : (userDisplayMode ?? (aspectRatio > 1.05 ? 'single' : 'double'));

  const spreads = useMemo(
    () => buildSpreads(numPages, displayMode),
    [displayMode, numPages]
  );

  const currentSpreadIndex = useMemo(
    () => (spreads.length > 0 ? findSpreadIndexForPage(spreads, anchorPage) : 0),
    [anchorPage, spreads]
  );

  const currentSpread = spreads[currentSpreadIndex] ?? [null, null];
  const currentOneBasedPage = currentSpread[0] ?? currentSpread[1] ?? 1;
  const currentZeroBasedPage = Math.max(0, currentOneBasedPage - 1);

  const spreadLabel = useMemo(() => {
    if (numPages <= 0) return '0';
    const [left, right] = currentSpread;
    if (left !== null && right !== null) return `${left}–${right}`;
    return String(left ?? right ?? 1);
  }, [currentSpread, numPages]);

  const canPrev = currentSpreadIndex > 0;
  const canNext = spreads.length > 0 && currentSpreadIndex < spreads.length - 1;

  // Compute optimal page geometry fitting cleanly inside the available stage.
  const { pageWidth, pageHeight, renderWidth } = useMemo(() => {
    const safeRatio = Math.max(0.45, Math.min(2.2, aspectRatio));
    const padX = stageSize.width >= 640 ? 116 : 28;
    const padY = 96;
    const availW = Math.max(260, stageSize.width - padX);
    const availH = Math.max(240, stageSize.height - padY);

    let computedW: number;
    if (displayMode === 'single') {
      computedW = Math.min(availW, availH * safeRatio);
      computedW = Math.max(240, Math.round(computedW));
    } else {
      const halfAvailW = availW / 2;
      computedW = Math.min(halfAvailW, availH * safeRatio);
      computedW = Math.max(220, Math.round(computedW));
    }

    const computedH = Math.max(200, Math.round(computedW / safeRatio));
    const zoomMultiplier = zoom >= 1.5 ? 1.5 : 1;
    const bucket = getRenderBucketWidth(Math.round(computedW * zoomMultiplier));

    return {
      pageWidth: computedW,
      pageHeight: computedH,
      renderWidth: bucket,
    };
  }, [aspectRatio, displayMode, stageSize.height, stageSize.width, zoom]);

  const handleStep = useCallback(
    (delta: -1 | 1) => {
      if (spreads.length <= 1) return;
      const nextIdx = Math.max(0, Math.min(spreads.length - 1, currentSpreadIndex + delta));
      if (nextIdx === currentSpreadIndex) return;

      const fromSpread = spreads[currentSpreadIndex];
      const toSpread = spreads[nextIdx];
      const nextAnchor = toSpread[0] ?? toSpread[1] ?? 1;

      setAnchorPage(nextAnchor);
      flipKeyRef.current += 1;
      setFlipAnim({
        key: flipKeyRef.current,
        direction: delta > 0 ? 'next' : 'prev',
        fromSpread,
        toSpread,
      });
    },
    [currentSpreadIndex, spreads]
  );

  const handleJumpToPage = useCallback(
    (pageIndexZeroBased: number) => {
      if (spreads.length === 0 || numPages <= 0) return;
      const targetOneBased = Math.max(1, Math.min(numPages, pageIndexZeroBased + 1));
      const nextIdx = findSpreadIndexForPage(spreads, targetOneBased);

      setAnchorPage(targetOneBased);
      if (nextIdx === currentSpreadIndex) return;

      flipKeyRef.current += 1;
      setFlipAnim({
        key: flipKeyRef.current,
        direction: nextIdx > currentSpreadIndex ? 'next' : 'prev',
        fromSpread: spreads[currentSpreadIndex],
        toSpread: spreads[nextIdx],
      });
    },
    [currentSpreadIndex, numPages, spreads]
  );

  const handleFlipAnimationEnd = useCallback((animKey: number) => {
    setFlipAnim((current) => (current?.key === animKey ? null : current));
  }, []);

  // Safety cleanup timer in case animationend is skipped (reduced-motion or background tab).
  useEffect(() => {
    if (!flipAnim) return;
    const timer = setTimeout(() => {
      setFlipAnim((current) => (current?.key === flipAnim.key ? null : current));
    }, 440);
    return () => clearTimeout(timer);
  }, [flipAnim]);

  // Schedule low-priority prefetch of adjacent spreads 380ms after landing.
  useEffect(() => {
    if (status !== 'ready' || spreads.length === 0) return;

    const offsets = [1, 2, -1, 3];
    const targetPages: number[] = [];
    for (const offset of offsets) {
      const idx = currentSpreadIndex + offset;
      if (idx < 0 || idx >= spreads.length) continue;
      const [l, r] = spreads[idx];
      if (l !== null) targetPages.push(l);
      if (r !== null) targetPages.push(r);
    }

    if (targetPages.length > 0) {
      schedulePrefetch(targetPages, renderWidth);
    }
  }, [currentSpreadIndex, renderWidth, schedulePrefetch, spreads, status]);

  const handleToggleDisplayMode = useCallback(() => {
    if (!canToggleDouble) return;
    setFlipAnim(null);
    setUserDisplayMode((prev) => {
      const currentEffective = prev ?? (aspectRatio > 1.05 ? 'single' : 'double');
      return currentEffective === 'single' ? 'double' : 'single';
    });
  }, [aspectRatio, canToggleDouble]);

  const handleToggleFullscreen = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Keyboard navigation & zoom shortcuts.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isThumbnailsOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        handleJumpToPage(0);
      } else if (e.key === 'End' && numPages > 0) {
        e.preventDefault();
        handleJumpToPage(numPages - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleJumpToPage, handleStep, isThumbnailsOpen, numPages]);

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col w-full h-[100dvh] bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 text-white overflow-hidden select-none"
    >
      <FlipbookToolbar
        doc={doc}
        currentPage={currentZeroBasedPage}
        numPages={numPages}
        displayMode={displayMode}
        canToggleDouble={canToggleDouble}
        spreadLabel={spreadLabel}
        canPrev={canPrev}
        canNext={canNext}
        zoom={zoom}
        isFullscreen={isFullscreen}
        isThumbnailsOpen={isThumbnailsOpen}
        onPrev={() => handleStep(-1)}
        onNext={() => handleStep(1)}
        onJumpToPage={handleJumpToPage}
        onToggleDisplayMode={handleToggleDisplayMode}
        onZoomChange={setZoom}
        onToggleThumbnails={() => setIsThumbnailsOpen((v) => !v)}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <main
        ref={stageContainerRef}
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden"
      >
        {status === 'loading' && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-orange-400 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-bold text-white">
                {isEn ? 'Loading interactive flipbook…' : 'Đang tải hồ sơ năng lực…'}
              </p>
              <p className="text-xs text-slate-400">
                {doc.title}
                {progressPercent > 0 ? ` · ${progressPercent}%` : ''}
              </p>
            </div>
            <div className="w-64 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-orange-500 transition-all duration-300"
                style={{ width: `${Math.max(8, progressPercent)}%` }}
              />
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center justify-center gap-4 px-6 text-center max-w-md bg-slate-900/90 border border-white/10 rounded-2xl p-8">
            <AlertCircle className="w-10 h-10 text-rose-400" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                {isEn ? 'Unable to display PDF' : 'Không thể hiển thị tài liệu'}
              </h2>
              <p className="text-xs text-slate-400">{errorMessage}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={reload}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isEn ? 'Retry' : 'Thử lại'}
              </button>
              <a
                href={doc.downloadUrl}
                download={doc.filename}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200"
              >
                {isEn ? 'Download PDF instead' : 'Tải PDF trực tiếp'}
              </a>
            </div>
          </div>
        )}

        {status === 'ready' && spreads.length > 0 && (
          <FlipbookBookStage
            displayMode={displayMode}
            currentSpread={currentSpread}
            pageWidth={pageWidth}
            pageHeight={pageHeight}
            renderWidth={renderWidth}
            zoom={zoom}
            isEn={isEn}
            canPrev={canPrev}
            canNext={canNext}
            flipAnim={flipAnim}
            getCachedCanvas={getCachedCanvas}
            requestPageCanvas={requestPageCanvas}
            onStep={handleStep}
            onFlipAnimationEnd={handleFlipAnimationEnd}
          />
        )}
      </main>

      <FlipbookThumbnailsDrawer
        isOpen={isThumbnailsOpen}
        locale={doc.locale}
        numPages={numPages}
        currentPage={currentZeroBasedPage}
        renderThumbnail={renderThumbnailToCanvas}
        onSelectPage={handleJumpToPage}
        onClose={() => setIsThumbnailsOpen(false)}
      />
    </div>
  );
};
