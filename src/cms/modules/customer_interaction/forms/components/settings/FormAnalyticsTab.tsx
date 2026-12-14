import React from 'react';
import { BarChart2, Calendar, Clock, ExternalLink, Inbox, MapPin } from 'lucide-react';
import { formatVietnamDateTimeParts } from '@/shared/lib/vietnam-time';
import { FormItem } from '../../types';

interface FormAnalyticsTabProps {
  form: FormItem | null;
}

function formatLastSubmitted(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có lượt gửi';
  const parts = formatVietnamDateTimeParts(iso);
  if (!parts) return 'Chưa có lượt gửi';
  return `${parts.time} · ${parts.date}`;
}

export const FormAnalyticsTab: React.FC<FormAnalyticsTabProps> = ({ form }) => {
  const submissions = form?.stats?.submissions ?? 0;
  const submissions7d = form?.stats?.submissions7d ?? 0;
  const submissions30d = form?.stats?.submissions30d ?? 0;
  const lastSubmittedLabel = formatLastSubmitted(form?.stats?.lastSubmittedAt);
  const usedByPages = form?.usedByPages ?? [];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs max-w-4xl space-y-6">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-orange-600 dark:text-orange-400" />
          Thống kê gửi biểu mẫu & Vị trí nhúng thực tế
        </h2>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Dữ liệu tổng hợp trực tiếp từ DB
        </span>
      </div>

      {/* 4 KPI Cards from real PostgreSQL submission counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Inbox className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
            Tổng lượt gửi
          </span>
          <span className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 block tabular-nums">
            {submissions.toLocaleString('vi-VN')}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            7 ngày qua
          </span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white block tabular-nums">
            {submissions7d.toLocaleString('vi-VN')}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            30 ngày qua
          </span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white block tabular-nums">
            {submissions30d.toLocaleString('vi-VN')}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            Lần gửi gần nhất
          </span>
          <span className="text-sm font-bold text-slate-900 dark:text-white block pt-1">
            {lastSubmittedLabel}
          </span>
        </div>
      </div>

      {/* Real Placements / Usage Locations */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
            Vị trí nhúng trên website
          </h3>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800">
            {usedByPages.length} vị trí
          </span>
        </div>

        {usedByPages.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/40 dark:bg-slate-800/30">
            {usedByPages.map((loc) => (
              <div
                key={`${loc.pageId}|${loc.pagePath}|${loc.placementKey}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {loc.pageTitle}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 font-mono text-[11px] truncate">
                    {loc.placementKey}
                  </p>
                </div>
                <a
                  href={loc.pagePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:text-orange-400 font-medium shrink-0 transition-colors"
                >
                  <span>{loc.pagePath}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-500 dark:text-slate-400 text-center">
            Biểu mẫu này chưa được nhúng trực tiếp vào trang nội dung hoặc nút CTA nào.
          </div>
        )}
      </div>
    </div>
  );
};
