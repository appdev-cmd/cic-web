'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  IsometricSlabItem,
  ServiceLandingHero,
} from '@/features/services/domain/serviceLandingContract';

interface Props {
  hero: ServiceLandingHero;
  onChange: (next: ServiceLandingHero) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function HeroIsometricSlabsEditor({ hero, onChange }: Props) {
  const proofItems = hero.proofItems ?? [];
  const slabs = hero.isometricSlabs ?? [];

  const updateSlab = (idx: number, patch: Partial<IsometricSlabItem>) => {
    const next = slabs.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...hero, isometricSlabs: next });
  };

  return (
    <div className="space-y-4 border-t border-slate-200 pt-4">
      <div>
        <label className={labelCls}>Mã tham chiếu góc phải breadcrumb (docRef)</label>
        <input
          type="text"
          value={hero.docRef ?? ''}
          onChange={(e) => onChange({ ...hero, docRef: e.target.value })}
          placeholder="VD: CIC / DX-01 · ISO 19650 · NĐ 30/2020"
          className={`${inputCls} font-mono text-xs`}
        />
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Chỉ số chứng minh trên Hero (tối đa 4)
        </h4>
        {proofItems.map((item, idx) => (
          <div key={idx} className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
            <input
              type="text"
              placeholder="1990"
              value={item.value}
              onChange={(e) =>
                onChange({
                  ...hero,
                  proofItems: proofItems.map((p, i) =>
                    i === idx ? { ...p, value: e.target.value } : p,
                  ),
                })
              }
              className={inputCls}
            />
            <input
              type="text"
              placeholder="Mô tả ngắn chỉ số"
              value={item.label}
              onChange={(e) =>
                onChange({
                  ...hero,
                  proofItems: proofItems.map((p, i) =>
                    i === idx ? { ...p, label: e.target.value } : p,
                  ),
                })
              }
              className={inputCls}
            />
            <button
              type="button"
              onClick={() =>
                onChange({ ...hero, proofItems: proofItems.filter((_, i) => i !== idx) })
              }
              aria-label="Xóa chỉ số"
              className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {proofItems.length < 4 && (
          <button
            type="button"
            onClick={() => onChange({ ...hero, proofItems: [...proofItems, { value: '', label: '' }] })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
          >
            <Plus size={14} /> Thêm chỉ số Hero
          </button>
        )}
      </div>

      {hero.visualPreset === 'isometric_stack' && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
            Cấu hình Mặt cắt 3 tầng tương tác (Isometric)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Nhãn tiêu đề trái</label>
              <input
                type="text"
                value={hero.isometricHeaderLeft ?? ''}
                onChange={(e) => onChange({ ...hero, isometricHeaderLeft: e.target.value })}
                placeholder="Mặt cắt kiến trúc · 03 tầng"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nhãn tiêu đề phải</label>
              <input
                type="text"
                value={hero.isometricHeaderRight ?? ''}
                onChange={(e) => onChange({ ...hero, isometricHeaderRight: e.target.value })}
                placeholder="Bấm chọn từng tầng"
                className={inputCls}
              />
            </div>
          </div>

          {slabs.map((slab, idx) => (
            <div
              key={idx}
              className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-700">Tầng #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...hero, isometricSlabs: slabs.filter((_, i) => i !== idx) })
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={12} /> Xóa
                </button>
              </div>
              <div className="grid grid-cols-[72px_1fr] gap-2">
                <input
                  type="text"
                  placeholder="01"
                  value={slab.code}
                  onChange={(e) => updateSlab(idx, { code: e.target.value })}
                  className={`${inputCls} font-mono text-xs`}
                />
                <input
                  type="text"
                  placeholder="Nhãn tab (VD: Móng Quản trị)"
                  value={slab.tabLabel}
                  onChange={(e) => updateSlab(idx, { tabLabel: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Tiêu đề trên mặt SVG"
                  value={slab.slabTitle}
                  onChange={(e) => updateSlab(idx, { slabTitle: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  placeholder="Phụ đề trên mặt SVG"
                  value={slab.slabSubtitle}
                  onChange={(e) => updateSlab(idx, { slabSubtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
              <input
                type="text"
                placeholder="Tiêu đề giải thích khi chọn tầng"
                value={slab.readoutTitle}
                onChange={(e) => updateSlab(idx, { readoutTitle: e.target.value })}
                className={inputCls}
              />
              <textarea
                rows={2}
                placeholder="Mô tả chi tiết tầng"
                value={slab.readoutDesc}
                onChange={(e) => updateSlab(idx, { readoutDesc: e.target.value })}
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Lưu ý rủi ro nếu bỏ qua tầng này"
                value={slab.readoutRisk}
                onChange={(e) => updateSlab(idx, { readoutRisk: e.target.value })}
                className={inputCls}
              />
            </div>
          ))}

          {slabs.length < 3 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...hero,
                  isometricSlabs: [
                    ...slabs,
                    {
                      code: String(slabs.length + 1).padStart(2, '0'),
                      tabLabel: `Tầng ${slabs.length + 1}`,
                      slabTitle: `0${slabs.length + 1} · TẦNG KIẾN TRÚC`,
                      slabSubtitle: '',
                      readoutTitle: '',
                      readoutDesc: '',
                      readoutRisk: '',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
            >
              <Plus size={14} /> Thêm tầng (tối đa 3)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
