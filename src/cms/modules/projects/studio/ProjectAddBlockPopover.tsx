'use client';

import React, { useEffect } from 'react';
import {
  Box,
  CheckSquare,
  FileText,
  Images,
  ListOrdered,
  SplitSquareHorizontal,
  X,
} from 'lucide-react';
import {
  PROJECT_BLOCK_META,
  PROJECT_BLOCK_TYPES,
  type ProjectBlockType,
} from '@/features/projects/domain/projectLayoutContract';

interface ProjectAddBlockPopoverProps {
  open: boolean;
  onClose: () => void;
  onPick: (type: ProjectBlockType) => void;
}

const BLOCK_ICONS: Record<ProjectBlockType, React.ReactNode> = {
  overview: <FileText size={18} />,
  timeline: <ListOrdered size={18} />,
  model_timeline: <Box size={18} />,
  checklist: <CheckSquare size={18} />,
  results_split: <SplitSquareHorizontal size={18} />,
  gallery: <Images size={18} />,
};

export function ProjectAddBlockPopover({
  open,
  onClose,
  onPick,
}: ProjectAddBlockPopoverProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn loại Block dự án"
      className="fixed inset-0 z-[85] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Thêm Block mới</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn 1 trong 6 loại khối để chèn trực tiếp vào trang dự án.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PROJECT_BLOCK_TYPES.map((type) => {
            const meta = PROJECT_BLOCK_META[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  onPick(type);
                  onClose();
                }}
                className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-orange-400 hover:bg-orange-50/40 transition-colors flex items-start gap-3 cursor-pointer group"
              >
                <span className="size-9 rounded-lg bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center shrink-0 group-hover:bg-orange-600 group-hover:text-white group-hover:border-orange-600 transition-colors">
                  {BLOCK_ICONS[type]}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 group-hover:text-orange-700">
                    {meta.labelVi}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {meta.descVi}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
