'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { AppLocale } from '@/shared/i18n/config';

interface FlipbookThumbnailsDrawerProps {
  isOpen: boolean;
  locale: AppLocale;
  numPages: number;
  currentPage: number;
  theme?: 'dark' | 'light';
  positioned?: 'fixed' | 'absolute';
  renderThumbnail: (pageNumber: number, canvas: HTMLCanvasElement, targetWidth: number) => Promise<void>;
  onSelectPage: (pageIndex: number) => void;
  onClose: () => void;
}

const ThumbnailCell: React.FC<{
  pageNumber: number;
  isActive: boolean;
  isLight: boolean;
  renderThumbnail: (pageNumber: number, canvas: HTMLCanvasElement, targetWidth: number) => Promise<void>;
  onSelect: () => void;
}> = ({ pageNumber, isActive, isLight, renderThumbnail, onSelect }) => {
  const cellRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderedRef = useRef(false);

  useEffect(() => {
    const el = cellRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas || renderedRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !renderedRef.current) {
          renderedRef.current = true;
          void renderThumbnail(pageNumber, canvas, 130);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, renderThumbnail]);

  return (
    <button
      ref={cellRef}
      type="button"
      onClick={onSelect}
      className={`group flex flex-col items-center gap-1.5 p-1.5 rounded-md border transition-colors cursor-pointer ${
        isLight
          ? isActive
            ? 'border-orange-600 bg-orange-50 ring-1 ring-orange-600/30'
            : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
          : isActive
            ? 'border-orange-500 bg-orange-500/15 ring-1 ring-orange-500/50'
            : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
      }`}
    >
      <div
        className={`w-full aspect-[210/297] rounded overflow-hidden flex items-center justify-center ${
          isLight ? 'bg-slate-100' : 'bg-slate-800'
        }`}
      >
        <canvas ref={canvasRef} className="w-full h-full object-contain block" />
      </div>
      <span
        className={`text-[11px] font-sans tabular-nums font-semibold ${
          isLight
            ? isActive
              ? 'text-orange-700'
              : 'text-slate-600 group-hover:text-slate-900'
            : isActive
              ? 'text-orange-400'
              : 'text-slate-300 group-hover:text-white'
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
};

export const FlipbookThumbnailsDrawer: React.FC<FlipbookThumbnailsDrawerProps> = ({
  isOpen,
  locale,
  numPages,
  currentPage,
  theme = 'dark',
  positioned = 'fixed',
  renderThumbnail,
  onSelectPage,
  onClose,
}) => {
  if (!isOpen) return null;
  const isEn = locale === 'en';
  const isLight = theme === 'light';

  return (
    <aside
      aria-label={isEn ? 'Page thumbnails' : 'Mục lục trang'}
      className={
        positioned === 'absolute'
          ? `absolute inset-y-0 left-0 z-30 w-64 max-w-[82%] flex flex-col border-r shadow-lg ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/95 backdrop-blur-md border-white/10'
            }`
          : `fixed inset-y-14 left-0 z-20 w-72 max-w-[85vw] flex flex-col border-r shadow-2xl ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/95 backdrop-blur-md border-white/10'
            }`
      }
    >
      <div
        className={`px-4 py-3 border-b flex items-center justify-between ${
          isLight ? 'border-slate-200' : 'border-white/10'
        }`}
      >
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            isLight ? 'text-slate-700' : 'text-slate-200'
          }`}
        >
          {isEn ? `Pages (${numPages})` : `Xem nhanh (${numPages} trang)`}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close thumbnails' : 'Đóng danh sách trang'}
          className={`w-7 h-7 rounded flex items-center justify-center cursor-pointer transition-colors ${
            isLight
              ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              : 'bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2.5 content-start">
        {Array.from({ length: numPages }, (_, idx) => (
          <ThumbnailCell
            key={idx + 1}
            pageNumber={idx + 1}
            isActive={idx === currentPage}
            isLight={isLight}
            renderThumbnail={renderThumbnail}
            onSelect={() => {
              onSelectPage(idx);
              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                onClose();
              }
            }}
          />
        ))}
      </div>
    </aside>
  );
};
