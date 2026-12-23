'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, FileText, RefreshCw } from 'lucide-react';
import { formatPdfByteSize, getDefaultProfileChapters, type FlipbookDocumentModel } from '@/features/flipbook/domain/flipbookContract';
import { AccentHeading } from '@shared/components/Typography';
import type { AppLocale } from '@/shared/i18n/config';
import {
  buildSpreads,
  findSpreadIndexForPage,
  FlipbookBookStage,
  type FlipAnimationState,
  type FlipbookDisplayMode,
} from './FlipbookBookStage';
import { FlipbookThumbnailsDrawer } from './FlipbookThumbnailsDrawer';
import { ProfileChapterSidebar } from './ProfileChapterSidebar';
import { EmbeddedFlipbookToolbar } from './EmbeddedFlipbookToolbar';
import { getRenderBucketWidth, usePdfFlipbookDocument } from './usePdfFlipbookDocument';

interface EmbeddedProfileFlipbookProps {
  document: FlipbookDocumentModel | null;
  locale: AppLocale;
  sectionTitle: string;
  editMode?: boolean;
}

export const EmbeddedProfileFlipbook: React.FC<EmbeddedProfileFlipbookProps> = ({
  document: profileDoc,
  locale,
  sectionTitle,
  editMode = false,
}) => {
  const isEn = locale === 'en';
  const chapters = useMemo(() => getDefaultProfileChapters(locale), [locale]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flipKeyRef = useRef(0);
  const pendingJumpPageRef = useRef<number | null>(null);

  const [shouldLoadPdf, setShouldLoadPdf] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 880, height: 580 });
  const [userDisplayMode, setUserDisplayMode] = useState<FlipbookDisplayMode | null>(null);
  const [anchorPage, setAnchorPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isThumbnailsOpen, setIsThumbnailsOpen] = useState(false);
  const [flipAnim, setFlipAnim] = useState<FlipAnimationState | null>(null);

  const pdfUrl = profileDoc?.pdfUrl ?? '';

  // Lazy-load the 20 MB PDF only when the section approaches the viewport.
  useEffect(() => {
    if (editMode || !profileDoc || shouldLoadPdf) return;
    const el = wrapperRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadPdf(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoadPdf(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [editMode, profileDoc, shouldLoadPdf]);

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
  } = usePdfFlipbookDocument(pdfUrl, isEn, !editMode && Boolean(profileDoc) && shouldLoadPdf);

  // Measure embedded stage dimensions smoothly.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || editMode) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };

    updateSize();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(updateSize, 120);
    });
    observer.observe(el);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [editMode, isFullscreen]);

  const canToggleDouble = stageSize.width >= 768 && numPages > 1;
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

  const canPrev = currentSpreadIndex > 0;
  const canNext = spreads.length > 0 && currentSpreadIndex < spreads.length - 1;

  // Apply queued chapter jump once PDF is ready.
  useEffect(() => {
    if (status !== 'ready' || numPages <= 0) return;
    if (pendingJumpPageRef.current === null) return;
    const target = Math.max(1, Math.min(numPages, pendingJumpPageRef.current));
    pendingJumpPageRef.current = null;
    setAnchorPage(target);
  }, [numPages, status]);

  const activeChapterId = useMemo(() => {
    const visible = numPages > 0 ? chapters.filter((ch) => ch.page <= numPages) : chapters;
    if (visible.length === 0) return null;

    const spreadPages = currentSpread.filter((p): p is number => p !== null);
    const exactMatches = visible.filter((ch) => spreadPages.includes(ch.page));
    if (exactMatches.length > 0) {
      return exactMatches[exactMatches.length - 1].id;
    }

    const refPage = currentSpread[0] ?? currentSpread[1] ?? anchorPage;
    let matched = visible[0];
    for (const ch of visible) {
      if (ch.page <= refPage) matched = ch;
    }
    return matched.id;
  }, [anchorPage, chapters, currentSpread, numPages]);

  const { pageWidth, pageHeight, renderWidth } = useMemo(() => {
    const safeRatio = Math.max(0.45, Math.min(2.2, aspectRatio));
    const padX = stageSize.width >= 640 ? 96 : 24;
    const padY = 32;
    const availW = Math.max(240, stageSize.width - padX);
    const availH = Math.max(260, stageSize.height - padY);

    let computedW: number;
    if (displayMode === 'single') {
      computedW = Math.max(220, Math.round(Math.min(availW, availH * safeRatio)));
    } else {
      computedW = Math.max(200, Math.round(Math.min(availW / 2, availH * safeRatio)));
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

  const handleSelectChapter = useCallback(
    (pageOneBased: number) => {
      if (!shouldLoadPdf) {
        pendingJumpPageRef.current = pageOneBased;
        setAnchorPage(pageOneBased);
        setShouldLoadPdf(true);
        return;
      }
      if (status !== 'ready') {
        pendingJumpPageRef.current = pageOneBased;
        setAnchorPage(pageOneBased);
        return;
      }
      handleJumpToPage(pageOneBased - 1);
    },
    [handleJumpToPage, shouldLoadPdf, status]
  );

  const handleFlipAnimationEnd = useCallback((animKey: number) => {
    setFlipAnim((current) => (current?.key === animKey ? null : current));
  }, []);

  useEffect(() => {
    if (!flipAnim) return;
    const timer = setTimeout(() => {
      setFlipAnim((current) => (current?.key === flipAnim.key ? null : current));
    }, 760);
    return () => clearTimeout(timer);
  }, [flipAnim]);

  useEffect(() => {
    if (status !== 'ready' || spreads.length === 0) return;
    const targetPages: number[] = [];
    for (const offset of [1, 2, -1]) {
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
    const el = frameRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === frameRef.current));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleScopedKeyDown = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape' && isThumbnailsOpen) {
        e.preventDefault();
        setIsThumbnailsOpen(false);
        return;
      }

      if (status !== 'ready') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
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
    },
    [handleStep, isThumbnailsOpen, status]
  );

  // When fullscreen, listen on document so shortcuts work even if focus leaves the frame.
  useEffect(() => {
    if (!isFullscreen) return;
    const listener = (e: KeyboardEvent) => handleScopedKeyDown(e);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [handleScopedKeyDown, isFullscreen]);

  // CMS Visual Editor lightweight preview card (no 20 MB download during editing)
  if (editMode) {
    const sizeText = profileDoc ? formatPdfByteSize(profileDoc.fileSizeBytes) : '';
    return (
      <div className="w-full text-left font-sans">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
            <AccentHeading text={sectionTitle} />
          </h2>
          {sizeText && (
            <span className="text-xs tabular-nums text-slate-500">PDF · {sizeText}</span>
          )}
        </div>
        <div className="border border-slate-200 rounded-lg bg-slate-50 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-11 h-11 rounded-md border border-slate-200 bg-white flex items-center justify-center shrink-0 text-slate-500">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {profileDoc?.filename ?? (isEn ? 'Company Profile PDF' : 'Tài liệu Hồ sơ năng lực PDF')}
            </p>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Interactive flipbook with chapter sidebar renders live on the public page (skipped in CMS edit mode).'
                : 'Khối lật trang tương tác kèm mục lục chương sẽ hiển thị trực tiếp trên trang công khai (tạm ẩn tải PDF khi chỉnh sửa trong CMS).'}
            </p>
          </div>
          <div className="text-xs tabular-nums text-slate-500 shrink-0">
            {chapters.length} {isEn ? 'chapters' : 'mục'}
          </div>
        </div>
      </div>
    );
  }

  if (!profileDoc) {
    return (
      <div className="w-full text-left font-sans">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight mb-4">
          <AccentHeading text={sectionTitle} />
        </h2>
        <div className="border border-slate-200 rounded-lg bg-slate-50 px-5 py-6 text-sm text-slate-600">
          {isEn
            ? 'Company profile document is temporarily unavailable.'
            : 'Tài liệu hồ sơ năng lực hiện chưa sẵn sàng.'}
        </div>
      </div>
    );
  }

  const sizeLabel = formatPdfByteSize(profileDoc.fileSizeBytes);
  const headerMeta = [
    numPages > 0 ? (isEn ? `${numPages} pages` : `${numPages} trang`) : null,
    sizeLabel ? `PDF ${sizeLabel}` : 'PDF',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div ref={wrapperRef} className="w-full text-left font-sans">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
          <AccentHeading text={sectionTitle} />
        </h2>
        <span className="text-xs tabular-nums text-slate-500">{headerMeta}</span>
      </div>

      <div
        ref={frameRef}
        tabIndex={0}
        onKeyDown={handleScopedKeyDown}
        aria-label={sectionTitle}
        className={`border border-slate-200 bg-white overflow-hidden flex flex-col lg:flex-row focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-600/30 ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none border-0' : 'rounded-lg'
        }`}
      >
        <ProfileChapterSidebar
          chapters={chapters}
          activeChapterId={activeChapterId}
          numPages={numPages}
          filename={profileDoc.filename}
          fileSizeBytes={profileDoc.fileSizeBytes}
          downloadUrl={profileDoc.downloadUrl}
          locale={locale}
          onSelectChapter={handleSelectChapter}
        />

        <div className="flex-1 min-w-0 flex flex-col bg-[#F1F5F9]">
          <EmbeddedFlipbookToolbar
            locale={locale}
            numPages={numPages}
            currentPage={currentOneBasedPage}
            canPrev={canPrev}
            canNext={canNext}
            displayMode={displayMode}
            canToggleDouble={canToggleDouble}
            zoom={zoom}
            isFullscreen={isFullscreen}
            isThumbnailsOpen={isThumbnailsOpen}
            isReady={status === 'ready'}
            downloadUrl={profileDoc.downloadUrl}
            filename={profileDoc.filename}
            onStep={handleStep}
            onJumpToPage={handleJumpToPage}
            onToggleDisplayMode={handleToggleDisplayMode}
            onZoomChange={setZoom}
            onToggleThumbnails={() => setIsThumbnailsOpen((open) => !open)}
            onToggleFullscreen={handleToggleFullscreen}
          />

          <div
            ref={stageRef}
            className={`relative flex-1 flex flex-col overflow-hidden ${
              isFullscreen
                ? 'min-h-0'
                : 'min-h-[420px] sm:min-h-[480px] lg:h-[clamp(480px,calc(100dvh-180px),620px)] lg:flex-none'
            }`}
          >
            {status === 'ready' && (
              <FlipbookThumbnailsDrawer
                isOpen={isThumbnailsOpen}
                locale={locale}
                numPages={numPages}
                currentPage={currentZeroBasedPage}
                theme="light"
                positioned="absolute"
                renderThumbnail={renderThumbnailToCanvas}
                onSelectPage={handleJumpToPage}
                onClose={() => setIsThumbnailsOpen(false)}
              />
            )}

            {(status === 'idle' || status === 'loading') && (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700 mb-3">
                  {status === 'idle'
                    ? isEn
                      ? 'Preparing company profile viewer...'
                      : 'Đang chuẩn bị hồ sơ năng lực...'
                    : isEn
                      ? `Loading profile (${progressPercent}%)`
                      : `Đang tải hồ sơ năng lực (${progressPercent}%)`}
                </p>
                <div className="w-56 max-w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-600 transition-[width] duration-200 ease-out"
                    style={{ width: `${Math.max(status === 'idle' ? 8 : 6, progressPercent)}%` }}
                  />
                </div>
                {status === 'idle' && (
                  <button
                    type="button"
                    onClick={() => setShouldLoadPdf(true)}
                    className="mt-4 px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-orange-600 hover:text-orange-600 transition-colors cursor-pointer"
                  >
                    {isEn ? 'Load document now' : 'Tải tài liệu ngay'}
                  </button>
                )}
              </div>
            )}

            {status === 'error' && (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center max-w-md mx-auto">
                <AlertCircle className="w-7 h-7 text-slate-400 mb-3" />
                <p className="text-sm font-semibold text-slate-800 mb-1">
                  {isEn ? 'Could not display the PDF here' : 'Không thể hiển thị trực tiếp tài liệu PDF'}
                </p>
                {errorMessage && (
                  <p className="text-xs text-slate-500 mb-5">{errorMessage}</p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={reload}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-orange-600 hover:text-orange-600 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Retry' : 'Thử lại'}</span>
                  </button>
                  <a
                    href={profileDoc.downloadUrl}
                    download={profileDoc.filename}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Download PDF' : 'Tải PDF'}</span>
                  </a>
                </div>
              </div>
            )}

            {status === 'ready' && numPages > 0 && (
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
                theme="light"
                embedded
                flipAnim={flipAnim}
                getCachedCanvas={getCachedCanvas}
                requestPageCanvas={requestPageCanvas}
                onStep={handleStep}
                onFlipAnimationEnd={handleFlipAnimationEnd}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
