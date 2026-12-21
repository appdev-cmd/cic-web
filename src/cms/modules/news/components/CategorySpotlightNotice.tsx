'use client';

import React from 'react';
import { FileText, Info, Star } from 'lucide-react';
import { comparePinnedHotNews } from '@/features/news/domain/newsSpotlight';
import type { NewsArticle } from '../types';

export interface CategorySpotlightNoticeProps {
  categoryName: string;
  isShareholder: boolean;
  publishedArticles: NewsArticle[];
  featuredRankById: Map<string, number>;
  canEdit: boolean;
  onOpenFeaturedModal: (quickPinArticleId?: string | null) => void;
}

/**
 * Light-Mode-compliant inline banner in CMS NewsManager describing how the currently
 * filtered category participates in the persistent Hero Spotlight & featured grid on /news.
 */
export const CategorySpotlightNotice: React.FC<CategorySpotlightNoticeProps> = ({
  categoryName,
  isShareholder,
  publishedArticles,
  featuredRankById,
  canEdit,
  onOpenFeaturedModal,
}) => {
  if (isShareholder) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <p className="leading-snug">
            Chuyên mục <strong>{categoryName}</strong> hiển thị dạng bảng tài liệu PDF ngoài website, không ghim Tin nổi bật.
          </p>
        </div>
      </div>
    );
  }

  const pinnedInCategory = publishedArticles
    .filter((a) => a.is_hot && featuredRankById.has(a.id))
    .sort((a, b) =>
      comparePinnedHotNews(
        { id: a.id, ordering: a.ordering, rawDate: a.start_time || a.created_time },
        { id: b.id, ordering: b.ordering, rawDate: b.start_time || b.created_time }
      )
    );

  if (pinnedInCategory.length > 0) {
    const topArticle = pinnedInCategory[0];
    const rank = featuredRankById.get(topArticle.id);
    const isGlobalSpotlight = rank === 1;

    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-orange-200/90 bg-orange-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:border-orange-900/50 dark:bg-orange-950/25 dark:text-slate-200">
        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
          <Star className="h-4 w-4 shrink-0 text-orange-600 fill-orange-500 mt-0.5 sm:mt-0" />
          <p className="leading-snug min-w-0">
            <span>Chuyên mục </span>
            <strong>{categoryName}</strong>
            <span> đang có </span>
            <strong>{pinnedInCategory.length}</strong>
            <span> bài trong Top 6 Nổi bật — cao nhất: </span>
            <span className="font-semibold text-slate-900 dark:text-white">&ldquo;{topArticle.title}&rdquo;</span>
            {rank !== undefined && (
              <span className="ml-1.5 inline-flex items-center rounded-md border border-orange-200 bg-white px-1.5 py-0.5 text-[11px] font-bold text-orange-700 dark:border-orange-800/70 dark:bg-orange-950/60 dark:text-orange-300">
                #{rank} {isGlobalSpotlight ? '(Tâm điểm đầu /news)' : '(Trang chủ & Ưu tiên)'}
              </span>
            )}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => onOpenFeaturedModal(topArticle.id)}
            className="shrink-0 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-700 transition-colors hover:bg-orange-100/70 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/40 cursor-pointer"
          >
            Sắp xếp
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/60 px-3.5 py-2.5 text-xs text-slate-700 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-slate-200">
      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
        <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5 sm:mt-0" />
        <p className="leading-snug min-w-0">
          Chuyên mục <strong>{categoryName}</strong> hiện hiển thị theo bài mới nhất; bạn có thể ghim bài vào Top 6 Nổi bật để đưa lên khối Tin Tâm điểm đầu trang <code>/news</code> &amp; Trang chủ.
        </p>
      </div>
      {canEdit && (
        <button
          type="button"
          onClick={() => onOpenFeaturedModal(publishedArticles[0]?.id ?? null)}
          className="shrink-0 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-700 transition-colors hover:bg-orange-50 dark:border-orange-800 dark:bg-slate-800 dark:text-orange-300 dark:hover:bg-slate-700 cursor-pointer"
        >
          Ghim bài nổi bật
        </button>
      )}
    </div>
  );
};
