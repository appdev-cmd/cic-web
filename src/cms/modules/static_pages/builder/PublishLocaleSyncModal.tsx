'use client';

import React, { useEffect, useState } from 'react';
import { Globe, RefreshCw, X } from 'lucide-react';

interface PublishLocaleSyncModalProps {
  open: boolean;
  pageName: string;
  isPublishing: boolean;
  onCancel: () => void;
  onConfirm: (syncToEn: boolean) => void;
}

/**
 * Confirmation modal shown when publishing a Vietnamese non-legal page that has
 * an English counterpart, allowing editors to sync media and layout structure safely.
 */
export const PublishLocaleSyncModal: React.FC<PublishLocaleSyncModalProps> = ({
  open,
  pageName,
  isPublishing,
  onCancel,
  onConfirm,
}) => {
  const [syncToEn, setSyncToEn] = useState(true);

  useEffect(() => {
    if (open) {
      setSyncToEn(true);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onClick={() => !isPublishing && onCancel()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Xuất bản &amp; Đồng bộ bản Tiếng Anh
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Xác nhận xuất bản trang <strong>{pageName} (VI)</strong> ra Website công khai.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isPublishing}
            onClick={onCancel}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 transition hover:bg-orange-50 dark:border-orange-900/50 dark:bg-orange-950/20 dark:hover:bg-orange-950/40">
          <input
            type="checkbox"
            checked={syncToEn}
            disabled={isPublishing}
            onChange={(e) => setSyncToEn(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-orange-300 accent-orange-600 cursor-pointer"
          />
          <div className="space-y-1.5 text-xs">
            <span className="block font-bold text-slate-800 dark:text-slate-100">
              Đồng bộ ảnh, bố cục &amp; nguồn dữ liệu sang bản EN (giữ nguyên toàn bộ chữ tiếng Anh)
            </span>
            <ul className="space-y-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              <li>• Ảnh banner, thứ tự khu vực, ẩn/hiện &amp; nguồn dữ liệu sẽ tự cập nhật sang bản EN.</li>
              <li>• Toàn bộ tiêu đề, mô tả &amp; SEO tiếng Anh hiện có được giữ nguyên 100%.</li>
              <li>• Nếu có slide hoặc mục mới chưa dịch, hệ thống chỉ lưu vào <strong>Bản nháp EN</strong> để tránh lộ tiếng Việt lên <code>/en</code>.</li>
            </ul>
          </div>
        </label>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={isPublishing}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isPublishing}
            onClick={() => onConfirm(syncToEn)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60 cursor-pointer"
          >
            {isPublishing && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
            <span>{isPublishing ? 'Đang xuất bản...' : 'Xuất bản ngay'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
