'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  slugifyServiceDomainKey,
  slugifyServiceDomainSlug,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import { ServiceDomainCardFields } from './ServiceDomainCardFields';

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
  const [pickingImageIndex, setPickingImageIndex] = useState<number | null>(null);
  const [autoExpandKey, setAutoExpandKey] = useState<string | null>(null);

  const handleFieldChange = (
    index: number,
    field: keyof ServiceDomainOption,
    value: string,
  ) => {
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
      setAddError('Vui lòng nhập tên nhóm dịch vụ Tiếng Việt.');
      return;
    }
    if (domains.length >= MAX_DOMAINS) {
      setAddError(`Tối đa ${MAX_DOMAINS} nhóm dịch vụ.`);
      return;
    }
    const existingKeys = domains.map((item) => item.key);
    const existingSlugsVi = domains.map((item) => item.slugVi);
    const existingSlugsEn = domains.map((item) => item.slugEn);
    const key = slugifyServiceDomainKey(cleanVi || cleanEn, existingKeys);
    const slugVi = slugifyServiceDomainSlug(cleanVi, existingSlugsVi);
    const slugEn = slugifyServiceDomainSlug(cleanEn, existingSlugsEn);

    onChange([
      ...domains,
      {
        key,
        slugVi,
        slugEn,
        labelVi: cleanVi.slice(0, 80),
        labelEn: cleanEn.slice(0, 80),
        eyebrowVi: '',
        eyebrowEn: '',
        descriptionVi: '',
        descriptionEn: '',
        image: '/images/services/domain-construction.jpg',
      },
    ]);
    setAutoExpandKey(key);
    setNewLabelVi('');
    setNewLabelEn('');
    setAddError(null);
  };

  const inputClass =
    'w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none';

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Quản lý Nhóm dịch vụ (/services &amp; /services/[slug-nhom])
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Đồng bộ tự động giữa thẻ lĩnh vực trên /services, trang nhóm dịch vụ, bộ lọc và form nhập dịch vụ. Ảnh bìa chỉ hiển thị trên thẻ /services (không làm banner ở trang nhóm).
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 text-[11px] font-bold text-orange-700 dark:text-orange-300">
          {domains.length}/{MAX_DOMAINS} nhóm
        </span>
      </div>

      <div className="space-y-2">
        {domains.map((domain, index) => (
          <ServiceDomainCardFields
            key={domain.key}
            domain={domain}
            index={index}
            total={domains.length}
            usedCount={domainUsageCounts[domain.key] ?? 0}
            disabled={disabled}
            defaultExpanded={domain.key === autoExpandKey}
            onFieldChange={(field, value) => handleFieldChange(index, field, value)}
            onMove={(dir) => handleMove(index, dir)}
            onDelete={() => handleDelete(index)}
            onPickImage={() => setPickingImageIndex(index)}
          />
        ))}
      </div>

      {domains.length < MAX_DOMAINS && (
        <div className="rounded-xl border border-dashed border-orange-300 dark:border-orange-800/70 bg-orange-50/40 dark:bg-orange-950/20 p-3 space-y-2">
          <div className="text-[11px] font-semibold text-orange-700 dark:text-orange-300">
            + Thêm nhóm dịch vụ mới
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
              placeholder="Tên Tiếng Việt (VD: Tư vấn Hạ tầng giao thông)"
              aria-label="Tên nhóm dịch vụ mới (Tiếng Việt)"
              className={inputClass}
            />
            <input
              type="text"
              value={newLabelEn}
              disabled={disabled}
              maxLength={80}
              onChange={(e) => setNewLabelEn(e.target.value)}
              placeholder="Tên English (VD: Infrastructure Advisory)"
              aria-label="Tên nhóm dịch vụ mới (English)"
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

      {pickingImageIndex !== null && domains[pickingImageIndex] && (
        <PageMediaPickerModal
          currentId={domains[pickingImageIndex].image || ''}
          returnValue="url"
          locale="vi"
          defaultFolder="services"
          onClose={() => setPickingImageIndex(null)}
          onConfirm={(mediaUrl) => {
            if (mediaUrl) {
              handleFieldChange(pickingImageIndex, 'image', mediaUrl);
            }
            setPickingImageIndex(null);
          }}
        />
      )}
    </section>
  );
};
