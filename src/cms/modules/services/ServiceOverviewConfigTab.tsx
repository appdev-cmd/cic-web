'use client';

import React from 'react';
import { ExternalLink, Image as ImageIcon } from 'lucide-react';
import type {
  ServicesPageConfigBilingual,
  ServicesPageCtaOption,
  ServicesPageLocaleText,
} from '@/features/services/domain/serviceCatalogContract';

interface ServiceOverviewConfigTabProps {
  draft: ServicesPageConfigBilingual;
  activeLang: 'vi' | 'en';
  ctaOptions: ServicesPageCtaOption[];
  disabled?: boolean;
  onUpdateText: (field: keyof ServicesPageLocaleText, value: string) => void;
  onSelectCta: (nextCode: string) => void;
  onPickHeroImage: () => void;
}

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

export const ServiceOverviewConfigTab: React.FC<ServiceOverviewConfigTabProps> = ({
  draft,
  activeLang,
  ctaOptions,
  disabled = false,
  onUpdateText,
  onSelectCta,
  onPickHeroImage,
}) => {
  const text = draft[activeLang];
  const selectedCta = ctaOptions.find(
    (opt) => opt.code.toLowerCase() === text.contactCtaCode.trim().toLowerCase(),
  );
  const inputClass =
    'w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none';

  return (
    <div className="space-y-6">
      {/* 1. Single Hero Image (synced to redesigned /services page) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              1. Ảnh Hero trang Dịch vụ (dùng chung VI &amp; EN)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Hiển thị duy nhất bên phải khu vực Hero trên /services và /en/services.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 text-[10px] font-bold text-orange-700 dark:text-orange-300 font-mono shrink-0">
            ~3:2 • 1400×933px
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <button
            type="button"
            disabled={disabled}
            onClick={onPickHeroImage}
            className="w-full sm:w-64 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-500 disabled:opacity-50 transition-colors text-left cursor-pointer"
          >
            {draft.heroPrimaryImage ? (
              <img
                src={draft.heroPrimaryImage}
                alt="Ảnh Hero trang Dịch vụ"
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <span className="flex aspect-[16/10] items-center justify-center text-xs text-slate-400 gap-1.5">
                <ImageIcon className="w-4 h-4 text-orange-500" />
                Chọn ảnh
              </span>
            )}
            <span className="block px-3 py-1.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400 border-t border-slate-100 dark:border-slate-700 text-center">
              Đổi ảnh từ Thư viện Media
            </span>
          </button>

          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Đường dẫn hiện tại
            </p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all bg-white dark:bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
              {draft.heroPrimaryImage || 'Chưa chọn ảnh'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ảnh được bảo vệ tự động trong Thư viện Media khi đang sử dụng tại trang Dịch vụ.
            </p>
          </div>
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
              disabled={disabled}
              value={text.heroTitleLine1}
              onChange={(e) => onUpdateText('heroTitleLine1', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Dòng tiêu đề nhấn (Màu cam)
            </label>
            <input
              type="text"
              disabled={disabled}
              value={text.heroTitleLine2}
              onChange={(e) => onUpdateText('heroTitleLine2', e.target.value)}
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
              disabled={disabled}
              value={text.heroDescription}
              onChange={(e) => onUpdateText('heroDescription', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Nhãn nút Hero CTA
            </label>
            <input
              type="text"
              disabled={disabled}
              value={text.heroCtaLabel}
              onChange={(e) => onUpdateText('heroCtaLabel', e.target.value)}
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
              Tiêu đề khu vực nhóm dịch vụ
            </label>
            <input
              type="text"
              disabled={disabled}
              value={text.catalogTitle}
              onChange={(e) => onUpdateText('catalogTitle', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Mô tả ngắn bên phải tiêu đề
            </label>
            <input
              type="text"
              disabled={disabled}
              value={text.catalogSubtitle}
              onChange={(e) => onUpdateText('catalogSubtitle', e.target.value)}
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
              disabled={disabled}
              value={text.contactTitle}
              onChange={(e) => onUpdateText('contactTitle', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Nút CTA cuối trang (Chọn từ CTA &amp; Biểu mẫu)
            </label>
            <select
              disabled={disabled}
              value={text.contactCtaCode}
              onChange={(e) => onSelectCta(e.target.value)}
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
            disabled={disabled}
            value={text.contactDescription}
            onChange={(e) => onUpdateText('contactDescription', e.target.value)}
            className={inputClass}
          />
        </div>
      </section>
    </div>
  );
};
