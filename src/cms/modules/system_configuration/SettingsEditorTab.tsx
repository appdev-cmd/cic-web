'use client';

import React, { useEffect, useState } from 'react';
import { Building2, ExternalLink, Globe, LockKeyhole, Save, Search } from 'lucide-react';
import type { CmsSettingItem, SettingsGroupId } from '@/features/system-settings/domain/model';
import { CmsButton } from '../../components/ui/CmsButton';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import { SETTINGS_GROUPS } from './settingsGroups';
import { SettingFieldCard } from './SettingFieldCard';

interface SettingsEditorTabProps {
  siteName: string;
  domain: string;
  settings: readonly CmsSettingItem[];
  draftVi: Record<string, string>;
  draftEn: Record<string, string>;
  modifiedViKeys: ReadonlySet<string>;
  modifiedEnKeys: ReadonlySet<string>;
  totalChangesCount: number;
  branchCountVi: number;
  branchCountEn: number;
  selectedGroupId: SettingsGroupId;
  onSelectGroup: (groupId: SettingsGroupId) => void;
  onChangeVi: (key: string, value: string) => void;
  onChangeEn: (key: string, value: string) => void;
  onSave: () => void;
  onReset: () => void;
  onGoToBranches: () => void;
  canManageIntegrations?: boolean;
  onGoToIntegrations?: () => void;
  pending: boolean;
  canEdit: boolean;
}

export const SettingsEditorTab: React.FC<SettingsEditorTabProps> = ({
  siteName,
  domain,
  settings,
  draftVi,
  draftEn,
  modifiedViKeys,
  modifiedEnKeys,
  totalChangesCount,
  branchCountVi,
  branchCountEn,
  selectedGroupId,
  onSelectGroup,
  onChangeVi,
  onChangeEn,
  onSave,
  onReset,
  onGoToBranches,
  canManageIntegrations,
  onGoToIntegrations,
  pending,
  canEdit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [mediaPickerKey, setMediaPickerKey] = useState<string | null>(null);

  useEffect(() => {
    setSearchTerm('');
  }, [selectedGroupId]);

  const filteredItems = settings.filter((item) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }
    return item.group === selectedGroupId;
  });

  const activeGroup = SETTINGS_GROUPS.find((g) => g.id === selectedGroupId) ?? SETTINGS_GROUPS[0];
  const safeDomainUrl = domain.startsWith('http') ? domain : `https://${domain}`;
  const isItemModified = (item: CmsSettingItem) =>
    modifiedViKeys.has(item.key) || (item.bilingual && modifiedEnKeys.has(item.key));

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* ACTION BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="p-2.5 bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 rounded-xl border border-orange-200/60 dark:border-orange-900/40 shrink-0">
            <Globe className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{siteName}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cấu hình dùng chung tự đồng bộ cho cả Tiếng Việt &amp; English; chỉ 8 mục cần dịch mới tách VI / EN.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {totalChangesCount > 0 && (
            <>
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50">
                {totalChangesCount} thay đổi chưa lưu
              </span>
              <CmsButton
                type="button"
                size="sm"
                variant="secondary"
                disabled={pending}
                onClick={onReset}
              >
                Hủy thay đổi
              </CmsButton>
            </>
          )}

          <CmsButton
            type="button"
            size="sm"
            variant="primary"
            disabled={!canEdit || totalChangesCount === 0}
            loading={pending}
            loadingText="Đang lưu..."
            leadingIcon={<Save className="w-4 h-4" />}
            onClick={onSave}
          >
            Lưu thay đổi{totalChangesCount > 0 ? ` (${totalChangesCount})` : ''}
          </CmsButton>
        </div>
      </div>

      {/* 3-COLUMN EDITOR GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT GROUP NAV */}
        <div className="lg:col-span-3 space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 shadow-xs space-y-2">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm kiếm cài đặt..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="space-y-1">
              {SETTINGS_GROUPS.map((group) => {
                const isActive = !searchTerm && selectedGroupId === group.id;
                const groupItems = settings.filter((i) => i.group === group.id);
                const changedCount = groupItems.filter(isItemModified).length;

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      onSelectGroup(group.id);
                    }}
                    className={`w-full p-2.5 rounded-xl text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer border ${
                      isActive
                        ? 'bg-orange-50/70 dark:bg-slate-800 text-orange-700 dark:text-orange-400 font-bold border-orange-300/80 shadow-xs border-l-4 border-l-orange-500'
                        : 'bg-transparent text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-orange-600'
                    }`}
                  >
                    <span className="truncate pr-2">{group.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {changedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500 text-white">
                          +{changedCount}
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          isActive
                            ? 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {groupItems.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* CENTER FIELD LIST */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {searchTerm.trim() ? `Kết quả tìm kiếm (${filteredItems.length})` : activeGroup.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {searchTerm.trim()
                  ? `Đang lọc theo từ khóa "${searchTerm.trim()}".`
                  : activeGroup.description}
              </p>
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Không tìm thấy cấu hình nào khớp với từ khóa &ldquo;{searchTerm}&rdquo;.
              </div>
            ) : (
              filteredItems.map((item) => (
                <SettingFieldCard
                  key={item.key}
                  item={item}
                  valueVi={draftVi[item.key] ?? item.value}
                  valueEn={draftEn[item.key] ?? item.valueEn}
                  isModifiedVi={modifiedViKeys.has(item.key)}
                  isModifiedEn={modifiedEnKeys.has(item.key)}
                  disabled={!canEdit || pending}
                  onChangeVi={(nextVal) => onChangeVi(item.key, nextVal)}
                  onChangeEn={(nextVal) => onChangeEn(item.key, nextVal)}
                  onOpenMediaPicker={() => setMediaPickerKey(item.key)}
                />
              ))
            )}
          </div>
        </div>

        {/* RIGHT INFO SIDEBAR */}
        <div className="lg:col-span-3 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3 text-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Globe className="w-4 h-4 text-orange-500" />
              <span>Website CIC Song Ngữ</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Mọi thay đổi được lưu đồng bộ vào bảng <code className="font-mono text-[11px]">cic_config</code> và áp dụng tức thì cho cả phiên bản Tiếng Việt và English.
            </p>
            <a
              href={safeDomainUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:underline"
            >
              <span>{domain}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Building2 className="w-4 h-4 text-orange-500" />
              <span>Trụ sở &amp; Chi nhánh</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Hiện có <strong>{branchCountVi}</strong> chi nhánh Tiếng Việt và <strong>{branchCountEn}</strong> chi nhánh English.
            </p>
            <CmsButton
              type="button"
              size="sm"
              variant="secondary"
              className="w-full mt-2"
              onClick={onGoToBranches}
            >
              Quản lý Trụ sở &amp; Chi nhánh
            </CmsButton>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <LockKeyhole className="w-4 h-4 text-slate-500" />
              <span>Bảo mật hệ thống &amp; Tích hợp</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Khóa API Gemini và mật khẩu SMTP được mã hóa AES-256-GCM trong bảng riêng (cô lập khỏi <code className="font-mono text-[11px]">cic_config</code>), không bao giờ gửi khóa gốc về trình duyệt và tự động dùng ENV khi để trống.
            </p>
            {canManageIntegrations && onGoToIntegrations && (
              <CmsButton
                type="button"
                size="sm"
                variant="secondary"
                className="w-full mt-2"
                onClick={onGoToIntegrations}
              >
                Cấu hình AI &amp; Email
              </CmsButton>
            )}
          </div>
        </div>
      </div>

      {mediaPickerKey && (
        <PageMediaPickerModal
          currentId={draftVi[mediaPickerKey] ?? ''}
          returnValue="url"
          locale="vi"
          defaultFolder="logos-partners"
          onClose={() => setMediaPickerKey(null)}
          onConfirm={(selectedUrl) => {
            onChangeVi(mediaPickerKey, selectedUrl);
            setMediaPickerKey(null);
          }}
        />
      )}
    </div>
  );
};
