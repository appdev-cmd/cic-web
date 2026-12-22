import React, { useRef, useState } from 'react';
import type { CtaFormData } from '../types';

export const REAL_WEBSITE_PAGES = [
  { value: '/', label: 'Trang chủ (/)' },
  { value: '/gioi-thieu', label: 'Giới thiệu — Tổng quan (/gioi-thieu)' },
  { value: '/gioi-thieu/co-cau-to-chuc', label: 'Giới thiệu — Cơ cấu tổ chức (/gioi-thieu/co-cau-to-chuc)' },
  { value: '/gioi-thieu/nang-luc-kinh-nghiem', label: 'Giới thiệu — Năng lực & Kinh nghiệm (/gioi-thieu/nang-luc-kinh-nghiem)' },
  { value: '/products', label: 'Sản phẩm công nghệ (/products)' },
  { value: '/services', label: 'Dịch vụ chuyên sâu (/services)' },
  { value: '/projects', label: 'Dự án tiêu biểu (/projects)' },
  { value: '/news', label: 'Tin tức & Góc nhìn (/news)' },
  { value: '/events', label: 'Sự kiện & Hội thảo (/events)' },
  { value: '/contact', label: 'Liên hệ tư vấn (/contact)' },
  { value: '/privacy', label: 'Chính sách bảo mật (/privacy)' },
  { value: '/terms', label: 'Điều khoản sử dụng (/terms)' },
];

interface CtaInternalRedirectFieldsProps {
  formData: CtaFormData;
  setFormData: React.Dispatch<React.SetStateAction<CtaFormData>>;
}

export const CtaInternalRedirectFields: React.FC<CtaInternalRedirectFieldsProps> = ({
  formData,
  setFormData,
}) => {
  const [customInternalMode, setCustomInternalMode] = useState(false);
  const customInternalInputRef = useRef<HTMLInputElement>(null);

  const internalSelectValue = REAL_WEBSITE_PAGES.some((p) => p.value === formData.actionConfig.url)
    ? formData.actionConfig.url
    : customInternalMode || Boolean(formData.actionConfig.url)
      ? '__custom__'
      : '';

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Chọn trang nội bộ đích <span className="text-red-500">*</span>
        </label>
        <div className="space-y-2">
          <select
            value={internalSelectValue}
            onChange={(e) => {
              if (e.target.value === '__custom__') {
                setCustomInternalMode(true);
                window.requestAnimationFrame(() => customInternalInputRef.current?.focus());
              } else {
                setCustomInternalMode(false);
                setFormData({
                  ...formData,
                  actionConfig: { ...formData.actionConfig, url: e.target.value },
                });
              }
            }}
            className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-xs font-medium cursor-pointer"
          >
            <option value="">-- Chọn trang nội bộ từ danh sách --</option>
            {REAL_WEBSITE_PAGES.map((page) => (
              <option key={page.value} value={page.value}>
                {page.label}
              </option>
            ))}
            <option value="__custom__">-- Tự nhập đường dẫn tùy chỉnh --</option>
          </select>

          <input
            ref={customInternalInputRef}
            type="text"
            value={formData.actionConfig.url || ''}
            onChange={(e) => {
              const nextUrl = e.target.value;
              setCustomInternalMode(!REAL_WEBSITE_PAGES.some((p) => p.value === nextUrl));
              setFormData({
                ...formData,
                actionConfig: { ...formData.actionConfig, url: nextUrl },
              });
            }}
            placeholder="Ví dụ: /contact hoặc /products/plaxis"
            className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono text-xs"
          />
        </div>
      </div>

      <div className="flex items-center gap-6">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="radio"
            name="openInNewTab"
            checked={formData.actionConfig.openInNewTab === true}
            onChange={() =>
              setFormData({
                ...formData,
                actionConfig: { ...formData.actionConfig, openInNewTab: true },
              })
            }
            className="text-orange-600 focus:ring-orange-500"
          />
          Mở trong tab mới (_blank)
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="radio"
            name="openInNewTab"
            checked={
              formData.actionConfig.openInNewTab === false ||
              formData.actionConfig.openInNewTab === undefined
            }
            onChange={() =>
              setFormData({
                ...formData,
                actionConfig: { ...formData.actionConfig, openInNewTab: false },
              })
            }
            className="text-orange-600 focus:ring-orange-500"
          />
          Mở cùng tab hiện tại (_self)
        </label>
      </div>
    </div>
  );
};
