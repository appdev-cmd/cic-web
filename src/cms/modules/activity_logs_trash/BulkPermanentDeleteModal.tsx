'use client';

import React, { useState } from 'react';
import { Lock, Trash2, X } from 'lucide-react';
import type { TrashItemViewModel as TrashedItem } from '@/features/trash/types';
import { useDialogA11y } from './useDialogA11y';

interface BulkPermanentDeleteModalProps {
  isOpen: boolean;
  items: TrashedItem[];
  isMutating?: boolean;
  onClose: () => void;
  onConfirmBulkDelete: (ids: string[], reason: string) => void;
}

export const BulkPermanentDeleteModal: React.FC<BulkPermanentDeleteModalProps> = ({
  isOpen,
  items,
  isMutating = false,
  onClose,
  onConfirmBulkDelete,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const dialogRef = useDialogA11y(isOpen, onClose);

  if (!isOpen || items.length === 0) return null;

  const purgeableItems = items.filter((item) => item.supportsPurge && !item.isLegalHold);
  const blockedItems = items.filter((item) => !item.supportsPurge || item.isLegalHold);
  const isConfirmed =
    purgeableItems.length > 0 &&
    confirmText.trim().toUpperCase() === 'XÓA VĨNH VIỄN' &&
    deleteReason.trim().length >= 5;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isMutating) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="trash-bulk-purge-title"
        tabIndex={-1}
        className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl outline-none animate-in zoom-in-95 duration-200 dark:border-slate-800 dark:bg-slate-900 sm:max-h-[calc(100dvh-2rem)] sm:rounded-3xl sm:p-6"
      >
        {/* MODAL HEADER */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex min-w-0 items-start gap-3">
            <div className="shrink-0 rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h3 id="trash-bulk-purge-title" className="break-words text-base font-bold text-slate-900 dark:text-white">
                Xác nhận Xóa Vĩnh viễn Hàng loạt ({purgeableItems.length} mục)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Hành động này KHÔNG THỂ KHÔI PHỤC. Toàn bộ mục đủ điều kiện dưới đây sẽ bị tiêu hủy khỏi cơ sở dữ liệu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            aria-label="Đóng xác nhận xóa vĩnh viễn hàng loạt"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-slate-200 sm:size-9"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* TARGET ITEMS PREVIEW */}
        <div className="space-y-3 text-xs">
          <div className="space-y-2 rounded-2xl border border-red-500/20 bg-red-50/70 p-3.5 dark:bg-red-950/20">
            <div className="font-bold text-red-900 dark:text-red-200">
              Danh sách sẽ bị tiêu hủy vĩnh viễn ({purgeableItems.length}):
            </div>
            <ul className="max-h-36 space-y-1 overflow-y-auto pr-1 text-red-800 dark:text-red-300">
              {purgeableItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/60">
                  <span className="truncate font-medium">{item.title}</span>
                  <span className="shrink-0 rounded-md bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    {item.itemType}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {blockedItems.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Đã tự động loại trừ {blockedItems.length} mục không đủ điều kiện / Legal Hold.</span>
              </div>
            </div>
          )}

          {purgeableItems.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              Không có mục nào đủ điều kiện xóa vĩnh viễn trong danh sách đã chọn.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <label htmlFor="bulk-purge-reason" className="block font-bold text-slate-700 dark:text-slate-300">
                  Nhập lý do tiêu hủy vĩnh viễn (Audit Metadata Requirement):
                </label>
                <textarea
                  id="bulk-purge-reason"
                  rows={2}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="VD: Dọn dẹp bản ghi kiểm thử hoặc dữ liệu đã hết thời hạn lưu trữ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-base focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-800 sm:text-sm"
                />
                {deleteReason.length > 0 && deleteReason.trim().length < 5 && (
                  <p className="text-[11px] font-semibold text-red-600 dark:text-red-300">
                    Lý do phải có ít nhất 5 ký tự.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="bulk-purge-confirm" className="block font-bold text-slate-700 dark:text-slate-300">
                  Gõ chính xác cụm từ <span className="font-mono text-red-600">XÓA VĨNH VIỄN</span> để mở khóa:
                </label>
                <input
                  id="bulk-purge-confirm"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="XÓA VĨNH VIỄN"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-base focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-800 sm:text-sm"
                />
              </div>
            </>
          )}
        </div>

        {/* MODAL ACTIONS */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto"
          >
            Hủy bỏ
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isConfirmed) return;
              onConfirmBulkDelete(
                purgeableItems.map((item) => item.id),
                deleteReason.trim()
              );
            }}
            disabled={!isConfirmed || isMutating}
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-red-600/20 transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            <Trash2 className="h-4 w-4" />
            <span>{isMutating ? 'Đang tiêu hủy...' : `Tiêu hủy Vĩnh viễn (${purgeableItems.length})`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
