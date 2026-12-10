'use client';

import React from 'react';
import { Download, FileText } from 'lucide-react';
import type { PublicNewsItem } from '../../types';
import { useI18n } from '@/shared/i18n';
import { MOTION_DURATION, RevealItem } from '@shared/motion';

interface ShareholderDocumentListProps {
  items: PublicNewsItem[];
  onDownloadAttachment: (e: React.MouseEvent, item: PublicNewsItem) => void;
  pdfDownloadedId: string | null;
  downloadProgress: number;
}

export function ShareholderDocumentList({
  items,
  onDownloadAttachment,
  pdfDownloadedId,
  downloadProgress,
}: ShareholderDocumentListProps) {
  const { locale } = useI18n();

  return (
    <div className="space-y-3">
      {items.map((news, idx) => (
        <RevealItem
          key={news.id}
          index={idx}
          columns={6}
          step={0.05}
          maxDelay={0.25}
          variant="up"
          distance="sm"
          duration={MOTION_DURATION.card}
          className="group bg-white p-5 rounded-[12px] border border-slate-200 hover:border-orange-500/40 hover:shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-[10px] bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
              <FileText size={24} className="text-red-600" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 bg-orange-100 text-[#FC5115] text-[10px] font-bold rounded">
                  {news.docType || (locale === 'en' ? 'Document' : 'Tài liệu')}
                </span>
                <span className="text-xs text-slate-400">
                  {locale === 'en' ? `Year ${news.year || '2026'}` : `Năm ${news.year || '2026'}`}
                </span>
                <span className="text-xs text-slate-300">•</span>
                <span className="text-xs text-slate-500">{news.date}</span>
              </div>

              <h4 className="text-base font-bold text-slate-900 leading-snug">
                {news.title}
              </h4>

              {news.shortDesc && (
                <p className="text-xs text-slate-500 line-clamp-2">
                  {news.shortDesc}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
            {news.pdfUrl ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => onDownloadAttachment(e, news)}
                  className="px-4 py-2 bg-[#FC5115] hover:bg-orange-600 text-white text-xs font-bold rounded-[8px] transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
                >
                  <Download size={14} />
                  <span>
                    {locale === 'en'
                      ? (news.pdfSize ? `Download (${news.pdfSize})` : 'Download')
                      : (news.pdfSize ? `Tải xuống (${news.pdfSize})` : 'Tải xuống')}
                  </span>
                </button>
                {pdfDownloadedId === news.id && (
                  <div className="absolute -bottom-2 left-0 right-0 h-1 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FC5115] transition-all duration-150"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <span className="px-3.5 py-2 bg-slate-100 text-slate-400 text-xs font-semibold rounded-[8px] select-none">
                {locale === 'en' ? 'No file attached' : 'Chưa có file tải'}
              </span>
            )}
          </div>
        </RevealItem>
      ))}
    </div>
  );
}
