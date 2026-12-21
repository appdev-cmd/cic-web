'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon } from 'lucide-react';
import {
  SERVICE_VISUAL_PRESET_OPTIONS,
  type ServiceLandingHero,
  type ServiceVisualPreset,
} from '@/features/services/domain/serviceLandingContract';

interface Props {
  hero: ServiceLandingHero;
  onChange: (next: ServiceLandingHero) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function ServiceHeroEditorCard({ hero, onChange, onPickImage }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[10px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 bg-orange-50/60 hover:bg-orange-50 transition-colors cursor-pointer text-left"
      >
        <div className="min-w-0">
          <span className="inline-block px-2 py-0.5 rounded-[6px] bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wider mr-2">
            Hero
          </span>
          <span className="text-sm font-bold text-slate-900">
            {hero.titleLine1 || 'Tiêu đề Hero chưa nhập'}
          </span>
        </div>
        {open ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
      </button>

      {open && (
        <div className="p-4 space-y-4 border-t border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Eyebrow</label>
              <input
                type="text"
                value={hero.eyebrow}
                onChange={(e) => onChange({ ...hero, eyebrow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tiêu đề dòng 1 *</label>
              <input
                type="text"
                value={hero.titleLine1}
                onChange={(e) => onChange({ ...hero, titleLine1: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tiêu đề dòng 2 (tô màu nhấn)</label>
              <input
                type="text"
                value={hero.titleLine2}
                onChange={(e) => onChange({ ...hero, titleLine2: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Mô tả Hero</label>
            <textarea
              rows={2}
              value={hero.description}
              onChange={(e) => onChange({ ...hero, description: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Nút chính (Label / Link)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={hero.primaryCtaLabel}
                  onChange={(e) => onChange({ ...hero, primaryCtaLabel: e.target.value })}
                  placeholder="Trao đổi chuyên gia"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={hero.primaryCtaHref}
                  onChange={(e) => onChange({ ...hero, primaryCtaHref: e.target.value })}
                  placeholder="#lien-he"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Nút phụ (Label / Link)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={hero.secondaryCtaLabel}
                  onChange={(e) => onChange({ ...hero, secondaryCtaLabel: e.target.value })}
                  placeholder="Xem dịch vụ"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={hero.secondaryCtaHref}
                  onChange={(e) => onChange({ ...hero, secondaryCtaHref: e.target.value })}
                  placeholder="#dich-vu"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Đồ họa bên phải Hero</label>
              <select
                value={hero.visualPreset}
                onChange={(e) =>
                  onChange({ ...hero, visualPreset: e.target.value as ServiceVisualPreset })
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
              <label className={labelCls}>Tags kỹ thuật (ngăn cách dấu phẩy)</label>
              <input
                type="text"
                value={(hero.tags ?? []).join(', ')}
                onChange={(e) =>
                  onChange({
                    ...hero,
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="BIM 3D · 4D · 5D, CDE, Digital Twins"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
            <div>
              <label className={labelCls}>Ảnh Hero tuỳ chỉnh (dùng cho preset Ảnh upload hoặc BIM)</label>
              <input
                type="text"
                value={hero.visualImage}
                onChange={(e) => onChange({ ...hero, visualImage: e.target.value })}
                className={inputCls}
              />
            </div>
            <button
              type="button"
              onClick={() => onPickImage(hero.visualImage || '', (url) => onChange({ ...hero, visualImage: url }))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <ImageIcon size={14} /> Chọn ảnh
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
