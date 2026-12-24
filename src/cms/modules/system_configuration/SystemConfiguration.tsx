'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Globe, MessageSquare, Save, Settings, ShieldCheck, Sliders, Table as TableIcon } from 'lucide-react';
import type { CmsSettingsData, SettingsGroupId, SettingsLocale } from '@/features/system-settings/domain/model';
import type { CmsIntegrationsViewData } from '@/features/system-settings/domain/integrations';
import type { ContactPageConfigBilingual } from '@/features/contact/domain/contactPageConfig';
import { saveCmsSystemSettingsAction } from '@/features/system-settings/server/actions';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { CmsButton } from '../../components/ui/CmsButton';
import { BranchesSettingsEditor, type BranchSetting } from './BranchesSettingsEditor';
import { ContactPageConfigTab } from './ContactPageConfigTab';
import { OverviewTab } from './OverviewTab';
import { SettingsEditorTab } from './SettingsEditorTab';
import { SettingsTableView } from './SettingsTableView';
import { IntegrationsTab } from './integrations/IntegrationsTab';

type Props = {
  websiteData: CmsSettingsData;
  integrationsData?: CmsIntegrationsViewData | null;
  contactPageConfig?: ContactPageConfigBilingual | null;
  capabilities: { edit: boolean; manageIntegrations?: boolean };
};

type TabId = 'editor' | 'branches' | 'contact_page' | 'integrations' | 'table' | 'overview';

function buildDraftVi(data: CmsSettingsData): Record<string, string> {
  return Object.fromEntries(data.settings.map((item) => [item.key, item.value]));
}

function buildDraftEn(data: CmsSettingsData): Record<string, string> {
  return Object.fromEntries(data.settings.map((item) => [item.key, item.valueEn]));
}

function cloneBranches(data: CmsSettingsData): Record<SettingsLocale, BranchSetting[]> {
  return {
    vi: data.branches.vi.map((b) => ({ ...b })),
    en: data.branches.en.map((b) => ({ ...b })),
  };
}

export const SystemConfiguration = ({
  websiteData,
  integrationsData,
  contactPageConfig,
  capabilities,
}: Props) => {
  const canManageIntegrations = Boolean(capabilities.manageIntegrations && integrationsData);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { showToast } = useCmsToast();

  const [activeTab, setActiveTab] = useState<TabId>('editor');
  const [selectedGroupId, setSelectedGroupId] = useState<SettingsGroupId>('branding');
  const [branchLocale, setBranchLocale] = useState<SettingsLocale>('vi');

  const [draftVi, setDraftVi] = useState<Record<string, string>>(() => buildDraftVi(websiteData));
  const [draftEn, setDraftEn] = useState<Record<string, string>>(() => buildDraftEn(websiteData));
  const [draftBranches, setDraftBranches] = useState<Record<SettingsLocale, BranchSetting[]>>(() =>
    cloneBranches(websiteData),
  );

  // Sync draft snapshots whenever server refreshes websiteData after a save
  useEffect(() => {
    setDraftVi(buildDraftVi(websiteData));
    setDraftEn(buildDraftEn(websiteData));
    setDraftBranches(cloneBranches(websiteData));
  }, [websiteData]);

  const modifiedViKeys = useMemo(() => {
    const set = new Set<string>();
    for (const item of websiteData.settings) {
      if ((draftVi[item.key] ?? item.value) !== item.value) set.add(item.key);
    }
    return set;
  }, [draftVi, websiteData.settings]);

  const modifiedEnKeys = useMemo(() => {
    const set = new Set<string>();
    for (const item of websiteData.settings) {
      if (item.bilingual && (draftEn[item.key] ?? item.valueEn) !== item.valueEn) set.add(item.key);
    }
    return set;
  }, [draftEn, websiteData.settings]);

  const branchesChangedVi = useMemo(
    () => JSON.stringify(draftBranches.vi) !== JSON.stringify(websiteData.branches.vi),
    [draftBranches.vi, websiteData.branches.vi],
  );

  const branchesChangedEn = useMemo(
    () => JSON.stringify(draftBranches.en) !== JSON.stringify(websiteData.branches.en),
    [draftBranches.en, websiteData.branches.en],
  );

  const settingsChangesCount = modifiedViKeys.size + modifiedEnKeys.size;
  const branchesChangesCount = (branchesChangedVi ? 1 : 0) + (branchesChangedEn ? 1 : 0);
  const totalChangesCount = settingsChangesCount + branchesChangesCount;

  const handleReset = () => {
    setDraftVi(buildDraftVi(websiteData));
    setDraftEn(buildDraftEn(websiteData));
    setDraftBranches(cloneBranches(websiteData));
  };

  const handleSave = () => {
    if (totalChangesCount === 0 || pending || !capabilities.edit) return;

    const changes: Array<{ key: string; locale: 'global' | SettingsLocale; value: string }> = [];
    for (const item of websiteData.settings) {
      if (!item.bilingual) {
        if (modifiedViKeys.has(item.key)) {
          changes.push({ key: item.key, locale: 'global', value: draftVi[item.key] ?? '' });
        }
      } else {
        if (modifiedViKeys.has(item.key)) {
          changes.push({ key: item.key, locale: 'vi', value: draftVi[item.key] ?? '' });
        }
        if (modifiedEnKeys.has(item.key)) {
          changes.push({ key: item.key, locale: 'en', value: draftEn[item.key] ?? '' });
        }
      }
    }

    const branchBatches: Array<{ workspace: SettingsLocale; items: BranchSetting[] }> = [];
    if (branchesChangedVi) branchBatches.push({ workspace: 'vi', items: draftBranches.vi });
    if (branchesChangedEn) branchBatches.push({ workspace: 'en', items: draftBranches.en });

    startTransition(async () => {
      try {
        await saveCmsSystemSettingsAction({
          changes,
          branchBatches: branchBatches.length > 0 ? branchBatches : undefined,
        });
        showToast(`Đã lưu thành công ${totalChangesCount} thay đổi cấu hình.`, 'success');
        router.refresh();
      } catch (error) {
        showToast(
          sanitizeCmsErrorMessage(error, 'Không thể lưu cài đặt. Vui lòng kiểm tra dữ liệu và thử lại.'),
          'error',
        );
      }
    });
  };

  const handleLocateInEditor = (groupId: SettingsGroupId, settingKey: string) => {
    setSelectedGroupId(groupId);
    setActiveTab('editor');
    setTimeout(() => {
      document.getElementById(`setting-card-${settingKey}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  };

  const tabClass = (isActive: boolean) =>
    `min-h-11 px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
      isActive
        ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="space-y-6 pb-24 md:pb-6 animate-in fade-in duration-300" aria-busy={pending}>
      {/* HEADER */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-orange-500 to-amber-600 text-white rounded-2xl shadow-md shadow-orange-500/20 shrink-0">
            <Settings className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Cấu hình Website &amp; Hệ thống
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Quản lý tập trung thương hiệu, SEO mặc định, liên hệ, mạng xã hội, mã đo lường và chi nhánh cho website CIC (VI &amp; EN).
            </p>
          </div>
        </div>
      </div>

      {/* TOP NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
        <button type="button" onClick={() => setActiveTab('editor')} className={tabClass(activeTab === 'editor')}>
          <Sliders className="w-4 h-4" />
          <span>Chỉnh sửa cấu hình</span>
          {settingsChangesCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-bold">
              {settingsChangesCount}
            </span>
          )}
        </button>

        <button type="button" onClick={() => setActiveTab('branches')} className={tabClass(activeTab === 'branches')}>
          <Building2 className="w-4 h-4" />
          <span>Trụ sở &amp; Chi nhánh</span>
          {branchesChangesCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-bold">
              {branchesChangesCount}
            </span>
          )}
        </button>

        {contactPageConfig && (
          <button type="button" onClick={() => setActiveTab('contact_page')} className={tabClass(activeTab === 'contact_page')}>
            <MessageSquare className="w-4 h-4" />
            <span>Trang Liên hệ</span>
          </button>
        )}

        {canManageIntegrations && (
          <button
            type="button"
            onClick={() => setActiveTab('integrations')}
            className={tabClass(activeTab === 'integrations')}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Tích hợp AI &amp; Email</span>
          </button>
        )}

        <button type="button" onClick={() => setActiveTab('table')} className={tabClass(activeTab === 'table')}>
          <TableIcon className="w-4 h-4" />
          <span>Danh sách chi tiết</span>
        </button>

        <button type="button" onClick={() => setActiveTab('overview')} className={tabClass(activeTab === 'overview')}>
          <Globe className="w-4 h-4" />
          <span>Tổng quan</span>
        </button>
      </div>

      {/* TAB 1: UNIFIED SETTINGS EDITOR */}
      {activeTab === 'editor' && (
        <SettingsEditorTab
          siteName={websiteData.siteName}
          domain={websiteData.domain}
          settings={websiteData.settings}
          draftVi={draftVi}
          draftEn={draftEn}
          modifiedViKeys={modifiedViKeys}
          modifiedEnKeys={modifiedEnKeys}
          totalChangesCount={totalChangesCount}
          branchCountVi={draftBranches.vi.length}
          branchCountEn={draftBranches.en.length}
          selectedGroupId={selectedGroupId}
          onSelectGroup={setSelectedGroupId}
          onChangeVi={(key, val) => setDraftVi((prev) => ({ ...prev, [key]: val }))}
          onChangeEn={(key, val) => setDraftEn((prev) => ({ ...prev, [key]: val }))}
          onSave={handleSave}
          onReset={handleReset}
          onGoToBranches={() => setActiveTab('branches')}
          canManageIntegrations={canManageIntegrations}
          onGoToIntegrations={() => setActiveTab('integrations')}
          pending={pending}
          canEdit={capabilities.edit}
        />
      )}

      {/* TAB 2: BRANCHES (VI / EN) */}
      {activeTab === 'branches' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-orange-500" />
                <span>Trụ sở chính &amp; Chi nhánh</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quản lý danh sách trụ sở và văn phòng đại diện hiển thị trên trang Liên hệ &amp; Chân trang theo từng ngôn ngữ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setBranchLocale('vi')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    branchLocale === 'vi'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tiếng Việt ({draftBranches.vi.length})
                  {branchesChangedVi ? ' •' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setBranchLocale('en')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    branchLocale === 'en'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  English ({draftBranches.en.length})
                  {branchesChangedEn ? ' •' : ''}
                </button>
              </div>

              {totalChangesCount > 0 && (
                <CmsButton type="button" size="sm" variant="secondary" disabled={pending} onClick={handleReset}>
                  Hủy thay đổi
                </CmsButton>
              )}

              <CmsButton
                type="button"
                size="sm"
                variant="primary"
                disabled={!capabilities.edit || totalChangesCount === 0}
                loading={pending}
                loadingText="Đang lưu..."
                leadingIcon={<Save className="w-4 h-4" />}
                onClick={handleSave}
              >
                Lưu thay đổi{totalChangesCount > 0 ? ` (${totalChangesCount})` : ''}
              </CmsButton>
            </div>
          </div>

          <BranchesSettingsEditor
            value={draftBranches[branchLocale]}
            disabled={!capabilities.edit || pending}
            onChange={(nextItems) =>
              setDraftBranches((prev) => ({
                ...prev,
                [branchLocale]: nextItems,
              }))
            }
          />
        </div>
      )}

      {/* TAB: CONTACT PAGE CONTENT CONFIG */}
      {activeTab === 'contact_page' && contactPageConfig && (
        <ContactPageConfigTab
          initialConfig={contactPageConfig}
          canEdit={capabilities.edit}
          onGoToSettings={() => {
            setSelectedGroupId('company');
            setActiveTab('editor');
          }}
          onGoToBranches={() => setActiveTab('branches')}
        />
      )}

      {/* TAB: INTEGRATIONS (GEMINI AI & SMTP) */}
      {activeTab === 'integrations' && integrationsData && canManageIntegrations && (
        <IntegrationsTab initialData={integrationsData} />
      )}

      {/* TAB 3: TABLE VIEW */}
      {activeTab === 'table' && (
        <SettingsTableView
          settings={websiteData.settings}
          draftVi={draftVi}
          draftEn={draftEn}
          modifiedViKeys={modifiedViKeys}
          modifiedEnKeys={modifiedEnKeys}
          onLocateInEditor={handleLocateInEditor}
        />
      )}

      {/* TAB 4: OVERVIEW */}
      {activeTab === 'overview' && (
        <OverviewTab
          websiteData={websiteData}
          onGoToGroup={(groupId) => {
            setSelectedGroupId(groupId);
            setActiveTab('editor');
          }}
          onGoToBranches={() => setActiveTab('branches')}
          onGoToTable={() => setActiveTab('table')}
        />
      )}
    </div>
  );
};
