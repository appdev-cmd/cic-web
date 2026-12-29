'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LayoutGrid,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatPdfByteSize, type FlipbookDocumentModel } from '@/features/flipbook/domain/flipbookContract';
import type { FlipbookDisplayMode } from './FlipbookBookStage';

interface FlipbookToolbarProps {
  doc: FlipbookDocumentModel;
  currentPage: number;
  numPages: number;
  displayMode: FlipbookDisplayMode;
  canToggleDouble: boolean;
  spreadLabel: string;
  canPrev: boolean;
  canNext: boolean;
  zoom: number;
  isFullscreen: boolean;
  isThumbnailsOpen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onJumpToPage: (pageIndex: number) => void;
  onToggleDisplayMode: () => void;
  onZoomChange: (nextZoom: number) => void;
  onToggleThumbnails: () => void;
  onToggleFullscreen: () => void;
}

export const FlipbookToolbar: React.FC<FlipbookToolbarProps> = ({
  doc,
  currentPage,
  numPages,
  displayMode,
  canToggleDouble,
  spreadLabel,
  canPrev,
  canNext,
  zoom,
  isFullscreen,
  isThumbnailsOpen,
  onPrev,
  onNext,
  onJumpToPage,
  onToggleDisplayMode,
  onZoomChange,
  onToggleThumbnails,
  onToggleFullscreen,
}) => {
  const isEn = doc.locale === 'en';
  const [pageInput, setPageInput] = useState(String(currentPage + 1));

  useEffect(() => {
    setPageInput(String(currentPage + 1));
  }, [currentPage]);

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    if (Number.isFinite(parsed) && numPages > 0) {
      const clamped = Math.min(numPages, Math.max(1, parsed));
      onJumpToPage(clamped - 1);
      setPageInput(String(clamped));
    } else {
      setPageInput(String(currentPage + 1));
    }
  };

  const sizeLabel = formatPdfByteSize(doc.fileSizeBytes);

  const iconBtnClass =
    'inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer';

  return (
    <>
      {/* Top Executive Header */}
      <header className="shrink-0 z-30 h-14 px-3 sm:px-5 bg-slate-950/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <a
            href={doc.backHref}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 hover:text-white transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Home' : 'Trang chủ'}</span>
          </a>

          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-white truncate">{doc.title}</h1>
            {sizeLabel && (
              <p className="text-[10px] text-slate-400 tabular-nums hidden sm:block">
                PDF · {sizeLabel}{numPages > 0 ? ` · ${numPages} ${isEn ? 'pages' : 'trang'}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {canToggleDouble && (
            <button
              type="button"
              onClick={onToggleDisplayMode}
              title={
                displayMode === 'single'
                  ? isEn
                    ? 'Switch to 2-page spread'
                    : 'Chuyển sang xem 2 trang'
                  : isEn
                    ? 'Switch to 1-page view'
                    : 'Chuyển sang xem 1 trang'
              }
              aria-label={
                displayMode === 'single'
                  ? isEn
                    ? 'Switch to 2 pages'
                    : 'Xem 2 trang'
                  : isEn
                    ? 'Switch to 1 page'
                    : 'Xem 1 trang'
              }
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              {displayMode === 'single' ? (
                <>
                  <FileText className="w-3.5 h-3.5 text-orange-400" />
                  <span>{isEn ? '1 page' : '1 trang'}</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5 text-orange-400" />
                  <span>{isEn ? '2 pages' : '2 trang'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleThumbnails}
            title={isEn ? 'Page Thumbnails' : 'Mục lục trang'}
            aria-label={isEn ? 'Toggle page thumbnails' : 'Bật/tắt mục lục trang'}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isThumbnailsOpen
                ? 'bg-orange-600 border-orange-500 text-white'
                : 'border-white/15 bg-white/5 hover:bg-white/15 text-slate-200 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isEn ? 'Pages' : 'Trang'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-lg border border-white/15 bg-white/5">
            <button
              type="button"
              disabled={zoom <= 0.75}
              onClick={() => onZoomChange(Math.max(0.75, Number((zoom - 0.25).toFixed(2))))}
              aria-label={isEn ? 'Zoom out' : 'Thu nhỏ'}
              className="w-6 h-6 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] tabular-nums font-semibold text-slate-200 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={zoom >= 2}
              onClick={() => onZoomChange(Math.min(2, Number((zoom + 0.25).toFixed(2))))}
              aria-label={isEn ? 'Zoom in' : 'Phóng to'}
              className="w-6 h-6 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => onZoomChange(1)}
                title={isEn ? 'Reset zoom' : 'Đặt lại 100%'}
                aria-label={isEn ? 'Reset zoom' : 'Đặt lại thu phóng'}
                className="w-6 h-6 rounded hover:bg-white/10 text-orange-400 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isEn ? 'Toggle fullscreen' : 'Toàn màn hình'}
            className={iconBtnClass}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <a
            href={doc.downloadUrl}
            download={doc.filename}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm shadow-orange-600/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Download PDF' : 'Tải PDF'}</span>
          </a>
        </div>
      </header>

      {/* Bottom Floating Navigation Bar */}
      {numPages > 0 && (
        <nav
          aria-label={isEn ? 'Flipbook navigation' : 'Điều hướng trang'}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/90 backdrop-blur-md border border-white/15 shadow-2xl"
        >
          <button
            type="button"
            disabled={!canPrev}
            onClick={onPrev}
            aria-label={isEn ? 'Previous page' : 'Trang trước'}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-orange-600 text-white disabled:opacity-35 disabled:hover:bg-white/10 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageSubmit} className="flex items-center gap-1.5 px-1.5 text-xs text-slate-200">
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageSubmit}
              aria-label={isEn ? 'Page number' : 'Số trang'}
              className="w-10 h-7 text-center rounded-md bg-white/10 border border-white/15 text-white tabular-nums text-xs focus:outline-none focus:border-orange-500"
            />
            <span className="text-slate-400 tabular-nums text-[11px] whitespace-nowrap">
              {spreadLabel !== pageInput ? `(${spreadLabel}) ` : ''}/ {numPages}
            </span>
          </form>

          <button
            type="button"
            disabled={!canNext}
            onClick={onNext}
            aria-label={isEn ? 'Next page' : 'Trang tiếp'}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-orange-600 text-white disabled:opacity-35 disabled:hover:bg-white/10 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </>
  );
};
