'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Eye, Globe, Image as ImageIcon, Languages, Search } from 'lucide-react';
import type { CmsSettingItem, SettingsGroupId } from '@/features/system-settings/domain/model';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { GROUP_LABEL_MAP, TYPE_LABEL_MAP } from './settingsGroups';

type ScopeFilter = 'all' | 'global' | 'bilingual';

interface SettingsTableViewProps {
  settings: readonly CmsSettingItem[];
  draftVi: Record<string, string>;
  draftEn: Record<string, string>;
  modifiedViKeys: ReadonlySet<string>;
  modifiedEnKeys: ReadonlySet<string>;
  onLocateInEditor: (groupId: SettingsGroupId, settingKey: string) => void;
}

export const SettingsTableView: React.FC<SettingsTableViewProps> = ({
  settings,
  draftVi,
  draftEn,
  modifiedViKeys,
  modifiedEnKeys,
  onLocateInEditor,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const filteredItems = settings.filter((item) => {
    if (selectedGroupId !== 'all' && item.group !== selectedGroupId) return false;
    if (scopeFilter === 'global' && item.bilingual) return false;
    if (scopeFilter === 'bilingual' && !item.bilingual) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const paginatedItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
          <div className="relative flex items-center flex-1">
            <Search className="pointer-events-none absolute left-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên cài đặt, mã khóa hoặc mô tả..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={scopeFilter}
              onChange={(e) => {
                setScopeFilter(e.target.value as ScopeFilter);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Tất cả phạm vi ({settings.length})</option>
              <option value="global">Dùng chung VI &amp; EN</option>
              <option value="bilingual">Song ngữ VI / EN</option>
            </select>

            <select
              value={selectedGroupId}
              onChange={(e) => {
                setSelectedGroupId(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Tất cả nhóm cài đặt</option>
              {Object.entries(GROUP_LABEL_MAP).map(([gid, title]) => (
                <option key={gid} value={gid}>
                  {title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="cms-data-table text-left w-full text-xs">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-3">Tên cài đặt &amp; Mô tả</th>
                <th className="py-3 px-3 w-48 hidden md:table-cell">Nhóm &amp; Phạm vi</th>
                <th className="py-3 px-3 hidden sm:table-cell">Giá trị hiện tại</th>
                <th className="py-3 px-3 w-24 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {paginatedItems.map((item) => {
                const valVi = draftVi[item.key] ?? item.value;
                const valEn = draftEn[item.key] ?? item.valueEn;
                const isModified = modifiedViKeys.has(item.key) || (item.bilingual && modifiedEnKeys.has(item.key));

                return (
                  <tr key={item.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                        {item.type === 'image' && <ImageIcon className="w-3.5 h-3.5 text-orange-500" />}
                        <span>{item.label}</span>
                        {isModified && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-50 text-amber-700 font-bold border border-amber-200">
                            Chưa lưu
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {item.description}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium hidden md:table-cell">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-block px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold text-[11px]">
                            {GROUP_LABEL_MAP[item.group]}
                          </span>
                          {item.bilingual ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                              <Languages className="w-3 h-3" /> VI / EN
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                              <Globe className="w-3 h-3" /> Chung
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span className="text-slate-500">{TYPE_LABEL_MAP[item.type] || item.type}</span>
                          <span className="text-slate-300">•</span>
                          {item.publicReadable ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                              <Eye className="w-3 h-3" /> Công khai
                            </span>
                          ) : (
                            <span className="text-slate-400">Nội bộ</span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono break-all max-w-[280px] text-slate-700 dark:text-slate-200 hidden sm:table-cell">
                      {!item.bilingual ? (
                        <span className="line-clamp-2 text-[11px]">
                          {valVi || <span className="text-slate-400 italic">(Trống)</span>}
                        </span>
                      ) : (
                        <div className="space-y-1 text-[11px]">
                          <div className="line-clamp-1">
                            <span className="font-sans font-bold text-slate-500 mr-1">VI:</span>
                            {valVi || <span className="text-slate-400 italic">(Trống)</span>}
                          </div>
                          <div className="line-clamp-1">
                            <span className="font-sans font-bold text-blue-600 mr-1">EN:</span>
                            {valEn || <span className="text-slate-400 italic">(Dùng theo VI)</span>}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onLocateInEditor(item.group, item.key)}
                        className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-900/50 dark:hover:text-orange-200 font-bold rounded-xl border border-orange-200 dark:border-orange-900/50 inline-flex items-center gap-1 ml-auto cursor-pointer transition-all shrink-0"
                      >
                        <span>Sửa</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {paginatedItems.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-400">
                    Không tìm thấy thông số cài đặt nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <CmsPagination
          currentPage={currentPage}
          totalItems={filteredItems.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setCurrentPage(1);
          }}
          itemLabel="cài đặt"
        />
      </div>
    </div>
  );
};
