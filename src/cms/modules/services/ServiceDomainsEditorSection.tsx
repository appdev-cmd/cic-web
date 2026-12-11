'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  slugifyServiceDomainKey,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';

interface ServiceDomainsEditorSectionProps {
  domains: ServiceDomainOption[];
  domainUsageCounts: Record<string, number>;
  disabled?: boolean;
  onChange: (next: ServiceDomainOption[]) => void;
}

const MAX_DOMAINS = 12;

export const ServiceDomainsEditorSection: React.FC<ServiceDomainsEditorSectionProps> = ({
  domains,
  domainUsageCounts,
  disabled = false,
  onChange,
}) => {
  const [newLabelVi, setNewLabelVi] = useState('');
  const [newLabelEn, setNewLabelEn] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const handleLabelChange = (index: number, field: 'labelVi' | 'labelEn', value: string) => {
    onChange(
      domains.map((domain, idx) => (idx === index ? { ...domain, [field]: value } : domain)),
    );
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= domains.length) return;
    const next = domains.map((item) => ({ ...item }));
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
  };

  const handleDelete = (index: number) => {
    const target = domains[index];
    if (!target) return;
    const usedCount = domainUsageCounts[target.key] ?? 0;
    if (usedCount > 0 || domains.length <= 1) return;
    onChange(domains.filter((_, idx) => idx !== index));
  };

  const handleAdd = () => {
    const cleanVi = newLabelVi.trim();
    const cleanEn = newLabelEn.trim() || cleanVi;
    if (!cleanVi) {
      setAddError('Vui lòng nhập tên lĩnh vực Tiếng Việt.');
      return;
    }
    if (domains.length >= MAX_DOMAINS) {
      setAddError(`Tối đa ${MAX_DOMAINS} lĩnh vực dịch vụ.`);
      return;
    }
    const existingKeys = domains.map((item) => item.key);
    const key = slugifyServiceDomainKey(cleanVi || cleanEn, existingKeys);
    onChange([
      ...domains,
      {
        key,
        labelVi: cleanVi.slice(0, 80),
        labelEn: cleanEn.slice(0, 80),
      },
    ]);
    setNewLabelVi('');
    setNewLabelEn('');
    setAddError(null);
  };

  const inputClass =
    'w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none';

  return (
    <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            4. Lĩnh vực dịch vụ (Tab lọc trên /services &amp; /en/services)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Đồng bộ tự động giữa bộ lọc công khai, bộ lọc CMS và form nhập dịch vụ. Lĩnh vực đang có dịch vụ sẽ được khóa xóa.
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 text-[11px] font-bold text-orange-700 dark:text-orange-300">
          {domains.length}/{MAX_DOMAINS} lĩnh vực
        </span>
      </div>

      <div className="space-y-2">
        {domains.map((domain, index) => {
          const usedCount = domainUsageCounts[domain.key] ?? 0;
          const deleteBlocked = disabled || domains.length <= 1 || usedCount > 0;
          const deleteTooltip =
            usedCount > 0
              ? `Đang có ${usedCount} dịch vụ thuộc lĩnh vực này — hãy chuyển dịch vụ sang lĩnh vực khác trước khi xóa`
              : domains.length <= 1
                ? 'Phải giữ ít nhất 1 lĩnh vực dịch vụ'
                : 'Xóa lĩnh vực này';

          return (
            <div
              key={domain.key}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 flex flex-col sm:flex-row sm:items-center gap-2"
            >
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={disabled || index === 0}
                  onClick={() => handleMove(index, -1)}
                  title="Đưa lên"
                  aria-label={`Đưa lĩnh vực ${domain.labelVi} lên`}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled || index === domains.length - 1}
                  onClick={() => handleMove(index, 1)}
                  title="Đưa xuống"
                  aria-label={`Đưa lĩnh vực ${domain.labelVi} xuống`}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
                <input
                  type="text"
                  value={domain.labelVi}
                  disabled={disabled}
                  maxLength={80}
                  onChange={(e) => handleLabelChange(index, 'labelVi', e.target.value)}
                  placeholder="Tên Tiếng Việt"
                  aria-label={`Tên Tiếng Việt cho ${domain.key}`}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={domain.labelEn}
                  disabled={disabled}
                  maxLength={80}
                  onChange={(e) => handleLabelChange(index, 'labelEn', e.target.value)}
                  placeholder="English label"
                  aria-label={`Tên English cho ${domain.key}`}
                  className={inputClass}
                />
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span
                  title={`Mã lưu DB: ${domain.key}`}
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400 max-w-[130px] truncate"
                >
                  {domain.key}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/40 border border-orange-200/80 dark:border-orange-800 text-[10px] font-semibold text-orange-700 dark:text-orange-300 whitespace-nowrap">
                  {usedCount} dịch vụ
                </span>
                <button
                  type="button"
                  disabled={deleteBlocked}
                  onClick={() => handleDelete(index)}
                  title={deleteTooltip}
                  aria-label={`Xóa lĩnh vực ${domain.labelVi}`}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {domains.length < MAX_DOMAINS && (
        <div className="rounded-xl border border-dashed border-orange-300 dark:border-orange-800/70 bg-orange-50/40 dark:bg-orange-950/20 p-3 space-y-2">
          <div className="text-[11px] font-semibold text-orange-700 dark:text-orange-300">
            + Thêm lĩnh vực dịch vụ mới
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={newLabelVi}
              disabled={disabled}
              maxLength={80}
              onChange={(e) => {
                setNewLabelVi(e.target.value);
                if (addError) setAddError(null);
              }}
              placeholder="Tên Tiếng Việt (VD: Đào tạo & Chuyển giao)"
              aria-label="Tên lĩnh vực mới (Tiếng Việt)"
              className={inputClass}
            />
            <input
              type="text"
              value={newLabelEn}
              disabled={disabled}
              maxLength={80}
              onChange={(e) => setNewLabelEn(e.target.value)}
              placeholder="Tên English (VD: Training & Handover)"
              aria-label="Tên lĩnh vực mới (English)"
              className={inputClass}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={handleAdd}
              className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm</span>
            </button>
          </div>
          {addError && (
            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">{addError}</p>
          )}
        </div>
      )}
    </section>
  );
};
