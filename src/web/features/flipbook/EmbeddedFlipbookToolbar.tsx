'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from 'lucide-react';
import type { FlipbookDisplayMode } from './FlipbookBookStage';
import type { AppLocale } from '@/shared/i18n/config';

interface EmbeddedFlipbookToolbarProps {
  locale: AppLocale;
  numPages: number;
  currentPage: number;
  canPrev: boolean;
  canNext: boolean;
  displayMode: FlipbookDisplayMode;
  canToggleDouble: boolean;
  zoom: number;
  isFullscreen: boolean;
  isThumbnailsOpen: boolean;
  isReady: boolean;
  downloadUrl: string;
  filename: string;
  onStep: (delta: -1 | 1) => void;
  onJumpToPage: (pageIndexZeroBased: number) => void;
  onToggleDisplayMode: () => void;
  onZoomChange: (nextZoom: number) => void;
  onToggleThumbnails: () => void;
  onToggleFullscreen: () => void;
}

const ZOOM_MIN = 0.75;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;

export const EmbeddedFlipbookToolbar: React.FC<EmbeddedFlipbookToolbarProps> = ({
  locale,
  numPages,
  currentPage,
  canPrev,
  canNext,
  displayMode,
  canToggleDouble,
  zoom,
  isFullscreen,
  isThumbnailsOpen,
  isReady,
  downloadUrl,
  filename,
  onStep,
  onJumpToPage,
  onToggleDisplayMode,
  onZoomChange,
  onToggleThumbnails,
  onToggleFullscreen,
}) => {
  const isEn = locale === 'en';
  const [inputValue, setInputValue] = useState(String(currentPage));

  useEffect(() => {
    setInputValue(String(currentPage));
  }, [currentPage]);

  const commitPageInput = () => {
    const parsed = Number.parseInt(inputValue.trim(), 10);
    if (!Number.isFinite(parsed) || numPages <= 0) {
      setInputValue(String(currentPage));
      return;
    }
    const clamped = Math.max(1, Math.min(numPages, parsed));
    setInputValue(String(clamped));
    onJumpToPage(clamped - 1);
  };

  const iconBtnClass =
    'w-8 h-8 rounded flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-600 disabled:cursor-not-allowed cursor-pointer';

  return (
    <div className="h-11 px-2.5 sm:px-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
      {/* Left: Thumbnails & View mode */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleThumbnails}
          disabled={!isReady}
          aria-pressed={isThumbnailsOpen}
          aria-label={isEn ? 'Toggle page thumbnails' : 'Xem nhanh các trang'}
          title={isEn ? 'Page thumbnails' : 'Xem nhanh các trang'}
          className={`${iconBtnClass} ${
            isThumbnailsOpen ? 'bg-orange-50 text-orange-700 hover:bg-orange-50 hover:text-orange-700' : ''
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        {canToggleDouble && (
          <button
            type="button"
            onClick={onToggleDisplayMode}
            disabled={!isReady}
            aria-label={
              displayMode === 'double'
                ? isEn
                  ? 'Switch to single page view'
                  : 'Chuyển sang xem 1 trang'
                : isEn
                  ? 'Switch to two-page spread'
                  : 'Chuyển sang xem 2 trang'
            }
            title={
              displayMode === 'double'
                ? isEn
                  ? 'Single page'
                  : 'Xem 1 trang'
                : isEn
                  ? 'Two-page spread'
                  : 'Xem 2 trang'
            }
            className={`hidden md:inline-flex ${iconBtnClass}`}
          >
            {displayMode === 'double' ? (
              <BookOpen className="w-4 h-4" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Center: Page navigation */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!isReady || !canPrev}
          onClick={() => onStep(-1)}
          aria-label={isEn ? 'Previous page' : 'Trang trước'}
          className={iconBtnClass}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            commitPageInput();
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            inputMode="numeric"
            value={inputValue}
            disabled={!isReady}
            onChange={(e) => setInputValue(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={commitPageInput}
            aria-label={isEn ? 'Current page number' : 'Số trang hiện tại'}
            className="w-11 text-center text-xs font-sans tabular-nums border border-slate-200 rounded py-1 bg-slate-50 text-slate-800 focus:outline-none focus:border-orange-600 focus:bg-white disabled:opacity-50"
          />
          <span className="text-xs font-sans tabular-nums text-slate-500">
            / {numPages > 0 ? numPages : '—'}
          </span>
        </form>

        <button
          type="button"
          disabled={!isReady || !canNext}
          onClick={() => onStep(1)}
          aria-label={isEn ? 'Next page' : 'Trang tiếp'}
          className={iconBtnClass}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Right: Zoom, Fullscreen, Mobile Download */}
      <div className="flex items-center gap-1">
        <div className="hidden sm:flex items-center gap-0.5 pr-1 border-r border-slate-200 mr-0.5">
          <button
            type="button"
            disabled={!isReady || zoom <= ZOOM_MIN}
            onClick={() => onZoomChange(Math.max(ZOOM_MIN, Number((zoom - ZOOM_STEP).toFixed(2))))}
            aria-label={isEn ? 'Zoom out' : 'Thu nhỏ'}
            className={iconBtnClass}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isReady}
            onClick={() => onZoomChange(1)}
            title={isEn ? 'Reset zoom' : 'Đặt lại tỷ lệ 100%'}
            className="min-w-[44px] h-8 px-1 rounded text-[11px] font-sans tabular-nums text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-35"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            disabled={!isReady || zoom >= ZOOM_MAX}
            onClick={() => onZoomChange(Math.min(ZOOM_MAX, Number((zoom + ZOOM_STEP).toFixed(2))))}
            aria-label={isEn ? 'Zoom in' : 'Phóng to'}
            className={iconBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={
            isFullscreen
              ? isEn
                ? 'Exit fullscreen'
                : 'Thoát toàn màn hình'
              : isEn
                ? 'Enter fullscreen'
                : 'Xem toàn màn hình'
          }
          title={
            isFullscreen
              ? isEn
                ? 'Exit fullscreen'
                : 'Thoát toàn màn hình'
              : isEn
                ? 'Fullscreen'
                : 'Toàn màn hình'
          }
          className={iconBtnClass}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>

        <a
          href={downloadUrl}
          download={filename}
          aria-label={isEn ? 'Download PDF' : 'Tải PDF'}
          title={isEn ? 'Download PDF' : 'Tải PDF'}
          className={`lg:hidden ${iconBtnClass}`}
        >
          <Download className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
