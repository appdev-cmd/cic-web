'use client';

import React from 'react';
import { Star } from 'lucide-react';

export interface CmsFormFeaturedPinCardProps {
  itemNoun: string;
  isFeatured: boolean;
  onToggleFeatured: (next: boolean) => void;
  otherFeaturedCount: number;
  maxSlots: number;
  roleDescription?: React.ReactNode;
  onOpenFeaturedModal?: () => void;
}

/**
 * Thẻ Ghim Nổi bật 1 chạm chuẩn robot-web dùng trong Sidebar của các Form CMS
 * (Sản phẩm, Tin tức, Sự kiện, Dịch vụ, Dự án).
 */
export function CmsFormFeaturedPinCard({
  itemNoun,
  isFeatured,
  onToggleFeatured,
  otherFeaturedCount,
  maxSlots,
  roleDescription,
  onOpenFeaturedModal,
}: CmsFormFeaturedPinCardProps): React.ReactElement {
  const currentFeaturedCount = Math.min(
    maxSlots,
    otherFeaturedCount + (isFeatured ? 1 : 0)
  );
  const isReplacingLastSlot = isFeatured && otherFeaturedCount >= maxSlots;

  return (
    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Ghim {itemNoun} Nổi bật
        </span>
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold border border-slate-200 dark:border-slate-700">
          {currentFeaturedCount} / {maxSlots} vị trí
        </span>
      </div>

      <button
        type="button"
        onClick={() => onToggleFeatured(!isFeatured)}
        className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap ${
          isFeatured
            ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
            : 'bg-slate-50/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-500'
        }`}
      >
        <span className="truncate">
          {isFeatured
            ? `★ Đang ghim ${itemNoun} Nổi bật`
            : `☆ Ghim ${itemNoun} lên Nổi bật`}
        </span>
        <span className="shrink-0">
          {isFeatured ? 'Bấm để gỡ' : 'Bật ghim'}
        </span>
      </button>

      {isReplacingLastSlot && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-2.5 py-1.5 leading-snug">
          Đã đủ {maxSlots}/{maxSlots} vị trí. Khi lưu xuất bản, {itemNoun} này sẽ được ghim vào vị trí ưu tiên và tự động đẩy vị trí cuối (#{maxSlots}) xuống nhóm Thường.
        </p>
      )}

      {roleDescription && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {roleDescription}
        </p>
      )}

      {onOpenFeaturedModal && (
        <button
          type="button"
          onClick={onOpenFeaturedModal}
          className="w-full h-8 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Star className="h-3.5 w-3.5 text-orange-600 fill-orange-600 shrink-0" />
          <span>Sắp xếp DS Nổi bật (#1 → #{maxSlots})</span>
        </button>
      )}
    </div>
  );
}
