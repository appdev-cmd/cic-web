'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ProjectModelView } from '@/features/projects/domain/projectLayoutContract';
import { ImageLinkFieldInput } from '@/shared/components/media/ImageLinkFieldInput';
import { ProjectImagePickerField } from './ProjectMetaFields';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-orange-500';
const labelCls = 'mb-1 block text-[11px] font-bold text-slate-700';

interface ProjectModelViewsEditorProps {
  views: ProjectModelView[];
  onChange: (next: ProjectModelView[]) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

export function ProjectModelViewsEditor({
  views,
  onChange,
  onPickImage,
}: ProjectModelViewsEditorProps) {
  const updateAt = (idx: number, patch: Partial<ProjectModelView>) =>
    onChange(views.map((v, i) => (i === idx ? { ...v, ...patch } : v)));

  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-200">
      <span className={labelCls}>Các góc nhìn mô hình ({views.length})</span>
      {views.map((view, idx) => (
        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-orange-700">Góc nhìn #{idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(views.filter((_, i) => i !== idx))}
              className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              aria-label="Xóa góc nhìn"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <input
            type="text"
            value={view.label}
            onChange={(e) => updateAt(idx, { label: e.target.value })}
            placeholder="Tên nút (VD: Phối cảnh góc)"
            className={inputCls}
          />
          <ProjectImagePickerField
            label="Ảnh phối cảnh"
            value={view.image}
            onChange={(image) => updateAt(idx, { image })}
            onPick={() => onPickImage(view.image, (url) => updateAt(idx, { image: url }))}
          />
          <input
            type="text"
            value={view.caption}
            onChange={(e) => updateAt(idx, { caption: e.target.value })}
            placeholder="Chú thích (tùy chọn)"
            className={inputCls}
          />
          <ImageLinkFieldInput
            value={view.href || ''}
            onChange={(href) => updateAt(idx, { href })}
            inputClassName={`${inputCls} font-mono`}
            labelClassName="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-700"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...views,
            { label: `Góc nhìn ${views.length + 1}`, image: '', alt: '', caption: '', href: '' },
          ])
        }
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
      >
        <Plus size={14} />
        Thêm góc nhìn
      </button>
    </div>
  );
}
