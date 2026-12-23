'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Image as ImageIcon, Trash2 } from 'lucide-react';
import type { ServiceDomainOption } from '@/features/services/domain/serviceCatalogContract';

interface ServiceDomainCardFieldsProps {
  domain: ServiceDomainOption;
  index: number;
  total: number;
  usedCount: number;
  disabled: boolean;
  defaultExpanded?: boolean;
  onFieldChange: (field: keyof ServiceDomainOption, value: string) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  onPickImage: () => void;
}

export const ServiceDomainCardFields: React.FC<ServiceDomainCardFieldsProps> = ({
  domain,
  index,
  total,
  usedCount,
  disabled,
  defaultExpanded = false,
  onFieldChange,
  onMove,
  onDelete,
  onPickImage,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const deleteBlocked = disabled || total <= 1 || usedCount > 0;
  const deleteTooltip =
    usedCount > 0
      ? `Đang có ${usedCount} dịch vụ thuộc nhóm này — hãy chuyển dịch vụ sang nhóm khác trước khi xóa`
      : total <= 1
        ? 'Phải giữ ít nhất 1 nhóm dịch vụ'
        : 'Xóa nhóm dịch vụ này';

  const inputClass =
    'w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={disabled || index === 0}
            onClick={() => onMove(-1)}
            title="Đưa lên"
            aria-label={`Đưa nhóm ${domain.labelVi} lên`}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || index === total - 1}
            onClick={() => onMove(1)}
            title="Đưa xuống"
            aria-label={`Đưa nhóm ${domain.labelVi} xuống`}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            disabled={disabled}
            onClick={onPickImage}
            title="Đổi ảnh bìa thẻ /services"
            className="w-12 h-8 shrink-0 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 cursor-pointer flex items-center justify-center"
          >
            {domain.image ? (
              <img src={domain.image} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
            <input
              type="text"
              value={domain.labelVi}
              disabled={disabled}
              maxLength={80}
              onChange={(e) => onFieldChange('labelVi', e.target.value)}
              placeholder="Tên Tiếng Việt"
              aria-label={`Tên Tiếng Việt cho ${domain.key}`}
              className={inputClass}
            />
            <input
              type="text"
              value={domain.labelEn}
              disabled={disabled}
              maxLength={80}
              onChange={(e) => onFieldChange('labelEn', e.target.value)}
              placeholder="English label"
              aria-label={`Tên English cho ${domain.key}`}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
          <span
            title={`Mã lưu DB: ${domain.key}`}
            className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400 max-w-[115px] truncate"
          >
            {domain.key}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/40 border border-orange-200/80 dark:border-orange-800 text-[10px] font-semibold text-orange-700 dark:text-orange-300 whitespace-nowrap">
            {usedCount} dịch vụ
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            title={expanded ? 'Thu gọn chi tiết nhóm' : 'Chỉnh slug, nhãn phụ, mô tả & ảnh nhóm'}
            aria-label={expanded ? `Thu gọn ${domain.labelVi}` : `Mở rộng ${domain.labelVi}`}
            className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600 inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>{expanded ? 'Thu gọn' : 'Chi tiết'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            disabled={deleteBlocked}
            onClick={onDelete}
            title={deleteTooltip}
            aria-label={`Xóa nhóm ${domain.labelVi}`}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-[136px_1fr] gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={onPickImage}
            className="w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-500 disabled:opacity-50 transition-colors text-left cursor-pointer self-start"
          >
            {domain.image ? (
              <img
                src={domain.image}
                alt={domain.labelVi}
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <span className="flex aspect-[16/10] items-center justify-center text-[11px] text-slate-400 gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-orange-500" />
                Chọn ảnh
              </span>
            )}
            <span className="block px-2 py-1 text-[10px] font-semibold text-orange-600 dark:text-orange-400 border-t border-slate-100 dark:border-slate-700 text-center">
              Đổi ảnh thẻ /services
            </span>
          </button>

          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Slug VI (/services/...)
                </span>
                <input
                  type="text"
                  value={domain.slugVi}
                  disabled={disabled}
                  maxLength={100}
                  onChange={(e) => onFieldChange('slugVi', e.target.value.toLowerCase())}
                  placeholder="vd: xay-dung-cong-nghe-so"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Slug EN (/en/services/...)
                </span>
                <input
                  type="text"
                  value={domain.slugEn}
                  disabled={disabled}
                  maxLength={100}
                  onChange={(e) => onFieldChange('slugEn', e.target.value.toLowerCase())}
                  placeholder="vd: construction-digital-technology"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Nhãn phụ (Eyebrow VI)
                </span>
                <input
                  type="text"
                  value={domain.eyebrowVi}
                  disabled={disabled}
                  maxLength={120}
                  onChange={(e) => onFieldChange('eyebrowVi', e.target.value)}
                  placeholder="CÔNG TRÌNH · MÔ HÌNH · DỮ LIỆU"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Eyebrow EN
                </span>
                <input
                  type="text"
                  value={domain.eyebrowEn}
                  disabled={disabled}
                  maxLength={120}
                  onChange={(e) => onFieldChange('eyebrowEn', e.target.value)}
                  placeholder="PROJECTS · MODELS · DATA"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Mô tả ngắn (VI)
                </span>
                <textarea
                  rows={2}
                  value={domain.descriptionVi}
                  disabled={disabled}
                  maxLength={400}
                  onChange={(e) => onFieldChange('descriptionVi', e.target.value)}
                  placeholder="Mô tả ngắn hiển thị trên thẻ lĩnh vực (/services) và đầu trang nhóm dịch vụ..."
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                  Short description (EN)
                </span>
                <textarea
                  rows={2}
                  value={domain.descriptionEn}
                  disabled={disabled}
                  maxLength={400}
                  onChange={(e) => onFieldChange('descriptionEn', e.target.value)}
                  placeholder="Short description displayed on card & group hero..."
                  className={inputClass}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
