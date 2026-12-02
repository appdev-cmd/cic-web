'use client';

import React, { useEffect, useRef, useState } from 'react';

interface OrderPositionBadgeProps {
  /** 1-based current rank displayed as #N */
  position: number;
  /** Total items in the list (for clamping & tooltip) */
  total: number;
  /** Visual variant matching Pinned vs Normal lists */
  tone: 'pinned-first' | 'pinned' | 'normal-first' | 'normal';
  disabled?: boolean;
  onJumpToPosition: (oneBasedPosition: number) => void;
}

const TONE_CLASS: Record<OrderPositionBadgeProps['tone'], string> = {
  'pinned-first':
    'bg-orange-600 text-white hover:bg-orange-700',
  pinned:
    'bg-orange-100 text-orange-800 hover:bg-orange-200 dark:bg-orange-950/60 dark:text-orange-300',
  'normal-first':
    'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800 hover:border-orange-400',
  normal:
    'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-orange-400 hover:text-orange-700',
};

/**
 * Clickable rank badge (#1, #12, ...) that switches to an inline numeric input
 * so editors can jump items directly across long lists without dragging multiple screens.
 */
export const OrderPositionBadge: React.FC<OrderPositionBadgeProps> = ({
  position,
  total,
  tone,
  disabled = false,
  onJumpToPosition,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(position));
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = () => {
    setIsEditing(false);
    const parsed = Number.parseInt(draft.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    const clamped = Math.min(total, Math.max(1, parsed));
    if (clamped !== position) {
      onJumpToPosition(clamped);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="number"
        min={1}
        max={Math.max(1, total)}
        value={draft}
        draggable={false}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            setIsEditing(false);
          }
        }}
        aria-label={`Nhập vị trí mới từ 1 đến ${total}`}
        className="w-14 h-6 px-1.5 rounded-md border border-orange-500 bg-white dark:bg-slate-900 text-center text-[11px] font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 shrink-0"
      />
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || total <= 1}
      draggable={false}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (disabled || total <= 1) return;
        setDraft(String(position));
        setIsEditing(true);
      }}
      title={
        total > 1 && !disabled
          ? `Vị trí #${position}/${total} — Bấm để nhập nhanh số thứ tự mới`
          : `Vị trí #${position}`
      }
      className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 transition-colors ${
        total > 1 && !disabled ? 'cursor-pointer' : 'cursor-default'
      } ${TONE_CLASS[tone]}`}
    >
      #{position}
    </button>
  );
};
