'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Download, Loader2 } from 'lucide-react';
import type { PageFlip } from 'page-flip';
import type { FlipbookDocumentModel } from '@/features/flipbook/domain/flipbookContract';
import { FlipbookThumbnailsDrawer } from './FlipbookThumbnailsDrawer';
import { FlipbookToolbar } from './FlipbookToolbar';
import { usePdfFlipbookDocument } from './usePdfFlipbookDocument';

interface FlipbookViewerProps {
  doc: FlipbookDocumentModel;
}

interface BookDimensions {
  pageWidth: number;
  pageHeight: number;
  isPortrait: boolean;
}

function computeBookDimensions(
  containerWidth: number,
  containerHeight: number,
  aspectRatio: number,
): BookDimensions {
  const isPortrait = containerWidth < 768;
  const maxStageW = Math.max(260, containerWidth - (isPortrait ? 32 : 80));
  const maxStageH = Math.max(320, containerHeight - 96);

  const singleMaxW = isPortrait ? maxStageW : Math.floor(maxStageW / 2);
  let pageWidth = singleMaxW;
  let pageHeight = Math.round(pageWidth / aspectRatio);

  if (pageHeight > maxStageH) {
    pageHeight = maxStageH;
    pageWidth = Math.round(pageHeight * aspectRatio);
  }

  return {
    pageWidth: Math.max(220, pageWidth),
    pageHeight: Math.max(300, pageHeight),
    isPortrait,
  };
}

function createFlipbookPageElement(pageNumber: number, isHardCover: boolean): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'bg-white overflow-hidden relative select-none shadow-md';
  if (isHardCover) {
    wrapper.dataset.density = 'hard';
  }

  const placeholder = document.createElement('div');
  placeholder.className =
    'absolute inset-0 flex flex-col items-center justify-center bg-slate-100 text-slate-400 text-xs font-mono pointer-events-none';
  placeholder.textContent = `${pageNumber}`;
  wrapper.appendChild(placeholder);

  const img = document.createElement('img');
  img.alt = `Page ${pageNumber}`;
  img.draggable = false;
  img.className = 'relative z-10 w-full h-full object-contain block pointer-events-none select-none';
  img.addEventListener('load', () => {
    placeholder.style.display = 'none';
  });
  wrapper.appendChild(img);

  return wrapper;
}

export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({ doc }) => {
  const isEn = doc.locale === 'en';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageAreaRef = useRef<HTMLDivElement | null>(null);
  const stageHostRef = useRef<HTMLDivElement | null>(null);

  const pageFlipRef = useRef<PageFlip | null>(null);
  const pageImagesRef = useRef<HTMLImageElement[]>([]);
  const currentPageRef = useRef(0);

  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isThumbnailsOpen, setIsThumbnailsOpen] = useState(false);
  const [dimensions, setDimensions] = useState<BookDimensions | null>(null);

  const {
    status,
    loadProgress,
    numPages,
    aspectRatio,
    errorMessage,
    renderPageToImageUrl,
    renderThumbnailToCanvas,
  } = usePdfFlipbookDocument(doc.pdfUrl);

  // Measure available stage space with debounced resize handling
  useEffect(() => {
    const area = stageAreaRef.current;
    if (!area) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const measure = () => {
      const rect = area.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions(computeBookDimensions(rect.width, rect.height, aspectRatio));
      }
    };

    measure();
    const observer = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(measure, 150);
    });
    observer.observe(area);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [aspectRatio]);

  // Render active spread + immediate neighbor pages lazily
  const renderWindowAroundPage = useCallback(
    (centerZeroBased: number, targetWidth: number) => {
      const start = Math.max(0, centerZeroBased - 2);
      const end = Math.min(numPages - 1, centerZeroBased + 3);
      for (let idx = start; idx <= end; idx += 1) {
        const imgEl = pageImagesRef.current[idx];
        if (!imgEl || imgEl.dataset.loadedWidth === String(targetWidth)) continue;
        imgEl.dataset.loadedWidth = String(targetWidth);
        void renderPageToImageUrl(idx + 1, targetWidth).then((blobUrl) => {
          if (blobUrl && pageImagesRef.current[idx] === imgEl) {
            imgEl.src = blobUrl;
          }
        });
      }
    },
    [numPages, renderPageToImageUrl],
  );

  // Initialize PageFlip cleanly onto an imperative mount element
  useEffect(() => {
    const host = stageHostRef.current;
    if (status !== 'ready' || numPages <= 0 || !dimensions || !host) return;

    let cancelled = false;
    let instance: PageFlip | null = null;

    (async () => {
      const { PageFlip: PageFlipCtor } = await import('page-flip');
      if (cancelled || !stageHostRef.current) return;

      host.innerHTML = '';
      const mountEl = document.createElement('div');
      host.appendChild(mountEl);

      const pageElements: HTMLDivElement[] = [];
      const imgElements: HTMLImageElement[] = [];
      for (let i = 1; i <= numPages; i += 1) {
        const isCover = numPages > 2 && (i === 1 || i === numPages);
        const pageEl = createFlipbookPageElement(i, isCover);
        const imgEl = pageEl.querySelector('img');
        if (imgEl) imgElements.push(imgEl);
        pageElements.push(pageEl);
      }
      pageImagesRef.current = imgElements;

      const startPage = Math.min(numPages - 1, Math.max(0, currentPageRef.current));
      instance = new PageFlipCtor(mountEl, {
        width: dimensions.pageWidth,
        height: dimensions.pageHeight,
        size: 'fixed',
        minWidth: dimensions.pageWidth,
        maxWidth: dimensions.pageWidth,
        minHeight: dimensions.pageHeight,
        maxHeight: dimensions.pageHeight,
        startPage,
        drawShadow: true,
        flippingTime: 650,
        usePortrait: dimensions.isPortrait,
        autoSize: false,
        maxShadowOpacity: 0.45,
        showCover: numPages > 2,
        mobileScrollSupport: true,
        swipeDistance: 30,
        useMouseEvents: true,
        showPageCorners: true,
        disableFlipByClick: false,
      });

      instance.on('flip', (evt) => {
        const nextIdx = typeof evt.data === 'number' ? evt.data : instance?.getCurrentPageIndex() ?? 0;
        currentPageRef.current = nextIdx;
        setCurrentPage(nextIdx);
        renderWindowAroundPage(nextIdx, dimensions.pageWidth);
      });

      instance.loadFromHTML(pageElements);
      pageFlipRef.current = instance;
      renderWindowAroundPage(startPage, dimensions.pageWidth);
    })();

    return () => {
      cancelled = true;
      pageImagesRef.current = [];
      pageFlipRef.current = null;
      if (instance) {
        instance.destroy();
      }
      if (stageHostRef.current) {
        stageHostRef.current.innerHTML = '';
      }
    };
  }, [status, numPages, dimensions, renderWindowAroundPage]);

  const handlePrev = useCallback(() => {
    pageFlipRef.current?.flipPrev('top');
  }, []);

  const handleNext = useCallback(() => {
    pageFlipRef.current?.flipNext('top');
  }, []);

  const handleJumpToPage = useCallback((pageIndex: number) => {
    const pf = pageFlipRef.current;
    if (!pf) return;
    pf.turnToPage(pageIndex);
    currentPageRef.current = pageIndex;
    setCurrentPage(pageIndex);
    if (dimensions) {
      renderWindowAroundPage(pageIndex, dimensions.pageWidth);
    }
  }, [dimensions, renderWindowAroundPage]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        handleJumpToPage(0);
      } else if (e.key === 'End' && numPages > 0) {
        e.preventDefault();
        handleJumpToPage(numPages - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleJumpToPage, numPages]);

  // Sync browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const root = rootRef.current;
    if (!root) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await root.requestFullscreen();
      }
    } catch {
      // Fullscreen API unavailable in constrained embedded contexts
    }
  };

  return (
    <div
      ref={rootRef}
      className="h-screen w-screen overflow-hidden bg-slate-900 text-white flex flex-col select-none"
    >
      <FlipbookToolbar
        doc={doc}
        currentPage={currentPage}
        numPages={numPages}
        isPortrait={dimensions?.isPortrait ?? false}
        zoom={zoom}
        isFullscreen={isFullscreen}
        isThumbnailsOpen={isThumbnailsOpen}
        onPrev={handlePrev}
        onNext={handleNext}
        onJumpToPage={handleJumpToPage}
        onZoomChange={setZoom}
        onToggleThumbnails={() => setIsThumbnailsOpen((prev) => !prev)}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <FlipbookThumbnailsDrawer
        isOpen={isThumbnailsOpen}
        locale={doc.locale}
        numPages={numPages}
        currentPage={currentPage}
        renderThumbnail={renderThumbnailToCanvas}
        onSelectPage={handleJumpToPage}
        onClose={() => setIsThumbnailsOpen(false)}
      />

      {/* Reader Stage */}
      <main
        ref={stageAreaRef}
        className="relative flex-1 overflow-auto flex items-center justify-center p-4 pb-16 bg-[radial-gradient(ellipse_at_center,_rgba(30,41,59,0.9)_0%,_rgba(15,23,42,1)_75%)]"
      >
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-4 text-center max-w-sm px-6">
            <div className="w-12 h-12 rounded-2xl bg-orange-600/20 border border-orange-500/40 text-orange-400 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="space-y-1.5 w-full">
              <p className="text-sm font-bold text-white">
                {isEn ? 'Loading Flipbook...' : 'Đang tải tài liệu Flipbook...'}
              </p>
              <div className="w-56 h-1.5 rounded-full bg-white/10 overflow-hidden mx-auto">
                <div
                  className="h-full bg-orange-500 transition-all duration-200"
                  style={{ width: `${Math.max(8, loadProgress)}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 font-mono">
                {loadProgress > 0 ? `${loadProgress}%` : doc.filename}
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="max-w-md mx-auto text-center space-y-4 p-6 rounded-2xl bg-slate-800/80 border border-white/10">
            <div className="w-12 h-12 rounded-2xl bg-orange-600/20 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                {isEn ? 'Unable to preview PDF in Flipbook' : 'Không thể hiển thị Flipbook trên trình duyệt này'}
              </h2>
              <p className="text-xs text-slate-300">
                {errorMessage || (isEn ? 'Please download the PDF file directly below.' : 'Vui lòng tải hoặc mở trực tiếp file PDF bên dưới.')}
              </p>
            </div>
            <a
              href={doc.downloadUrl}
              download={doc.filename}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download PDF' : 'Tải xuống PDF'}</span>
            </a>
          </div>
        )}

        {/* Imperative PageFlip Mount Container */}
        <div
          className={status === 'ready' ? 'transition-transform duration-200 origin-center' : 'hidden'}
          style={{ transform: `scale(${zoom})` }}
        >
          <div ref={stageHostRef} />
        </div>
      </main>
    </div>
  );
};
