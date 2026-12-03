'use client';

import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck,
  Globe,
  Languages,
  Layers,
  Sliders,
  Table as TableIcon,
} from 'lucide-react';
import type { CmsSettingsData, SettingsGroupId } from '@/features/system-settings/domain/model';
import { SETTINGS_GROUPS } from './settingsGroups';

interface OverviewTabProps {
  websiteData: CmsSettingsData;
  onGoToGroup: (groupId: SettingsGroupId) => void;
  onGoToBranches: () => void;
  onGoToTable: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  websiteData,
  onGoToGroup,
  onGoToBranches,
  onGoToTable,
}) => {
  const settings = websiteData.settings;
  const globalItems = settings.filter((item) => !item.bilingual);
  const bilingualItems = settings.filter((item) => item.bilingual);
  const totalSlots = globalItems.length + bilingualItems.length * 2;
  const filledSlots =
    globalItems.filter((s) => s.value.trim().length > 0).length +
    bilingualItems.reduce(
      (sum, s) => sum + (s.value.trim().length > 0 ? 1 : 0) + (s.valueEn.trim().length > 0 ? 1 : 0),
      0,
    );
  const completionRate = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 100;
  const totalBranches = websiteData.branches.vi.length + websiteData.branches.en.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* KPI SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Website hợp nhất</div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              VI &amp; EN
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {websiteData.domain}
            </div>
          </div>
          <span className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Globe className="w-6 h-6" />
          </span>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Cấu trúc thông số</div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {settings.length} <span className="text-xs font-normal text-slate-400">mục</span>
            </div>
            <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold mt-1 flex items-center gap-1">
              <Languages className="w-3.5 h-3.5" /> {globalItems.length} dùng chung · {bilingualItems.length} song ngữ
            </div>
          </div>
          <span className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Sliders className="w-6 h-6" />
          </span>
        </div>

        <button
          type="button"
          onClick={onGoToBranches}
          className="text-left p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 rounded-2xl shadow-xs flex items-center justify-between cursor-pointer transition"
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Trụ sở &amp; Chi nhánh</div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {totalBranches} <span className="text-xs font-normal text-slate-400">bản ghi</span>
            </div>
            <div className="text-[11px] text-orange-600 dark:text-orange-400 font-semibold mt-1 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> {websiteData.branches.vi.length} VI · {websiteData.branches.en.length} EN
            </div>
          </div>
          <span className="p-3 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-xl">
            <Building2 className="w-6 h-6" />
          </span>
        </button>

        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Độ hoàn thiện</div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {completionRate}%
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {filledSlots} / {totalSlots} trường đã điền
            </div>
          </div>
          <span className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <FileCheck className="w-6 h-6" />
          </span>
        </div>
      </div>

      {/* GROUP SHORTCUT CARDS */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-orange-500" />
              <span>Các nhóm cấu hình Website CIC</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chọn nhanh nhóm cấu hình để cập nhật. Các thông số kỹ thuật/thương hiệu chung chỉ cần sửa 1 lần.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToTable}
            className="self-start sm:self-auto px-3.5 py-2 text-xs font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 rounded-xl border border-orange-200 dark:border-orange-900/50 flex items-center gap-1.5 transition cursor-pointer"
          >
            <TableIcon className="w-4 h-4" />
            <span>Xem bảng danh sách chi tiết</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SETTINGS_GROUPS.map((group) => {
            const items = settings.filter((item) => item.group === group.id);
            const bilingualCount = items.filter((item) => item.bilingual).length;
            const globalCount = items.length - bilingualCount;
            const filledCount = items.filter((item) => item.value.trim().length > 0).length;

            return (
              <div
                key={group.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-orange-300 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">{group.title}</h4>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                      {filledCount}/{items.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {group.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    {globalCount > 0 ? `${globalCount} dùng chung` : ''}
                    {globalCount > 0 && bilingualCount > 0 ? ' · ' : ''}
                    {bilingualCount > 0 ? `${bilingualCount} song ngữ` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onGoToGroup(group.id)}
                    className="inline-flex items-center gap-1 font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    <span>Chỉnh sửa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
