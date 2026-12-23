'use client';

import React from 'react';
import { Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import type { FeatureGalleryBlock } from '@/features/services/domain/serviceLandingContract';
import { ImageLinkFieldInput } from '@/shared/components/media/ImageLinkFieldInput';

interface Props {
  block: FeatureGalleryBlock;
  onChange: (next: FeatureGalleryBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function FeatureGalleryEditor({ block, onChange, onPickImage }: Props) {
  const bullets = block.bullets ?? [];
  const images = block.images ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Bố cục cột</label>
          <select
            value={block.layout}
            onChange={(e) =>
              onChange({ ...block, layout: e.target.value as FeatureGalleryBlock['layout'] })
            }
            className={inputCls}
          >
            <option value="split_right">Chữ trái – Gallery ảnh phải</option>
            <option value="split_left">Ảnh trái – Chữ phải</option>
            <option value="columns">Biên tập 2 cột + Gallery dưới</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Hiển thị ảnh</label>
          <select
            value={block.imageFit ?? 'cover'}
            onChange={(e) =>
              onChange({ ...block, imageFit: e.target.value as 'cover' | 'contain' })
            }
            className={inputCls}
          >
            <option value="cover">Phủ kín khung (ảnh chụp / sự kiện)</option>
            <option value="contain">Hiện nguyên ảnh (sơ đồ / chứng nhận)</option>
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>Đoạn dẫn (Lead)</label>
        <textarea
          rows={2}
          value={block.lead}
          onChange={(e) => onChange({ ...block, lead: e.target.value })}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Nội dung chi tiết (HTML cơ bản)</label>
        <textarea
          rows={4}
          value={block.bodyHtml}
          onChange={(e) => onChange({ ...block, bodyHtml: e.target.value })}
          className={`${inputCls} text-xs font-mono`}
        />
      </div>

      {/* Bullets */}
      <div className="border-t border-slate-200 pt-4 space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Danh sách điểm nổi bật
        </h4>
        {bullets.map((b, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_auto] gap-2 items-start">
            <input
              type="text"
              placeholder="Tiêu đề ngắn"
              value={b.title}
              onChange={(e) =>
                onChange({
                  ...block,
                  bullets: bullets.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)),
                })
              }
              className={inputCls}
            />
            <input
              type="text"
              placeholder="Nội dung chi tiết"
              value={b.text}
              onChange={(e) =>
                onChange({
                  ...block,
                  bullets: bullets.map((it, i) => (i === idx ? { ...it, text: e.target.value } : it)),
                })
              }
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange({ ...block, bullets: bullets.filter((_, i) => i !== idx) })}
              className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange({ ...block, bullets: [...bullets, { title: '', text: '' }] })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm dòng
        </button>
      </div>

      {/* Gallery Images */}
      <div className="border-t border-slate-200 pt-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Bộ ảnh minh họa (hỗ trợ phóng to Lightbox)
        </h4>
        {images.map((img, idx) => (
          <div key={idx} className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 items-center">
              <input
                type="text"
                value={img.url}
                placeholder="/images/..."
                onChange={(e) =>
                  onChange({
                    ...block,
                    images: images.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onPickImage(img.url, (url) =>
                    onChange({
                      ...block,
                      images: images.map((it, i) => (i === idx ? { ...it, url } : it)),
                    }),
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <ImageIcon size={13} /> Chọn ảnh
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...block, images: images.filter((_, i) => i !== idx) })}
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Chú thích ảnh"
                value={img.caption}
                onChange={(e) =>
                  onChange({
                    ...block,
                    images: images.map((it, i) => (i === idx ? { ...it, caption: e.target.value } : it)),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Nhãn link nguồn (tuỳ chọn)"
                value={img.sourceLabel}
                onChange={(e) =>
                  onChange({
                    ...block,
                    images: images.map((it, i) => (i === idx ? { ...it, sourceLabel: e.target.value } : it)),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="URL nguồn (tuỳ chọn)"
                value={img.sourceUrl}
                onChange={(e) =>
                  onChange({
                    ...block,
                    images: images.map((it, i) => (i === idx ? { ...it, sourceUrl: e.target.value } : it)),
                  })
                }
                className={inputCls}
              />
            </div>
            <ImageLinkFieldInput
              value={img.href || ''}
              onChange={(href) =>
                onChange({
                  ...block,
                  images: images.map((it, i) => (i === idx ? { ...it, href } : it)),
                })
              }
              inputClassName={`${inputCls} font-mono text-xs`}
              labelClassName={labelCls}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onPickImage('', (url) =>
              onChange({
                ...block,
                images: [...images, { url, caption: '', href: '', sourceLabel: '', sourceUrl: '' }],
              }),
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm ảnh từ thư viện
        </button>
      </div>
    </div>
  );
}
