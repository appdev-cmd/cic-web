'use client';

import React from 'react';
import { Check, Maximize2 } from 'lucide-react';
import type { ProjectPageBlock } from '@/features/projects/domain/projectLayoutContract';
import { ProjectBimModelViewer } from './ProjectBimModelViewer';
import { ProjectTimelineSteps } from './ProjectTimelineSteps';

interface ProjectBlockRendererProps {
  block: ProjectPageBlock;
  mode: 'section' | 'card';
  isEn?: boolean;
  disableMotion?: boolean;
  sidebarNode?: React.ReactNode;
  onOpenLightbox?: (image: { url: string; caption?: string }) => void;
}

function SectionHeading({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 border-l-4 border-orange-600 pl-4 mb-6">
      {children}
    </h2>
  );
}

export function ProjectBlockRenderer({
  block,
  mode,
  isEn = false,
  disableMotion = false,
  sidebarNode,
  onOpenLightbox,
}: ProjectBlockRendererProps) {
  const wrapSection = (content: React.ReactNode, anchorId?: string) => {
    if (mode === 'card') {
      return (
        <section id={anchorId || undefined} className="py-5 first:pt-0 last:pb-0">
          {content}
        </section>
      );
    }
    const surfaceClass =
      block.surface === 'soft'
        ? 'bg-slate-50 border-y border-slate-200/80'
        : 'bg-white';
    return (
      <section id={anchorId || undefined} className={`py-12 ${surfaceClass}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">{content}</div>
      </section>
    );
  };

  switch (block.type) {
    case 'overview': {
      const hasSidebar = mode === 'section' && block.showSidebar !== false && Boolean(sidebarNode);
      const body = (
        <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-4">
          {block.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          {block.image?.trim() ? (
            <figure className="pt-2">
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox?.({
                    url: block.image.trim(),
                    caption: block.imageCaption || block.imageAlt,
                  })
                }
                className="group relative block w-full overflow-hidden rounded-xl cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <img
                  src={block.image.trim()}
                  alt={block.imageAlt || block.heading}
                  referrerPolicy="no-referrer"
                  className="rounded-xl w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                />
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 size={12} />
                  {isEn ? 'Zoom' : 'Phóng to'}
                </span>
              </button>
              {block.imageCaption ? (
                <figcaption className="text-xs text-slate-500 mt-2">
                  {block.imageCaption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </div>
      );

      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          {hasSidebar ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 items-start">
              {body}
              {sidebarNode}
            </div>
          ) : (
            body
          )}
        </>,
      );
    }

    case 'timeline':
      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          <ProjectTimelineSteps steps={block.steps} disableMotion={disableMotion} />
        </>,
      );

    case 'model_timeline':
      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 items-start">
            <ProjectBimModelViewer
              title={block.viewerTitle}
              views={block.views}
              isEn={isEn}
              onOpenLightbox={onOpenLightbox}
            />
            <div className="lg:sticky lg:top-24">
              {block.timelineTitle ? (
                <h3 className="text-lg font-extrabold text-slate-950 mb-4">
                  {block.timelineTitle}
                </h3>
              ) : null}
              <ProjectTimelineSteps steps={block.steps} disableMotion={disableMotion} />
            </div>
          </div>
        </>,
        block.anchorId?.trim() || 'bim-mo-hinh',
      );

    case 'checklist':
      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          <ul className="space-y-3.5 text-sm sm:text-base text-slate-600 leading-relaxed">
            {block.items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-1 size-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>
                  {item.lead ? <strong className="text-slate-900">{item.lead} </strong> : null}
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
        </>,
      );

    case 'results_split':
      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-4 md:sticky md:top-24">
              {block.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {block.conclusionText ? (
                <p>
                  {block.conclusionLabel ? (
                    <strong className="text-slate-950">{block.conclusionLabel} </strong>
                  ) : null}
                  {block.conclusionText}
                </p>
              ) : null}
            </div>
            {block.image?.trim() ? (
              <figure>
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox?.({
                      url: block.image.trim(),
                      caption: block.imageCaption || block.imageAlt,
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-xl cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                >
                  <img
                    src={block.image.trim()}
                    alt={block.imageAlt || block.heading}
                    referrerPolicy="no-referrer"
                    className="rounded-xl w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                  />
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 size={12} />
                    {isEn ? 'Zoom' : 'Phóng to'}
                  </span>
                </button>
                {block.imageCaption ? (
                  <figcaption className="text-xs text-slate-500 mt-2">
                    {block.imageCaption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
          </div>
        </>,
      );

    case 'gallery': {
      const colsClass =
        block.columns === 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2';
      const isContain = block.fit === 'contain';
      return wrapSection(
        <>
          <SectionHeading>{block.heading}</SectionHeading>
          <div className={`grid ${colsClass} gap-4`}>
            {block.items.map((item, idx) => (
              <figure
                key={idx}
                className="rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50 flex flex-col"
              >
                {item.image?.trim() ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLightbox?.({
                        url: item.image.trim(),
                        caption: item.caption || item.alt,
                      })
                    }
                    className={`group relative block w-full overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                      isContain ? 'aspect-[3/4] bg-white p-2.5' : 'h-48'
                    }`}
                  >
                    <img
                      src={item.image.trim()}
                      alt={item.alt || item.caption}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full transition-transform duration-500 ${
                        isContain
                          ? 'object-contain group-hover:scale-[1.03]'
                          : 'object-cover group-hover:scale-105'
                      }`}
                    />
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-800 shadow-xs opacity-0 transition-opacity group-hover:opacity-100">
                      <Maximize2 size={11} />
                    </span>
                  </button>
                ) : (
                  <div
                    className={`flex items-center justify-center bg-slate-100 text-xs text-slate-400 ${
                      isContain ? 'aspect-[3/4]' : 'h-48'
                    }`}
                  >
                    {isEn ? 'No photo selected' : 'Chưa chọn ảnh'}
                  </div>
                )}
                {item.caption ? (
                  <figcaption className="p-3 text-xs text-slate-500 leading-relaxed">
                    {item.caption}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        </>,
      );
    }
  }
}
