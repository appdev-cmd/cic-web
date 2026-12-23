'use client';

import React, { useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import { type ServiceLandingBlockType } from '@/features/services/domain/serviceLandingContract';
import { SERVICE_BLOCK_META } from '@/features/services/domain/serviceLandingDefaults';

interface ServiceAddBlockPopoverProps {
  open: boolean;
  insertIndex: number | null;
  totalBlocks: number;
  onClose: () => void;
  onPick: (type: ServiceLandingBlockType) => void;
}

export function ServiceAddBlockPopover({
  open,
  insertIndex,
  totalBlocks,
  onClose,
  onPick,
}: ServiceAddBlockPopoverProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const positionText =
    insertIndex === null || insertIndex >= totalBlocks
      ? 'cuối trang'
      : `vị trí #${insertIndex + 1}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn loại Block mới"
      className="fixed inset-0 z-[78] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-[12px] border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus size={16} className="text-orange-600" />
              <span>Chèn Block mới vào {positionText}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn 1 mẫu block — hệ thống sẽ chèn ngay vào trang và mở bảng chỉnh sửa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[70vh] overflow-y-auto">
          {(Object.keys(SERVICE_BLOCK_META) as ServiceLandingBlockType[]).map((type) => {
            const meta = SERVICE_BLOCK_META[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => onPick(type)}
                className="p-3.5 rounded-[10px] border border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50/60 text-left cursor-pointer transition-colors"
              >
                <span className="block text-xs font-bold text-slate-900">{meta.labelVi}</span>
                <span className="block text-[11px] text-slate-500 mt-1 leading-snug">
                  {meta.descVi}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
