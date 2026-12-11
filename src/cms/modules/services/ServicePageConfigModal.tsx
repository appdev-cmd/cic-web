'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, Image as ImageIcon, RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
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

interface ServicePageConfigModalProps {
  isOpen: boolean;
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

type ImageSlot = 'heroPrimaryImage' | 'heroSecondaryImage' | 'heroTertiaryImage';

const HERO_IMAGE_SLOTS: ReadonlyArray<{
  key: ImageSlot;
  label: string;
  ratioHint: string;
  alt: string;
}> = [
  {
    key: 'heroPrimaryImage',
    label: 'Ảnh chính bên trái',
    ratioHint: '~4:3 • 900×680px',
    alt: 'Hero collage primary',
  },
  {
    key: 'heroSecondaryImage',
    label: 'Ảnh phụ trên bên phải',
    ratioHint: '~16:10 • 600×360px',
    alt: 'Hero collage secondary',
  },
  {
    key: 'heroTertiaryImage',
    label: 'Ảnh phụ dưới bên phải',
    ratioHint: '~16:10 • 600×360px',
    alt: 'Hero collage tertiary',
  },
];

const cloneConfig = (src: ServicesPageConfigBilingual): ServicesPageConfigBilingual => ({
  heroPrimaryImage: src.heroPrimaryImage,
  heroSecondaryImage: src.heroSecondaryImage,
  heroTertiaryImage: src.heroTertiaryImage,
  domains: src.domains.map((domain) => ({ ...domain })),
  vi: { ...src.vi },
  en: { ...src.en },
});

function describeCtaTarget(cta: ServicesPageCtaOption): string {
  switch (cta.actionType) {
    case 'open_form':
      return cta.formTitle
        ? `Mở biểu mẫu: ${cta.formTitle}${cta.formCode ? ` (${cta.formCode})` : ''}`
        : `Mở biểu mẫu${cta.formCode ? `: ${cta.formCode}` : ''}`;
    case 'redirect_internal':
    case 'redirect_external':
      return cta.targetUrl ? `Điều hướng tới: ${cta.targetUrl}` : 'Điều hướng URL';
    case 'scroll_to_section':
      return 'Cuộn tới khu vực trên trang';
    case 'download_file':
      return 'Tải tài liệu đính kèm';
    case 'call_phone':
      return 'Gọi số điện thoại tư vấn';
    case 'send_email':
      return 'Gửi Email liên hệ';
    default:
      return cta.actionType;
  }
}

export const ServicePageConfigModal: React.FC<ServicePageConfigModalProps> = ({
  isOpen,
  initialConfig,
  ctaOptionsByLocale,
  domainUsageCounts,
  canEdit,
  onClose,
  onSaved,
}) => {
  const { showToast } = useCmsToast();
  const [draft, setDraft] = useState<ServicesPageConfigBilingual>(() => cloneConfig(initialConfig));
  const [activeLang, setActiveLang] = useState<'vi' | 'en'>('vi');
  const [pickingSlot, setPickingSlot] = useState<ImageSlot | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(cloneConfig(initialConfig));
    }
  }, [isOpen, initialConfig]);

  if (!isOpen) return null;

  const text = draft[activeLang];
  const ctaOptions = ctaOptionsByLocale?.[activeLang] ?? [];
  const selectedCta = ctaOptions.find(
    (opt) => opt.code.toLowerCase() === text.contactCtaCode.trim().toLowerCase(),
  );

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
      showToast('Bạn không có quyền chỉnh sửa cấu hình trang Dịch vụ.');
      return;
    }
    setIsSaving(true);
    try {
      const res = await saveServicesPageConfigAction(draft);
      if (res?.config) {
        onSaved(res.config);
      }
      showToast('Đã lưu cấu hình đầu trang & CTA trang Dịch vụ!');
      onClose();
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu cấu hình trang Dịch vụ.'));
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="services-page-config-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-800 text-orange-600 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div>
              <h2 id="services-page-config-title" className="text-sm font-bold text-slate-900 dark:text-white">
                Cấu hình trang Dịch vụ (/services &amp; /en/services)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Chỉnh tiêu đề Hero, 3 ảnh Collage dùng chung VI/EN, khối CTA cuối trang và lĩnh vực dịch vụ.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. Shared Hero Collage Images (3 images) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                1. Ảnh Hero Collage (3 ảnh đồng bộ chung VI &amp; EN)
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Ảnh được bảo vệ tự động trong Thư viện Media
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {HERO_IMAGE_SLOTS.map((slot) => (
                <div
                  key={slot.key}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {slot.label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 text-[10px] font-bold text-orange-700 dark:text-orange-300 font-mono shrink-0">
                      {slot.ratioHint}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickingSlot(slot.key)}
                    className="w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-500 transition-colors text-left cursor-pointer"
                  >
                    {draft[slot.key] ? (
                      <img
                        src={draft[slot.key]}
                        alt={slot.alt}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    ) : (
                      <span className="flex aspect-[16/10] items-center justify-center text-xs text-slate-400 gap-1.5">
                        <ImageIcon className="w-4 h-4 text-orange-500" />
                        Chọn ảnh
                      </span>
                    )}
                    <span className="block px-3 py-1.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400 border-t border-slate-100 dark:border-slate-700">
                      Đổi ảnh từ Thư viện Media
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Hero Text Copy */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              2. Nội dung Hero đầu trang ({activeLang === 'vi' ? 'Tiếng Việt' : 'English'})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Dòng tiêu đề chính (Chữ đậm)
                </label>
                <input
                  type="text"
                  value={text.heroTitleLine1}
                  onChange={(e) => updateText('heroTitleLine1', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Dòng tiêu đề nhấn (Màu cam)
                </label>
                <input
                  type="text"
                  value={text.heroTitleLine2}
                  onChange={(e) => updateText('heroTitleLine2', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Đoạn giới thiệu Hero
                </label>
                <textarea
                  rows={2}
                  value={text.heroDescription}
                  onChange={(e) => updateText('heroDescription', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nhãn nút Hero CTA
                </label>
                <input
                  type="text"
                  value={text.heroCtaLabel}
                  onChange={(e) => updateText('heroCtaLabel', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* 3. Catalog Section Heading & Bottom Contact CTA */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              3. Tiêu đề danh mục &amp; Khối CTA cuối trang ({activeLang === 'vi' ? 'Tiếng Việt' : 'English'})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tiêu đề mục danh sách dịch vụ
                </label>
                <input
                  type="text"
                  value={text.catalogTitle}
                  onChange={(e) => updateText('catalogTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Mô tả ngắn dưới tiêu đề danh mục
                </label>
                <input
                  type="text"
                  value={text.catalogSubtitle}
                  onChange={(e) => updateText('catalogSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Tiêu đề khối CTA cuối trang
                </label>
                <input
                  type="text"
                  value={text.contactTitle}
                  onChange={(e) => updateText('contactTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nút CTA cuối trang (Chọn từ CTA &amp; Biểu mẫu)
                </label>
                <select
                  value={text.contactCtaCode}
                  onChange={(e) => handleSelectCta(e.target.value)}
                  className={inputClass}
                >
                  {!selectedCta && text.contactCtaCode && (
                    <option value={text.contactCtaCode}>
                      {text.contactCtaLabel} ({text.contactCtaCode})
                    </option>
                  )}
                  {ctaOptions.map((opt) => (
                    <option key={`${opt.id}-${opt.code}`} value={opt.code}>
                      {opt.displayText} — [{opt.code}]
                      {opt.status !== 'active' ? ` (${opt.status})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedCta && (
              <div className="rounded-xl border border-orange-200/80 dark:border-orange-800/70 bg-orange-50/70 dark:bg-orange-950/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="space-y-0.5 text-slate-700 dark:text-slate-200">
                  <div>
                    <span className="font-semibold text-orange-700 dark:text-orange-300">
                      Nút đang nối:
                    </span>{' '}
                    <span className="font-bold">{selectedCta.displayText}</span>{' '}
                    <span className="text-slate-500 dark:text-slate-400 font-mono">
                      ({selectedCta.code})
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {describeCtaTarget(selectedCta)}
                  </div>
                </div>
                <a
                  href={`/cms/cta?workspace=${activeLang}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-orange-200 dark:border-orange-700 bg-white dark:bg-slate-800 text-orange-700 dark:text-orange-300 hover:bg-orange-100/70 font-semibold transition-colors shrink-0"
                >
                  <span>Chỉnh trong CTA</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Mô tả khối CTA cuối trang (Hotline tự đồng bộ từ Cấu hình hệ thống)
              </label>
              <textarea
                rows={2}
                value={text.contactDescription}
                onChange={(e) => updateText('contactDescription', e.target.value)}
                className={inputClass}
              />
            </div>
          </section>

          {/* 4. Dynamic Service Domains */}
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

      {pickingSlot && (
        <PageMediaPickerModal
          currentId={draft[pickingSlot] || ''}
          returnValue="url"
          locale={activeLang}
          defaultFolder="services"
          onClose={() => setPickingSlot(null)}
          onConfirm={(mediaUrl) => {
            if (mediaUrl) {
              setDraft((prev) => ({
                ...prev,
                [pickingSlot]: mediaUrl,
              }));
            }
            setPickingSlot(null);
          }}
        />
      )}
    </div>
  );
};
