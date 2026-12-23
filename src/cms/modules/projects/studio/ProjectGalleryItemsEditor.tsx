'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ProjectGalleryItem } from '@/features/projects/domain/projectLayoutContract';
import { ImageLinkFieldInput } from '@/shared/components/media/ImageLinkFieldInput';
import { ProjectImagePickerField } from './ProjectMetaFields';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-orange-500';

interface ProjectGalleryItemsEditorProps {
  items: ProjectGalleryItem[];
  onChange: (next: ProjectGalleryItem[]) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

export function ProjectGalleryItemsEditor({
  items,
  onChange,
  onPickImage,
}: ProjectGalleryItemsEditorProps) {
  const updateAt = (idx: number, patch: Partial<ProjectGalleryItem>) =>
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => (
        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-orange-700">Ảnh #{idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              aria-label="Xóa ảnh"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <ProjectImagePickerField
            label="Đường dẫn ảnh"
            value={item.image}
            onChange={(image) => updateAt(idx, { image })}
            onPick={() => onPickImage(item.image, (url) => updateAt(idx, { image: url }))}
          />
          <input
            type="text"
            value={item.caption}
            onChange={(e) => updateAt(idx, { caption: e.target.value })}
            placeholder="Chú thích ảnh"
            className={inputCls}
          />
          <ImageLinkFieldInput
            value={item.href || ''}
            onChange={(href) => updateAt(idx, { href })}
            inputClassName={`${inputCls} font-mono`}
            labelClassName="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-700"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, { image: '', alt: '', caption: '', href: '' }])}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
      >
        <Plus size={14} />
        Thêm ảnh thực tế
      </button>
    </div>
  );
}
