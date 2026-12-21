'use client';

import type { MouseEvent, ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';

interface StudioSectionFrameProps {
  id: string;
  label: string;
  selected: boolean;
  isHero?: boolean;
  isHidden?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onSelect: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onToggleVisible?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  children: ReactNode;
}

const INTERACTIVE_SELECTOR =
  'button, input, textarea, select, label, [role="tab"], [data-studio-control="true"]';

export function StudioSectionFrame({
  id,
  label,
  selected,
  isHero = false,
  isHidden = false,
  canMoveUp = false,
  canMoveDown = false,
  onSelect,
  onMoveUp,
  onMoveDown,
  onToggleVisible,
  onDuplicate,
  onDelete,
  children,
}: StudioSectionFrameProps) {
  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const anchor = target.closest('a');
    if (anchor) {
      e.preventDefault();
    }
  };

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // Let users interact with internal tabs/controls without hijacking the click
    if (target.closest(INTERACTIVE_SELECTOR)) return;
    onSelect();
  };

  return (
    <div
      data-studio-section={id}
      onClickCapture={handleClickCapture}
      onClick={handleClick}
      className={`group/studio relative transition-shadow cursor-pointer ${
        selected
          ? 'ring-2 ring-inset ring-orange-600 z-20'
          : 'hover:ring-2 hover:ring-inset hover:ring-orange-400/80 hover:z-10'
      }`}
    >
      <div className={isHidden ? 'opacity-45 grayscale-[30%] transition-opacity' : undefined}>
        {children}
      </div>

      {/* Floating Light-Mode Toolbar (never dark/black) */}
      <div
        data-studio-control="true"
        className={`absolute top-3 right-3 z-30 flex flex-wrap items-center gap-1 rounded-[10px] border border-orange-200 bg-white/95 backdrop-blur-xs px-2 py-1.5 shadow-lg transition-opacity ${
          selected
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 group-hover/studio:opacity-100 focus-within:opacity-100 pointer-events-none group-hover/studio:pointer-events-auto focus-within:pointer-events-auto'
        }`}
      >
        <span className="px-2 py-0.5 rounded-[6px] bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold">
          {label}
        </span>

        {isHidden && (
          <span className="px-2 py-0.5 rounded-[6px] bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
            Đang ẩn ngoài web
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer"
        >
          <Edit3 size={12} />
          <span>{isHero ? 'Sửa Hero' : 'Sửa'}</span>
        </button>

        {!isHero && (
          <>
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={(e) => {
                e.stopPropagation();
                onMoveUp?.();
              }}
              title="Di chuyển lên"
              aria-label="Di chuyển lên"
              className="p-1 rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={(e) => {
                e.stopPropagation();
                onMoveDown?.();
              }}
              title="Di chuyển xuống"
              aria-label="Di chuyển xuống"
              className="p-1 rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
            >
              <ArrowDown size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleVisible?.();
              }}
              title={isHidden ? 'Hiện ngoài website' : 'Ẩn khỏi website'}
              aria-label={isHidden ? 'Hiện block' : 'Ẩn block'}
              className="p-1 rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate?.();
              }}
              title="Nhân bản block"
              aria-label="Nhân bản block"
              className="p-1 rounded-[6px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Copy size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.();
              }}
              title="Xóa block"
              aria-label="Xóa block"
              className="p-1 rounded-[6px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface StudioInsertDividerProps {
  alwaysVisible?: boolean;
  label?: string;
  onInsert: () => void;
}

export function StudioInsertDivider({
  alwaysVisible = false,
  label = 'Thêm Block tại đây',
  onInsert,
}: StudioInsertDividerProps) {
  return (
    <div
      data-studio-control="true"
      className={`relative z-20 flex items-center justify-center ${
        alwaysVisible
          ? 'py-5 bg-slate-50 border-y border-dashed border-orange-300'
          : 'h-0 group/insert'
      }`}
    >
      <div
        className={
          alwaysVisible
            ? 'flex items-center justify-center'
            : 'absolute inset-x-0 -top-4 h-8 flex items-center justify-center opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity'
        }
      >
        {!alwaysVisible && (
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-orange-400 pointer-events-none" />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInsert();
          }}
          className="relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-orange-300 bg-white hover:bg-orange-50 text-orange-700 text-[11px] font-bold shadow-sm cursor-pointer transition-colors"
        >
          <Plus size={12} />
          <span>{label}</span>
        </button>
      </div>
    </div>
  );
}
