'use client';

import React from 'react';
import { Globe, Languages } from 'lucide-react';
import type { CmsSettingItem } from '@/features/system-settings/domain/model';
import { SettingFieldControl } from './SettingFieldControl';

interface SettingFieldCardProps {
  item: CmsSettingItem;
  valueVi: string;
  valueEn: string;
  isModifiedVi: boolean;
  isModifiedEn: boolean;
  disabled: boolean;
  onChangeVi: (nextValue: string) => void;
  onChangeEn: (nextValue: string) => void;
  onOpenMediaPicker: () => void;
}

export const SettingFieldCard: React.FC<SettingFieldCardProps> = ({
  item,
  valueVi,
  valueEn,
  isModifiedVi,
  isModifiedEn,
  disabled,
  onChangeVi,
  onChangeEn,
  onOpenMediaPicker,
}) => {
  const isModified = isModifiedVi || (item.bilingual && isModifiedEn);

  return (
    <div
      id={`setting-card-${item.key}`}
      className={`p-4 rounded-xl border transition-all space-y-3 ${
        isModified
          ? 'border-amber-400/80 bg-amber-50/20 dark:bg-amber-950/10'
          : 'border-slate-200/80 dark:border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-bold text-slate-900 dark:text-white">
            {item.label}
          </label>
          {item.bilingual ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
              <Languages className="w-3 h-3" />
              Song ngữ VI / EN
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Globe className="w-3 h-3" />
              Dùng chung VI &amp; EN
            </span>
          )}
          {isModified && (
            <span className="rounded px-2 py-0.5 text-[10px] font-bold border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
              Chưa lưu
            </span>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {item.description}
      </p>

      {/* Inputs */}
      {!item.bilingual ? (
        <div className="pt-1">
          <SettingFieldControl
            item={item}
            value={valueVi}
            disabled={disabled}
            onChange={onChangeVi}
            onOpenMediaPicker={item.type === 'image' ? onOpenMediaPicker : undefined}
          />
        </div>
      ) : (
        <div className={`pt-1 grid gap-3 ${item.type === 'html' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span>Tiếng Việt (VI)</span>
              {isModifiedVi && <span className="text-amber-600 dark:text-amber-400">• Đã sửa</span>}
            </div>
            <SettingFieldControl
              item={item}
              value={valueVi}
              disabled={disabled}
              placeholder={`Nhập ${item.label.toLowerCase()} (Tiếng Việt)...`}
              onChange={onChangeVi}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span>English (EN)</span>
              {isModifiedEn && <span className="text-amber-600 dark:text-amber-400">• Đã sửa</span>}
            </div>
            <SettingFieldControl
              item={item}
              value={valueEn}
              disabled={disabled}
              placeholder={`Nhập ${item.label.toLowerCase()} (Tiếng Anh)...`}
              onChange={onChangeEn}
            />
          </div>
        </div>
      )}
    </div>
  );
};
