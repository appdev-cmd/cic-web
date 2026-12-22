'use client';

import React from 'react';
import { Download } from 'lucide-react';
import {
  formatPdfByteSize,
  type FlipbookChapterItem,
} from '@/features/flipbook/domain/flipbookContract';
import type { AppLocale } from '@/shared/i18n/config';

interface ProfileChapterSidebarProps {
  chapters: readonly FlipbookChapterItem[];
  activeChapterId: string | null;
  numPages: number;
  filename: string;
  fileSizeBytes: number;
  downloadUrl: string;
  locale: AppLocale;
  onSelectChapter: (page: number) => void;
}

export const ProfileChapterSidebar: React.FC<ProfileChapterSidebarProps> = ({
  chapters,
  activeChapterId,
  numPages,
  filename,
  fileSizeBytes,
  downloadUrl,
  locale,
  onSelectChapter,
}) => {
  const isEn = locale === 'en';
  const visibleChapters =
    numPages > 0 ? chapters.filter((ch) => ch.page <= numPages) : chapters;
  const formattedSize = formatPdfByteSize(fileSizeBytes);
  const metaLine = formattedSize ? `PDF · ${formattedSize}` : 'PDF';

  return (
    <>
      {/* Desktop sidebar */}
      <nav
        aria-label={isEn ? 'Profile chapters' : 'Mục lục hồ sơ năng lực'}
        className="hidden lg:flex lg:flex-col lg:w-[264px] shrink-0 border-r border-slate-200 bg-white"
      >
        <div className="h-11 px-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isEn ? 'Contents' : 'Mục lục'}
          </span>
          {numPages > 0 && (
            <span className="text-xs tabular-nums text-slate-400">
              {isEn ? `${numPages} pp.` : `${numPages} tr.`}
            </span>
          )}
        </div>

        <ul className="py-1.5 flex-1 overflow-y-auto divide-y divide-slate-100">
          {visibleChapters.map((chapter) => {
            const isActive = chapter.id === activeChapterId;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  onClick={() => onSelectChapter(chapter.page)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`w-full text-left px-4 py-2.5 flex items-baseline gap-2.5 border-l-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-orange-600 bg-orange-50/60 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`text-[11px] tabular-nums shrink-0 ${
                      isActive ? 'text-orange-600' : 'text-slate-400'
                    }`}
                  >
                    {chapter.number}
                  </span>
                  <span className="text-[13px] leading-snug flex-1 min-w-0">
                    {chapter.title}
                  </span>
                  <span className="text-[11px] tabular-nums text-slate-400 shrink-0">
                    {chapter.page}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-auto px-4 py-3.5 border-t border-slate-200 bg-slate-50/70 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="truncate" title={filename}>
              {filename}
            </span>
            <span className="shrink-0 tabular-nums text-[11px] text-slate-400">
              {metaLine}
            </span>
          </div>
          <a
            href={downloadUrl}
            download={filename}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 hover:border-orange-600 hover:text-orange-600 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isEn ? 'Download PDF' : 'Tải PDF'}</span>
          </a>
        </div>
      </nav>

      {/* Mobile / tablet compact horizontal chapter strip */}
      <nav
        aria-label={isEn ? 'Profile chapters' : 'Mục lục hồ sơ năng lực'}
        className="flex lg:hidden overflow-x-auto gap-1.5 px-3 py-2 border-b border-slate-200 bg-white"
      >
        {visibleChapters.map((chapter) => {
          const isActive = chapter.id === activeChapterId;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onSelectChapter(chapter.page)}
              aria-current={isActive ? 'location' : undefined}
              className={`shrink-0 px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer whitespace-nowrap border ${
                isActive
                  ? 'bg-orange-50 text-orange-700 font-semibold border-orange-200'
                  : 'text-slate-600 border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="tabular-nums text-[10px] mr-1 opacity-70">
                {chapter.number}
              </span>
              {chapter.title}
            </button>
          );
        })}
      </nav>
    </>
  );
};
