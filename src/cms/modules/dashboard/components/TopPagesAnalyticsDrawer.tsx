'use client';

import React, { useEffect } from 'react';
import { BarChart3, ExternalLink, Eye, Users, X } from 'lucide-react';
import type { CmsLocale } from '@/cms/data/CmsDataSource';
import type { DashboardOperationsMetrics } from '@/cms/types';

interface TopPagesAnalyticsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: DashboardOperationsMetrics;
  workspaceLocale: CmsLocale;
}

export const TopPagesAnalyticsDrawer: React.FC<TopPagesAnalyticsDrawerProps> = ({
  isOpen,
  onClose,
  metrics,
  workspaceLocale,
}) => {
  const isEn = workspaceLocale === 'en';

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatNumber = (num: number): string =>
    new Intl.NumberFormat(isEn ? 'en-US' : 'vi-VN').format(num);

  const pages = metrics.traffic.topViewedPages ?? [];
  const totalViews = metrics.traffic.current;
  const maxViews = Math.max(1, ...pages.map((p) => p.views));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Page Views Breakdown' : 'Chi tiết lượt xem trang'}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {isEn ? 'Page Views Breakdown' : 'Chi tiết lượt xem trang'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {metrics.timeFilter.label} ({metrics.timeFilter.fromDate} – {metrics.timeFilter.toDate})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label={isEn ? 'Close' : 'Đóng'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isEn ? 'Page views' : 'Lượt xem trang'}</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatNumber(totalViews)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Users className="w-3.5 h-3.5 text-orange-600" />
                <span>{isEn ? 'Unique visitors' : 'Khách duy nhất'}</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatNumber(metrics.traffic.uniqueVisitors ?? 0)}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/30 px-3.5 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
            {metrics.traffic.note}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isEn ? 'Most Viewed Public Pages' : 'Các trang được xem nhiều nhất'}
              </h3>
              <span className="text-[11px] text-slate-400">
                {pages.length} {isEn ? 'pages' : 'trang'}
              </span>
            </div>

            {pages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {isEn
                    ? 'No public page views recorded in this period yet.'
                    : 'Chưa ghi nhận lượt xem trang công khai nào trong kỳ này.'}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {isEn
                    ? 'Data updates automatically as visitors browse the public website.'
                    : 'Số liệu sẽ tự động cập nhật khi khách truy cập các trang công khai trên website.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {pages.map((item, idx) => {
                  const pct = totalViews > 0 ? Math.round((item.views / totalViews) * 100) : 0;
                  const barWidth = Math.max(8, Math.round((item.views / maxViews) * 100));
                  return (
                    <div
                      key={item.path}
                      className="px-3.5 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={item.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center gap-1.5 min-w-0 text-xs font-medium text-slate-800 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400"
                          title={item.path}
                        >
                          <span className="text-[10px] font-mono text-slate-400 w-4 shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="truncate font-mono">{item.path}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-orange-600" />
                        </a>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {formatNumber(item.views)}
                          </span>
                          <span className="text-[10px] text-slate-400 w-8 text-right">
                            {pct}%
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500/80 dark:bg-emerald-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            {isEn ? 'All-time article reads:' : 'Tích lũy đọc tin toàn thời gian:'}{' '}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
              {formatNumber(metrics.traffic.cumulativeHits)}
            </strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium cursor-pointer"
          >
            {isEn ? 'Close' : 'Đóng'}
          </button>
        </div>
      </div>
    </div>
  );
};
