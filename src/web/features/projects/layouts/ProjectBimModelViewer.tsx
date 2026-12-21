'use client';

import React, { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { ProjectModelView } from '@/features/projects/domain/projectLayoutContract';

interface ProjectBimModelViewerProps {
  title?: string;
  views: readonly ProjectModelView[];
  isEn?: boolean;
  onOpenLightbox?: (image: { url: string; caption?: string }) => void;
}

export function ProjectBimModelViewer({
  title,
  views,
  isEn = false,
  onOpenLightbox,
}: ProjectBimModelViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < views.length ? activeIndex : 0;
  const activeView = views[safeIndex];

  if (views.length === 0) {
    return (
      <div className="bg-[#101c31] text-white rounded-2xl p-6 text-center text-sm text-slate-300">
        {isEn ? 'No project model perspectives configured yet.' : 'Chưa có hình phối cảnh mô hình dự án.'}
      </div>
    );
  }

  return (
    <div className="bg-[#101c31] text-white rounded-2xl p-4 sm:p-5 shadow-md">
      {title ? <h3 className="text-base font-bold mb-3">{title}</h3> : null}

      <figure className="relative group">
        {activeView?.image?.trim() ? (
          <button
            type="button"
            onClick={() =>
              onOpenLightbox?.({
                url: activeView.image.trim(),
                caption: activeView.caption || activeView.alt || activeView.label,
              })
            }
            aria-label={
              isEn
                ? `Enlarge ${activeView.label}`
                : `Phóng to ${activeView.label}`
            }
            className="relative block w-full overflow-hidden rounded-lg bg-[#0b172a] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <img
              src={activeView.image.trim()}
              alt={activeView.alt || activeView.label}
              referrerPolicy="no-referrer"
              className="rounded-lg w-full aspect-[16/10] object-contain bg-[#0b172a]"
            />
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 opacity-0 transition-opacity group-hover:opacity-100">
              <Maximize2 size={12} />
              {isEn ? 'Zoom' : 'Phóng to'}
            </span>
          </button>
        ) : (
          <div className="flex aspect-[16/10] w-full items-center justify-center rounded-lg bg-[#0b172a] text-xs text-slate-400">
            {isEn ? 'Image not selected yet' : 'Chưa chọn ảnh phối cảnh'}
          </div>
        )}
        {activeView?.caption ? (
          <figcaption className="mt-2.5 text-center text-xs text-slate-300">
            {activeView.caption}
          </figcaption>
        ) : null}
      </figure>

      {views.length > 1 ? (
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {views.map((view, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={`${view.label}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'bg-white text-slate-900 hover:bg-slate-100'
                }`}
              >
                {view.label || `${isEn ? 'View' : 'Góc nhìn'} ${idx + 1}`}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
