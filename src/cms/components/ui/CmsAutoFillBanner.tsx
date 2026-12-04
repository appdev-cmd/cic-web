import React from 'react';
import { Check, RotateCcw, Sparkles, X } from 'lucide-react';

export interface CmsAutoFillBannerProps {
  message?: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export const CmsAutoFillBanner: React.FC<CmsAutoFillBannerProps> = ({
  message = 'Tự động điền đã điền dữ liệu gợi ý. Bạn có thể hoàn tác hoặc đóng thông báo sau khi kiểm tra:',
  onUndo,
  onDismiss,
}) => {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs shadow-xs dark:border-amber-800 dark:bg-amber-950/50"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span className="font-semibold text-amber-950 dark:text-amber-100">{message}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-800 shadow-2xs transition-colors hover:bg-amber-100/60 dark:border-amber-800 dark:bg-slate-800 dark:text-amber-200 dark:hover:bg-amber-900/40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Hoàn tác về ban đầu</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Đã kiểm tra</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo tự động điền"
          title="Đóng thông báo"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent text-amber-800 transition-colors hover:border-amber-200 hover:bg-white dark:text-amber-200 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
