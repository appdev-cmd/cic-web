'use client';

import React from 'react';
import { Globe, Image as ImageIcon, Layers, Sparkles } from 'lucide-react';
import {
  SERVICE_THEME_ACCENT_OPTIONS,
  SERVICE_VISUAL_PRESET_OPTIONS,
  type ServiceThemeAccent,
  type ServiceVisualPreset,
} from '@/features/services/domain/serviceLandingContract';
import type { ServiceDomainKey, ServiceDomainOption } from '@/features/services/domain/serviceCatalogContract';
import { SearchableMultiSelect } from '../../../components/SearchableSelect';
import { CmsFormFeaturedPinCard } from '@/cms/components/ui/CmsFormFeaturedPinCard';
import { FEATURED_CONTENT_LIMITS } from '../../featuredContentPolicy';
import type { EditorialStatus, ServiceItem } from '../types';

interface ServiceGeneralTabProps {
  formData: ServiceItem;
  domainOptions: readonly ServiceDomainOption[];
  productOptions: Array<{ id: string; label: string; image?: string; published?: boolean }>;
  manualSlug: boolean;
  featuredCount: number;
  onChange: (field: keyof ServiceItem, value: unknown) => void;
  onTitleChange: (title: string) => void;
  onManualSlugChange: (manual: boolean) => void;
  onOpenMediaPicker: () => void;
  onSuggestProducts: () => void;
  onOpenFeaturedModal?: () => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

export function ServiceGeneralTab({
  formData,
  domainOptions,
  productOptions,
  manualSlug,
  featuredCount,
  onChange,
  onTitleChange,
  onManualSlugChange,
  onOpenMediaPicker,
  onSuggestProducts,
  onOpenFeaturedModal,
}: ServiceGeneralTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
            <Layers className="w-4 h-4 text-orange-600" />
            Thông tin cơ bản & Thẻ Hub (/services)
          </h3>

          <div id="field-title">
            <label className={labelCls}>Tên dịch vụ *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="VD: Tư vấn BIM & Digital Twins"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div id="field-slug">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Đường dẫn (Slug) *</label>
                <label className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualSlug}
                    onChange={(e) => onManualSlugChange(e.target.checked)}
                    className="rounded border-slate-300 text-orange-600"
                  />
                  Tự chỉnh
                </label>
              </div>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => {
                  onManualSlugChange(true);
                  onChange('slug', e.target.value);
                }}
                placeholder="tu-van-bim"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>

            <div>
              <label className={labelCls}>Lĩnh vực dịch vụ</label>
              <select
                value={formData.category_key ?? domainOptions[0]?.key ?? 'construction_bim'}
                onChange={(e) => onChange('category_key', e.target.value as ServiceDomainKey)}
                className={inputCls}
              >
                {domainOptions.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.labelVi}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div id="field-summary">
            <label className={labelCls}>Mô tả ngắn (hiển thị trên thẻ Hub & SEO)</label>
            <textarea
              rows={3}
              value={formData.summary}
              onChange={(e) => onChange('summary', e.target.value)}
              placeholder="Tóm tắt ngắn gọn giá trị dịch vụ..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className={labelCls}>Màu nhấn thương hiệu</label>
              <div className="space-y-1.5">
                {SERVICE_THEME_ACCENT_OPTIONS.map((opt) => {
                  const selected = (formData.theme_accent ?? 'orange') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChange('theme_accent', opt.value as ServiceThemeAccent)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] border text-xs font-semibold cursor-pointer transition-colors ${
                        selected
                          ? 'border-orange-400 bg-orange-50 text-orange-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${opt.swatchClass}`} />
                      <span>{opt.labelVi}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className={labelCls}>Hình đồ họa trên thẻ Hub</label>
                <select
                  value={formData.card_visual_preset ?? 'image'}
                  onChange={(e) =>
                    onChange('card_visual_preset', e.target.value as ServiceVisualPreset)
                  }
                  className={inputCls}
                >
                  {SERVICE_VISUAL_PRESET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.labelVi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Tags (ngăn cách dấu phẩy)</label>
                <input
                  type="text"
                  value={formData.tags ?? ''}
                  onChange={(e) => onChange('tags', e.target.value)}
                  placeholder="BIM, CDE, Digital Twins"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Phần mềm & Sản phẩm liên quan
            </h3>
            <button
              type="button"
              onClick={onSuggestProducts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-semibold cursor-pointer"
            >
              <Sparkles size={13} /> Gợi ý AI
            </button>
          </div>
          <SearchableMultiSelect
            options={productOptions}
            selectedIds={formData.related_product_ids ?? []}
            onChange={(next) => onChange('related_product_ids', next)}
            placeholder="Chọn phần mềm / thiết bị liên quan..."
          />
        </div>
      </div>

      {/* Right Sidebar: Thumbnail & Publishing */}
      <div className="lg:col-span-4 space-y-6">
        <div id="field-thumbnail_url" className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-orange-600" />
            Ảnh đại diện (OG / Hub)
          </h3>
          {formData.thumbnail_url ? (
            <img
              src={formData.thumbnail_url}
              alt={formData.title}
              className="w-full h-40 object-cover rounded-[8px] border border-slate-200"
            />
          ) : (
            <div className="w-full h-36 rounded-[8px] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
              Chưa chọn ảnh
            </div>
          )}
          <button
            type="button"
            onClick={onOpenMediaPicker}
            className="w-full py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            Chọn từ thư viện Media
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
            <Globe className="w-4 h-4 text-orange-600" />
            Xuất bản & Hiển thị
          </h3>
          <div>
            <label className={labelCls}>Trạng thái</label>
            <select
              value={formData.editorial_status}
              onChange={(e) => onChange('editorial_status', e.target.value as EditorialStatus)}
              className={inputCls}
            >
              <option value="draft">Bản nháp</option>
              <option value="published">Đã xuất bản</option>
            </select>
          </div>
          <CmsFormFeaturedPinCard
            itemNoun="dịch vụ"
            isFeatured={
              formData.display_order >= 1 &&
              formData.display_order <= FEATURED_CONTENT_LIMITS.service
            }
            onToggleFeatured={(next) => onChange('display_order', next ? 1 : 50)}
            otherFeaturedCount={featuredCount}
            maxSlots={FEATURED_CONTENT_LIMITS.service}
            roleDescription="Vị trí #1 hiển thị thẻ lớn rộng 2 cột ở đầu trang /services; #2–#4 ưu tiên ngay phía sau."
            onOpenFeaturedModal={onOpenFeaturedModal}
          />
        </div>
      </div>
    </div>
  );
}
