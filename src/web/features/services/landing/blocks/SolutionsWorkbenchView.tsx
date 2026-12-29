'use client';

import { useState } from 'react';
import type {
  ServiceThemeAccent,
  SolutionsGroupBlock,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeH2, typeH3, typeLabel } from '@/shared/components/Typography';
import { Reveal } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';
import { WorkbenchArtifactSheet } from './WorkbenchArtifactSheet';

interface SolutionsWorkbenchViewProps {
  block: SolutionsGroupBlock;
  accent: ServiceThemeAccent;
}

export function SolutionsWorkbenchView({ block, accent }: SolutionsWorkbenchViewProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const [activeIdx, setActiveIdx] = useState(0);
  const items = block.items ?? [];

  const gridColsClass =
    items.length === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : items.length === 5
      ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
      : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6';

  return (
    <section
      id={block.id}
      className={`py-[72px] md:py-[88px] scroll-mt-32 border-t border-slate-200 ${surfaceClass}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div className="max-w-[760px]">
            {block.eyebrow && (
              <span className={`block ${typeLabel} mb-2.5 ${p.eyebrow}`}>{block.eyebrow}</span>
            )}
            {block.title && (
              <h2 className={`${typeH2} !normal-case text-slate-900`}>{block.title}</h2>
            )}
            {block.description && (
              <p className="mt-2.5 text-base leading-[1.65] text-slate-600 max-w-[60ch]">
                {block.description}
              </p>
            )}
          </div>
          {block.specCode && (
            <div className="text-[11.5px] text-slate-500 tracking-[0.04em] tabular-nums">
              {block.specCode}
            </div>
          )}
        </Reveal>

        <Reveal
          variant="up"
          distance="sm"
          delay={0.06}
          className="relative bg-white border border-slate-300 rounded-[3px]"
        >
          <span aria-hidden="true" className="pointer-events-none select-none absolute -top-1.5 -left-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>
          <span aria-hidden="true" className="pointer-events-none select-none absolute -top-1.5 -right-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>

          <div
            role="tablist"
            aria-label={block.title || 'Hạng mục tư vấn'}
            className={`grid ${gridColsClass} bg-slate-100 border-b border-slate-300`}
          >
            {items.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveIdx(idx)}
                  className={`border-r last:border-r-0 border-b lg:border-b-0 border-slate-200 border-t-[3px] px-3.5 pt-3.5 pb-3 text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-white border-t-orange-600 text-slate-900'
                      : 'border-t-transparent bg-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`block text-[11px] font-bold mb-1 tabular-nums ${
                      active ? 'text-orange-600' : 'text-slate-400'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="block text-[13px] font-bold leading-[1.3]">
                    {item.tabShortTitle || item.title}
                  </span>
                </button>
              );
            })}
          </div>

          {items.map((item, idx) => {
            const active = idx === activeIdx;
            const hasSheet = Boolean(item.workbenchSheet);
            return (
              <article
                key={item.id}
                role="tabpanel"
                aria-hidden={!active}
                className={
                  active
                    ? hasSheet
                      ? 'grid grid-cols-1 lg:grid-cols-[0.94fr_1.12fr]'
                      : 'block'
                    : 'hidden'
                }
              >
                <div className="min-w-0 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
                  <h3 className={`${typeH3} !text-[1.28rem] text-slate-900`}>{item.title}</h3>
                  {item.bodyHtml && (
                    <div className="mt-2.5 text-[15px] leading-[1.65] text-slate-600 [&_p:last-child]:mb-0">
                      <RichTextContent html={item.bodyHtml} />
                    </div>
                  )}

                  {item.bullets && item.bullets.length > 0 && (
                    <ul className="mt-5 flex flex-col gap-2.5">
                      {item.bullets.map((b, bIdx) => (
                        <li
                          key={bIdx}
                          className="relative pl-[18px] text-[14px] leading-[1.52] text-slate-700"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-0 text-orange-600 font-black"
                          >
                            –
                          </span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.deliverables && item.deliverables.length > 0 && (
                    <div className="mt-6 pt-5 border-t border-slate-200">
                      <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500 mb-2.5">
                        {item.deliverablesHeading || 'Hồ sơ bàn giao'}
                      </div>
                      <div className="divide-y divide-dashed divide-slate-200">
                        {item.deliverables.map((doc, dIdx) => {
                          const isExternal = /^https?:\/\//i.test(doc.href ?? '');
                          return (
                            <div
                              key={dIdx}
                              className="grid grid-cols-[64px_1fr] gap-2.5 py-1.5 text-[13px] text-slate-700"
                            >
                              <span className="text-[11.5px] font-bold text-orange-700 tabular-nums">
                                {doc.code}
                              </span>
                              {doc.href ? (
                                <a
                                  href={doc.href}
                                  target={isExternal ? '_blank' : undefined}
                                  rel={isExternal ? 'noopener noreferrer' : undefined}
                                  className="text-orange-700 font-bold underline underline-offset-2 hover:text-orange-800"
                                >
                                  {doc.text}
                                </a>
                              ) : (
                                <span>{doc.text}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {item.workbenchSheet && (
                  <div className="min-w-0 p-6 sm:p-8 bg-slate-50 flex flex-col justify-center">
                    <WorkbenchArtifactSheet sheet={item.workbenchSheet} />
                  </div>
                )}
              </article>
            );
          })}
        </Reveal>

        {block.footnoteHtml && (
          <Reveal
            variant="fade"
            delay={0.1}
            className="mt-[18px] text-[13.5px] text-slate-500 max-w-[82ch] [&_a]:text-orange-700 [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-[3px] [&_p:last-child]:mb-0"
          >
            <RichTextContent html={block.footnoteHtml} />
          </Reveal>
        )}
      </div>
    </section>
  );
}
