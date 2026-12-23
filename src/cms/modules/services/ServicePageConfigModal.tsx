'use client';

import React, { useEffect, useState } from 'react';
import { FolderKanban, LayoutTemplate, RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_SERVICES_PAGE_CONFIG,
  type ServicesPageConfigBilingual,
  type ServicesPageCtaOption,
  type ServicesPageLocaleText,
} from '@/features/services/domain/serviceCatalogContract';
import { saveServicesPageConfigAction } from '@/features/services/server/actions';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import { ServiceDomainsEditorSection } from './ServiceDomainsEditorSection';
import { ServiceOverviewConfigTab } from './ServiceOverviewConfigTab';

export type ServiceConfigTab = 'overview' | 'domains';

interface ServicePageConfigModalProps {
  isOpen: boolean;
  initialTab?: ServiceConfigTab;
  initialConfig: ServicesPageConfigBilingual;
  ctaOptionsByLocale?: {
    vi: ServicesPageCtaOption[];
    en: ServicesPageCtaOption[];
  };
  domainUsageCounts?: Record<string, number>;
  canEdit: boolean;
  onClose: () => void;
  onSaved: (next: ServicesPageConfigBilingual) => void;
}

const cloneConfig = (src: ServicesPageConfigBilingual): ServicesPageConfigBilingual => ({
  heroPrimaryImage: src.heroPrimaryImage,
  heroSecondaryImage: src.heroSecondaryImage,
  heroTertiaryImage: src.heroTertiaryImage,
  domains: src.domains.map((domain) => ({ ...domain })),
  vi: { ...src.vi },
  en: { ...src.en },
});

export const ServicePageConfigModal: React.FC<ServicePageConfigModalProps> = ({
  isOpen,
  initialTab = 'overview',
  initialConfig,
  ctaOptionsByLocale,
  domainUsageCounts,
  canEdit,
  onClose,
  onSaved,
}) => {
  const { showToast } = useCmsToast();
  const [draft, setDraft] = useState<ServicesPageConfigBilingual>(() => cloneConfig(initialConfig));
  const [activeTab, setActiveTab] = useState<ServiceConfigTab>(initialTab);
  const [activeLang, setActiveLang] = useState<'vi' | 'en'>('vi');
  const [isPickingHero, setIsPickingHero] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(cloneConfig(initialConfig));
      setActiveTab(initialTab);
    }
  }, [isOpen, initialConfig, initialTab]);

  if (!isOpen) return null;

  const ctaOptions = ctaOptionsByLocale?.[activeLang] ?? [];

  const updateText = (field: keyof ServicesPageLocaleText, value: string) => {
    setDraft((prev) => ({
      ...prev,
      [activeLang]: {
        ...prev[activeLang],
        [field]: value,
      },
    }));
  };

  const handleSelectCta = (nextCode: string) => {
    const matched = ctaOptions.find(
      (opt) => opt.code.toLowerCase() === nextCode.trim().toLowerCase(),
    );
    setDraft((prev) => ({
      ...prev,
      [activeLang]: {
        ...prev[activeLang],
        contactCtaCode: nextCode,
        contactCtaLabel: matched?.displayText || prev[activeLang].contactCtaLabel,
      },
    }));
  };

  const handleResetDefaults = () => {
    const resetBase = cloneConfig(DEFAULT_SERVICES_PAGE_CONFIG);
    const defaultKeys = new Set(resetBase.domains.map((domain) => domain.key));
    const inUseCustomDomains = draft.domains.filter(
      (domain) => !defaultKeys.has(domain.key) && (domainUsageCounts?.[domain.key] ?? 0) > 0,
    );
    setDraft({
      ...resetBase,
      domains: [...resetBase.domains, ...inUseCustomDomains.map((domain) => ({ ...domain }))],
    });
    showToast('Đã khôi phục nội dung mặc định — bấm "Lưu cấu hình" để áp dụng.');
  };

  const handleSave = async () => {
    if (!canEdit) {
      showToast('Bạn không có quyền chỉnh sửa cấu hình trang Dịch vụ.', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const res = await saveServicesPageConfigAction(draft);
      if (res?.config) {
        onSaved(res.config);
      }
      showToast('Đã lưu cấu hình trang Dịch vụ & Nhóm dịch vụ!', 'success');
      onClose();
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu cấu hình trang Dịch vụ.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="services-page-config-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-800 text-orange-600 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <div>
                <h2 id="services-page-config-title" className="text-sm font-bold text-slate-900 dark:text-white">
                  Cấu hình trang Dịch vụ &amp; Nhóm dịch vụ
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Đồng bộ trực tiếp với /services, /en/services và các trang nhóm dịch vụ.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'overview' && (
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                  {(['vi', 'en'] as const).map((lang) => {
                    const isActive = activeLang === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setActiveLang(lang)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-orange-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-orange-600'
                        }`}
                      >
                        {lang === 'vi' ? 'Tiếng Việt' : 'English'}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clear 2-Tab Navigation */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Trang tổng quan (/services)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('domains')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'domains'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Nhóm dịch vụ ({draft.domains.length})</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'overview' ? (
            <ServiceOverviewConfigTab
              draft={draft}
              activeLang={activeLang}
              ctaOptions={ctaOptions}
              disabled={!canEdit}
              onUpdateText={updateText}
              onSelectCta={handleSelectCta}
              onPickHeroImage={() => setIsPickingHero(true)}
            />
          ) : (
            <ServiceDomainsEditorSection
              domains={draft.domains}
              domainUsageCounts={domainUsageCounts ?? {}}
              disabled={!canEdit}
              onChange={(nextDomains) =>
                setDraft((prev) => ({
                  ...prev,
                  domains: nextDomains,
                }))
              }
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
          <CmsButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleResetDefaults}
            leadingIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Khôi phục mặc định
          </CmsButton>

          <div className="flex items-center gap-2">
            <CmsButton type="button" variant="secondary" size="sm" onClick={onClose}>
              Đóng
            </CmsButton>
            <CmsButton
              type="button"
              variant="primary"
              size="sm"
              loading={isSaving}
              loadingText="Đang lưu..."
              disabled={!canEdit}
              onClick={handleSave}
              leadingIcon={<Save className="w-3.5 h-3.5" />}
            >
              Lưu cấu hình
            </CmsButton>
          </div>
        </div>
      </div>

      {isPickingHero && (
        <PageMediaPickerModal
          currentId={draft.heroPrimaryImage || ''}
          returnValue="url"
          locale={activeLang}
          defaultFolder="services"
          onClose={() => setIsPickingHero(false)}
          onConfirm={(mediaUrl) => {
            if (mediaUrl) {
              setDraft((prev) => ({
                ...prev,
                heroPrimaryImage: mediaUrl,
              }));
            }
            setIsPickingHero(false);
          }}
        />
      )}
    </div>
  );
};
