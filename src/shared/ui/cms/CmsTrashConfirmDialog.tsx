'use client';

import React, { useEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';
import { CmsButton, CmsIconButton } from './CmsButton';

export interface CmsTrashConfirmItem {
  id?: string | number;
  label: string;
  sublabel?: string;
}

interface CmsTrashConfirmDialogProps {
  open: boolean;
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  entityLabel?: string;
  itemName?: string;
  itemSublabel?: string;
  items?: CmsTrashConfirmItem[];
  note?: string;
  confirmLabel?: string;
  confirmIcon?: React.ReactNode;
  loadingText?: string;
  cancelLabel?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const MAX_PREVIEW_ITEMS = 6;

export function CmsTrashConfirmDialog({
  open,
  icon,
  title,
  description,
  entityLabel = 'mục',
  itemName,
  itemSublabel,
  items,
  note,
  confirmLabel = 'Chuyển vào Thùng rác',
  confirmIcon,
  loadingText = 'Đang chuyển...',
  cancelLabel = 'Hủy',
  busy = false,
  onClose,
  onConfirm,
}: CmsTrashConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKeyDown); };
  }, [busy, onClose, open]);

  if (!open) return null;

  const entity = entityLabel.trim() || 'mục';
  const resolvedItems: CmsTrashConfirmItem[] =
    items && items.length > 0
      ? items.map((item, idx) => ({
          id: item.id ?? idx,
          label: item.label?.trim() || `${entity} #${idx + 1}`,
          sublabel: item.sublabel?.trim() || undefined,
        }))
      : itemName?.trim()
      ? [{ label: itemName.trim(), sublabel: itemSublabel?.trim() || undefined }]
      : [];

  const isMultiple = resolvedItems.length > 1;
  const computedTitle =
    title ?? (isMultiple ? `Chuyển ${resolvedItems.length} ${entity} vào Thùng rác` : `Chuyển ${entity} vào Thùng rác`);
  const computedDescription =
    description ??
    (isMultiple
      ? `Bạn có chắc chắn muốn chuyển ${resolvedItems.length} ${entity} đã chọn vào Thùng rác không?`
      : `Bạn có chắc chắn muốn chuyển ${entity} này vào Thùng rác không?`);
  const computedNote =
    note ??
    (isMultiple
      ? 'Các mục này sẽ được lưu trong Thùng rác và có thể khôi phục bất kỳ lúc nào khi cần.'
      : 'Mục này sẽ được lưu trong Thùng rác và có thể khôi phục bất kỳ lúc nào khi cần.');

  const visibleItems = resolvedItems.slice(0, MAX_PREVIEW_ITEMS);
  const remainingCount = Math.max(0, resolvedItems.length - visibleItems.length);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-xs" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby="cms-trash-confirm-title" aria-describedby="cms-trash-confirm-description" tabIndex={-1} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none dark:border-slate-800 dark:bg-slate-900">
        <header className="flex items-start gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300">{icon ?? <Trash2 className="size-5" />}</span>
          <div className="min-w-0 flex-1"><h2 id="cms-trash-confirm-title" className="text-base font-bold text-slate-950 dark:text-white">{computedTitle}</h2><p id="cms-trash-confirm-description" className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{computedDescription}</p></div>
          <CmsIconButton aria-label="Đóng xác nhận xóa" icon={<X />} onClick={onClose} disabled={busy} />
        </header>
        <div className="p-4">
          {resolvedItems.length === 1 && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700/80 dark:bg-slate-800/70">
              <p className="break-words text-sm font-bold text-slate-900 dark:text-white">
                {resolvedItems[0].label}
              </p>
              {resolvedItems[0].sublabel && (
                <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                  {resolvedItems[0].sublabel}
                </p>
              )}
            </div>
          )}
          {resolvedItems.length > 1 && (
            <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-800/70">
              {visibleItems.map((item, idx) => (
                <div key={item.id ?? idx} className="flex items-start gap-2 text-xs">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {item.label}
                    </p>
                    {item.sublabel && (
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {item.sublabel}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {remainingCount > 0 && (
                <p className="pt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  … và {remainingCount} {entity} khác
                </p>
              )}
            </div>
          )}
          <p className={`${resolvedItems.length > 0 ? 'mt-3 ' : ''}text-xs leading-5 text-slate-500 dark:text-slate-400`}>
            {computedNote}
          </p>
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <CmsButton onClick={onClose} disabled={busy}>{cancelLabel}</CmsButton>
          <CmsButton variant="danger" leadingIcon={confirmIcon ?? <Trash2 />} onClick={onConfirm} loading={busy} loadingText={loadingText}>{confirmLabel}</CmsButton>
        </footer>
      </div>
    </div>
  );
}
