'use client';
/* eslint-disable @next/next/no-img-element -- previews operator-configured media URLs */

import React from 'react';
import { FileImage, Trash2 } from 'lucide-react';
import type { CmsSettingItem } from '@/features/system-settings/domain/model';
import { RichTextEditor } from '../static_pages/RichTextEditor';

interface SettingFieldControlProps {
  item: CmsSettingItem;
  value: string;
  disabled: boolean;
  placeholder?: string;
  onChange: (nextValue: string) => void;
  onOpenMediaPicker?: () => void;
}

export const SettingFieldControl: React.FC<SettingFieldControlProps> = ({
  item,
  value,
  disabled,
  placeholder,
  onChange,
  onOpenMediaPicker,
}) => {
  const effectivePlaceholder = placeholder ?? `Nhập ${item.label.toLowerCase()}...`;

  if (item.type === 'image') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <img
            src={value}
            alt={item.label}
            className="h-12 max-w-28 object-contain rounded-lg border border-slate-200 dark:border-slate-700 p-1 bg-white"
          />
        ) : null}

        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nhập đường dẫn ảnh hoặc chọn từ Thư viện Media..."
          className="flex-1 min-w-52 min-h-10 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500 disabled:opacity-60 font-mono"
        />

        {onOpenMediaPicker && (
          <button
            type="button"
            onClick={onOpenMediaPicker}
            disabled={disabled}
            className="px-3 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 dark:text-orange-300 font-bold text-xs rounded-xl border border-orange-200 dark:border-orange-900/50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 transition"
          >
            <FileImage className="w-4 h-4" />
            <span className="hidden sm:inline">Chọn Media</span>
          </button>
        )}

        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={disabled}
            title="Gỡ bỏ ảnh này"
            className="px-3 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 font-bold text-xs rounded-xl border border-red-200 dark:border-red-900/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 transition"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Xóa ảnh</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (item.type === 'html') {
    return (
      <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
        <RichTextEditor
          value={value}
          onChange={onChange}
          minHeight="150px"
          allowedEmbeds={[]}
        />
      </div>
    );
  }

  if (item.type === 'textarea') {
    return (
      <textarea
        rows={item.key === 'robots_txt' ? 6 : 3}
        value={value}
        maxLength={item.maxLength}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={effectivePlaceholder}
        className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500 disabled:opacity-60 resize-y leading-relaxed ${
          item.key === 'robots_txt' ? 'font-mono text-[11px]' : ''
        }`}
      />
    );
  }

  return (
    <input
      type={item.type === 'email' ? 'email' : item.type === 'url' ? 'url' : 'text'}
      value={value}
      maxLength={item.maxLength}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      placeholder={effectivePlaceholder}
      className="w-full min-h-10 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500 disabled:opacity-60"
    />
  );
};
