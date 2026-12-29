'use client';

import React from 'react';
import { Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { type SolutionsGroupBlock } from '@/features/services/domain/serviceLandingContract';
import { createBlockId } from '@/features/services/domain/serviceLandingDefaults';
import { ImageLinkFieldInput } from '@/shared/components/media/ImageLinkFieldInput';
import {
  SolutionsBlockExtraFields,
  SolutionsItemMonographFields,
} from './SolutionsMonographFields';

interface Props {
  block: SolutionsGroupBlock;
  onChange: (next: SolutionsGroupBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function SolutionsEditor({ block, onChange, onPickImage }: Props) {
  const items = block.items ?? [];

  const updateItem = (idx: number, patch: Partial<SolutionsGroupBlock['items'][number]>) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChange({ ...block, items: next });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Mô tả mở đầu block</label>
        <textarea
          rows={2}
          value={block.description}
          onChange={(e) => onChange({ ...block, description: e.target.value })}
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Kiểu hiển thị</label>
          <select
            value={block.displayMode}
            onChange={(e) =>
              onChange({
                ...block,
                displayMode: e.target.value as SolutionsGroupBlock['displayMode'],
              })
            }
            className={inputCls}
          >
            <option value="tabs">Tabs theo vai trò (giống trang BIM)</option>
            <option value="grid">Lưới thẻ (giống Đơn giá / 6 nhóm Bền vững)</option>
            <option value="accordion">Đóng-mở Accordion (giống Tư vấn XD / Pháp quy)</option>
            <option value="workbench">Hồ sơ Workbench kèm sơ đồ kỹ thuật (Monograph)</option>
            <option value="editorial_faq">Hỏi đáp biên tập 2 cột (FAQPage JSON-LD)</option>
          </select>
        </div>
        {block.displayMode === 'grid' && (
          <div className="space-y-2.5">
            <div>
              <label className={labelCls}>Phong cách lưới</label>
              <select
                value={block.gridVariant ?? 'cards'}
                onChange={(e) =>
                  onChange({
                    ...block,
                    gridVariant: e.target.value as SolutionsGroupBlock['gridVariant'],
                  })
                }
                className={inputCls}
              >
                <option value="cards">Thẻ tiêu chuẩn có đánh số (Đơn giá / Công nghệ)</option>
                <option value="reasons">Vạch nhấn dọc không khung (Lý do chọn CIC)</option>
                <option value="sectors">Khối lĩnh vực viền đỉnh (Loại công trình)</option>
                <option value="directory">Mục lục nhảy nhanh #id (6 giải pháp Bền vững)</option>
                <option value="matrix_2x2">Ma trận 2×2 đường kẻ chia đôi (Monograph)</option>
              </select>
            </div>
            {(block.gridVariant ?? 'cards') === 'cards' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(block.featuredFirst)}
                  onChange={(e) => onChange({ ...block, featuredFirst: e.target.checked })}
                  className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                Thẻ đầu tiên nổi bật rộng 2 cột (viền nhấn cam)
              </label>
            )}
          </div>
        )}
      </div>

      <SolutionsBlockExtraFields block={block} onChange={onChange} />

      <div className="space-y-3 pt-2 border-t border-slate-200">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="p-4 rounded-[10px] border border-slate-200 bg-slate-50 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-orange-700">Mục #{idx + 1}</span>
              <button
                type="button"
                onClick={() => onChange({ ...block, items: items.filter((_, i) => i !== idx) })}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={12} /> Xóa
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Tiêu đề *</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Nhãn phụ (tuỳ chọn)</label>
                <input
                  type="text"
                  value={item.subtitle}
                  onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                  placeholder="VD: ISO 19650"
                  className={inputCls}
                />
              </div>
            </div>
            {block.displayMode === 'grid' && block.gridVariant === 'directory' && (
              <div>
                <label className={labelCls}>Liên kết nhảy (VD: #giai-phap-1)</label>
                <input
                  type="text"
                  value={item.href ?? ''}
                  onChange={(e) => updateItem(idx, { href: e.target.value })}
                  placeholder="#giai-phap-1"
                  className={`${inputCls} font-mono text-xs`}
                />
              </div>
            )}
            <div>
              <label className={labelCls}>Nội dung mô tả (HTML cơ bản)</label>
              <textarea
                rows={3}
                value={item.bodyHtml}
                onChange={(e) => updateItem(idx, { bodyHtml: e.target.value })}
                className={`${inputCls} text-xs`}
              />
            </div>
            <div>
              <label className={labelCls}>Danh sách ý chính (mỗi dòng 1 ý)</label>
              <textarea
                rows={3}
                value={(item.bullets ?? []).join('\n')}
                onChange={(e) =>
                  updateItem(idx, {
                    bullets: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className={`${inputCls} text-xs`}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 items-end">
              <div>
                <label className={labelCls}>URL ảnh minh họa</label>
                <input
                  type="text"
                  value={item.image}
                  onChange={(e) => updateItem(idx, { image: e.target.value })}
                  className={inputCls}
                />
              </div>
              <button
                type="button"
                onClick={() => onPickImage(item.image || '', (url) => updateItem(idx, { image: url }))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <ImageIcon size={14} /> Chọn ảnh
              </button>
              <div>
                <label className={labelCls}>Chú thích ảnh</label>
                <input
                  type="text"
                  value={item.imageCaption}
                  onChange={(e) => updateItem(idx, { imageCaption: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            {(item.image || block.displayMode === 'tabs') && (
              <ImageLinkFieldInput
                value={item.href || ''}
                onChange={(href) => updateItem(idx, { href })}
                inputClassName={`${inputCls} font-mono text-xs`}
                labelClassName={labelCls}
              />
            )}
            <SolutionsItemMonographFields
              block={block}
              item={item}
              onUpdate={(patch) => updateItem(idx, patch)}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...block,
              items: [
                ...items,
                {
                  id: createBlockId('item'),
                  title: `Mục giải pháp ${items.length + 1}`,
                  subtitle: '',
                  tabShortTitle: '',
                  bodyHtml: '',
                  bullets: [],
                  image: '',
                  imageCaption: '',
                  href: '',
                  deliverablesHeading: '',
                  deliverables: [],
                  challengeLabel: '',
                  challengeText: '',
                  focusLabel: '',
                  focusText: '',
                },
              ],
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm mục giải pháp
        </button>
      </div>
    </div>
  );
}
