'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  ProjectBlockSurface,
  ProjectPageBlock,
  ProjectTimelineStep,
} from '@/features/projects/domain/projectLayoutContract';
import { ProjectImagePickerField } from './ProjectMetaFields';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-orange-500';
const labelCls = 'mb-1 block text-[11px] font-bold text-slate-700';

interface ProjectBlockFieldsProps {
  block: ProjectPageBlock;
  onChange: (next: ProjectPageBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

function StepsEditor({
  steps,
  onChange,
}: {
  steps: ProjectTimelineStep[];
  onChange: (next: ProjectTimelineStep[]) => void;
}) {
  const updateAt = (idx: number, patch: Partial<ProjectTimelineStep>) =>
    onChange(steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

  return (
    <div className="space-y-2.5">
      {steps.map((step, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-orange-700">Bước #{idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(steps.filter((_, i) => i !== idx))}
              className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              aria-label="Xóa bước"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <div className="grid grid-cols-[72px_1fr] gap-2">
            <input
              type="text"
              value={step.number || ''}
              onChange={(e) => updateAt(idx, { number: e.target.value })}
              placeholder={String(idx + 1).padStart(2, '0')}
              className={inputCls}
            />
            <input
              type="text"
              value={step.title}
              onChange={(e) => updateAt(idx, { title: e.target.value })}
              placeholder="Tiêu đề bước"
              className={inputCls}
            />
          </div>
          <textarea
            rows={2}
            value={step.description}
            onChange={(e) => updateAt(idx, { description: e.target.value })}
            placeholder="Mô tả bước triển khai"
            className={inputCls}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...steps,
            {
              number: String(steps.length + 1).padStart(2, '0'),
              title: 'Bước mới',
              description: '',
            },
          ])
        }
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
      >
        <Plus size={14} />
        Thêm bước
      </button>
    </div>
  );
}

export function ProjectBlockFields({
  block,
  onChange,
  onPickImage,
}: ProjectBlockFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_110px] gap-2">
        <div>
          <label className={labelCls}>Tiêu đề Block</label>
          <input
            type="text"
            value={block.heading}
            onChange={(e) => onChange({ ...block, heading: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Màu nền</label>
          <select
            value={block.surface}
            onChange={(e) =>
              onChange({ ...block, surface: e.target.value as ProjectBlockSurface })
            }
            className={inputCls}
          >
            <option value="white">Trắng</option>
            <option value="soft">Xám nhẹ</option>
          </select>
        </div>
      </div>

      {block.type === 'overview' && (
        <>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={block.showSidebar !== false}
              onChange={(e) => onChange({ ...block, showSidebar: e.target.checked })}
              className="accent-orange-600"
            />
            Hiển thị Sidebar bên phải (chỉ áp dụng ở bố cục đa section BIM)
          </label>
          <div>
            <label className={labelCls}>Các đoạn nội dung (mỗi dòng 1 đoạn)</label>
            <textarea
              rows={6}
              value={block.paragraphs.join('\n\n')}
              onChange={(e) =>
                onChange({
                  ...block,
                  paragraphs: e.target.value
                    .split(/\n{2,}/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={inputCls}
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Ngăn cách các đoạn bằng 1 dòng trống (Enter 2 lần).
            </p>
          </div>
          <ProjectImagePickerField
            label="Ảnh minh họa (tùy chọn)"
            value={block.image}
            onChange={(v) => onChange({ ...block, image: v })}
            onPick={() => onPickImage(block.image, (url) => onChange({ ...block, image: url }))}
          />
          <div>
            <label className={labelCls}>Chú thích ảnh</label>
            <input
              type="text"
              value={block.imageCaption}
              onChange={(e) => onChange({ ...block, imageCaption: e.target.value })}
              className={inputCls}
            />
          </div>
        </>
      )}

      {block.type === 'timeline' && (
        <StepsEditor
          steps={block.steps}
          onChange={(next) => onChange({ ...block, steps: next })}
        />
      )}

      {block.type === 'model_timeline' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Anchor ID</label>
              <input
                type="text"
                value={block.anchorId}
                onChange={(e) => onChange({ ...block, anchorId: e.target.value })}
                placeholder="bim-mo-hinh"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tiêu đề khung ảnh</label>
              <input
                type="text"
                value={block.viewerTitle}
                onChange={(e) => onChange({ ...block, viewerTitle: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <span className={labelCls}>Các góc nhìn mô hình ({block.views.length})</span>
            {block.views.map((view, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-orange-700">Góc nhìn #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...block, views: block.views.filter((_, i) => i !== idx) })
                    }
                    className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <input
                  type="text"
                  value={view.label}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      views: block.views.map((v, i) =>
                        i === idx ? { ...v, label: e.target.value } : v,
                      ),
                    })
                  }
                  placeholder="Tên nút (VD: Phối cảnh góc)"
                  className={inputCls}
                />
                <ProjectImagePickerField
                  label="Ảnh phối cảnh"
                  value={view.image}
                  onChange={(img) =>
                    onChange({
                      ...block,
                      views: block.views.map((v, i) => (i === idx ? { ...v, image: img } : v)),
                    })
                  }
                  onPick={() =>
                    onPickImage(view.image, (url) =>
                      onChange({
                        ...block,
                        views: block.views.map((v, i) => (i === idx ? { ...v, image: url } : v)),
                      }),
                    )
                  }
                />
                <input
                  type="text"
                  value={view.caption}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      views: block.views.map((v, i) =>
                        i === idx ? { ...v, caption: e.target.value } : v,
                      ),
                    })
                  }
                  placeholder="Chú thích (tùy chọn)"
                  className={inputCls}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  views: [
                    ...block.views,
                    { label: `Góc nhìn ${block.views.length + 1}`, image: '', alt: '', caption: '' },
                  ],
                })
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
            >
              <Plus size={14} />
              Thêm góc nhìn
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div>
              <label className={labelCls}>Tiêu đề cột quy trình</label>
              <input
                type="text"
                value={block.timelineTitle}
                onChange={(e) => onChange({ ...block, timelineTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <StepsEditor
              steps={block.steps}
              onChange={(next) => onChange({ ...block, steps: next })}
            />
          </div>
        </>
      )}

      {block.type === 'checklist' && (
        <div className="space-y-2.5">
          {block.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-orange-700">Mục #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...block, items: block.items.filter((_, i) => i !== idx) })
                  }
                  className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <input
                type="text"
                value={item.lead}
                onChange={(e) =>
                  onChange({
                    ...block,
                    items: block.items.map((it, i) =>
                      i === idx ? { ...it, lead: e.target.value } : it,
                    ),
                  })
                }
                placeholder="Cụm in đậm (VD: Hoàn thiện hồ sơ pháp lý:)"
                className={inputCls}
              />
              <textarea
                rows={2}
                value={item.text}
                onChange={(e) =>
                  onChange({
                    ...block,
                    items: block.items.map((it, i) =>
                      i === idx ? { ...it, text: e.target.value } : it,
                    ),
                  })
                }
                placeholder="Nội dung chi tiết"
                className={inputCls}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...block, items: [...block.items, { lead: '', text: '' }] })}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
          >
            <Plus size={14} />
            Thêm đầu mục kết quả
          </button>
        </div>
      )}

      {block.type === 'results_split' && (
        <>
          <div>
            <label className={labelCls}>Đoạn văn kết quả (ngăn cách bằng dòng trống)</label>
            <textarea
              rows={4}
              value={block.paragraphs.join('\n\n')}
              onChange={(e) =>
                onChange({
                  ...block,
                  paragraphs: e.target.value
                    .split(/\n{2,}/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-[120px_1fr] gap-2">
            <div>
              <label className={labelCls}>Nhãn kết luận</label>
              <input
                type="text"
                value={block.conclusionLabel}
                onChange={(e) => onChange({ ...block, conclusionLabel: e.target.value })}
                placeholder="Kết luận:"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nội dung kết luận</label>
              <textarea
                rows={2}
                value={block.conclusionText}
                onChange={(e) => onChange({ ...block, conclusionText: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <ProjectImagePickerField
            label="Ảnh kết quả"
            value={block.image}
            onChange={(v) => onChange({ ...block, image: v })}
            onPick={() => onPickImage(block.image, (url) => onChange({ ...block, image: url }))}
          />
          <div>
            <label className={labelCls}>Chú thích ảnh</label>
            <input
              type="text"
              value={block.imageCaption}
              onChange={(e) => onChange({ ...block, imageCaption: e.target.value })}
              className={inputCls}
            />
          </div>
        </>
      )}

      {block.type === 'gallery' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Số cột hiển thị</label>
              <select
                value={block.columns}
                onChange={(e) =>
                  onChange({ ...block, columns: Number(e.target.value) === 3 ? 3 : 2 })
                }
                className={inputCls}
              >
                <option value={2}>2 cột</option>
                <option value={3}>3 cột</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Kiểu hiển thị ảnh</label>
              <select
                value={block.fit ?? 'cover'}
                onChange={(e) =>
                  onChange({ ...block, fit: e.target.value === 'contain' ? 'contain' : 'cover' })
                }
                className={inputCls}
              >
                <option value="cover">Cắt đầy khung (ảnh ngang)</option>
                <option value="contain">Hiện trọn vẹn (chứng nhận / dọc)</option>
              </select>
            </div>
          </div>
          <div className="space-y-2.5">
            {block.items.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-orange-700">Ảnh #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...block, items: block.items.filter((_, i) => i !== idx) })
                    }
                    className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <ProjectImagePickerField
                  label="Đường dẫn ảnh"
                  value={item.image}
                  onChange={(img) =>
                    onChange({
                      ...block,
                      items: block.items.map((it, i) => (i === idx ? { ...it, image: img } : it)),
                    })
                  }
                  onPick={() =>
                    onPickImage(item.image, (url) =>
                      onChange({
                        ...block,
                        items: block.items.map((it, i) => (i === idx ? { ...it, image: url } : it)),
                      }),
                    )
                  }
                />
                <input
                  type="text"
                  value={item.caption}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: block.items.map((it, i) =>
                        i === idx ? { ...it, caption: e.target.value } : it,
                      ),
                    })
                  }
                  placeholder="Chú thích ảnh"
                  className={inputCls}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...block,
                  items: [...block.items, { image: '', alt: '', caption: '' }],
                })
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
            >
              <Plus size={14} />
              Thêm ảnh thực tế
            </button>
          </div>
        </>
      )}
    </div>
  );
}
