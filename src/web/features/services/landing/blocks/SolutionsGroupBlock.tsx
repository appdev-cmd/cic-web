'use client';

import { useState } from 'react';
import { ArrowDownRight, Plus } from 'lucide-react';
import type {
  ServiceThemeAccent,
  SolutionsGroupBlock,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { LinkedImageFrame } from '@/shared/components/media/LinkedImageFrame';
import { typeH2, typeH3, typeH4, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';
import { EditorialFaqView } from './EditorialFaqView';
import { SectorMatrix2x2View } from './SectorMatrix2x2View';
import { SolutionsWorkbenchView } from './SolutionsWorkbenchView';

interface SolutionsGroupBlockProps {
  block: SolutionsGroupBlock;
  accent: ServiceThemeAccent;
  onOpenLightbox?: (img: { url: string; caption?: string }) => void;
}

function getSolutionsGridLayout(count: number, featuredFirst?: boolean, isReasons = false) {
  if (isReasons) {
    if (count === 4) {
      return { gridClass: 'grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-10', getSpanClass: () => '' };
    }
    if (count === 5) {
      return {
        gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-x-12 gap-y-10',
        getSpanClass: (idx: number) => (idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3'),
      };
    }
    return {
      gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-10',
      getSpanClass: () => '',
    };
  }
  if (count === 2) {
    return { gridClass: 'grid-cols-1 md:grid-cols-2 gap-6', getSpanClass: () => '' };
  }
  if (count === 4 && !featuredFirst) {
    return { gridClass: 'grid-cols-1 md:grid-cols-2 gap-6', getSpanClass: () => '' };
  }
  if (count === 5 && !featuredFirst) {
    return {
      gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6',
      getSpanClass: (idx: number) => (idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3'),
    };
  }
  if (featuredFirst && count === 7) {
    return {
      gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6',
      getSpanClass: (idx: number) => {
        if (idx === 0) return 'md:col-span-2 lg:col-span-4';
        if (idx < 5) return 'lg:col-span-2';
        return 'lg:col-span-3';
      },
    };
  }
  return {
    gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6',
    getSpanClass: (idx: number) => (featuredFirst && idx === 0 ? 'lg:col-span-2' : ''),
  };
}

export function SolutionsGroupBlock({
  block,
  accent,
  onOpenLightbox,
}: SolutionsGroupBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';
  const [activeTabIdx, setActiveTabIdx] = useState(0);

  const items = block.items ?? [];
  const activeItem = items[activeTabIdx] ?? items[0];
  const gridVariant = block.gridVariant ?? 'cards';

  if (block.displayMode === 'workbench') {
    return <SolutionsWorkbenchView block={block} accent={accent} />;
  }

  if (block.displayMode === 'editorial_faq') {
    return <EditorialFaqView block={block} accent={accent} />;
  }

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="mb-10 max-w-[850px]">
          {block.eyebrow && (
            <span className={`block ${typeLabel} mb-3 ${isDark ? p.darkAccentText : p.eyebrow}`}>
              {block.eyebrow}
            </span>
          )}
          {block.title && (
            <h2 className={`${typeH2} !normal-case ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {block.title}
            </h2>
          )}
          {block.description && (
            <p className={`mt-3 text-base leading-relaxed max-w-[68ch] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.description}
            </p>
          )}
        </Reveal>

        {/* Mode: Tabs */}
        {block.displayMode === 'tabs' && items.length > 0 && activeItem && (
          <Reveal variant="up" distance="sm" delay={0.06} className="bg-white border border-slate-200 rounded-[8px] overflow-hidden shadow-xs">
            <div
              role="tablist"
              aria-label={block.title || 'Danh sách giải pháp'}
              className="flex overflow-x-auto bg-slate-100 border-b border-slate-200"
            >
              {items.map((item, idx) => {
                const selected = idx === activeTabIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTabIdx(idx)}
                    className={`flex-1 min-w-[140px] px-4 py-4 text-sm font-bold border-b-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? `bg-white ${p.accentText} ${p.tabActiveBorder}`
                        : 'border-b-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.title}
                  </button>
                );
              })}
            </div>

            <Reveal
              key={activeItem.id}
              trigger="mount"
              variant="fade"
              duration={MOTION_DURATION.fast}
              className="p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-8 items-center"
            >
              <div className="min-w-0">
                {activeItem.subtitle && (
                  <span className={`inline-block text-[11px] font-bold uppercase tracking-widest mb-2 ${p.eyebrow}`}>
                    {activeItem.subtitle}
                  </span>
                )}
                <h3 className={`${typeH3} text-slate-900 mb-3`}>{activeItem.title}</h3>
                {activeItem.bodyHtml && (
                  <div className="text-base leading-[1.65] text-slate-600 mb-4">
                    <RichTextContent html={activeItem.bodyHtml} />
                  </div>
                )}
                {activeItem.bullets && activeItem.bullets.length > 0 && (
                  <ul className="space-y-2.5 mt-4">
                    {activeItem.bullets.map((b, i) => (
                      <li key={i} className="relative pl-6 text-[15px] leading-relaxed text-slate-700">
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-2 w-2 h-2 border-2 rounded-[2px] ${p.bulletSquareBorder}`}
                        />
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {activeItem.image && (
                <figure className="flex flex-col">
                  <LinkedImageFrame
                    alt={activeItem.imageCaption || activeItem.title}
                    href={activeItem.href}
                    onZoom={() =>
                      onOpenLightbox?.({
                        url: activeItem.image!,
                        caption: activeItem.imageCaption || activeItem.title,
                      })
                    }
                    className="rounded-[8px] border border-slate-200 bg-slate-50"
                    badgePosition="bottom-right"
                    badgeVariant="dark"
                  >
                    <img
                      src={activeItem.image}
                      alt={activeItem.imageCaption || activeItem.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </LinkedImageFrame>
                  {activeItem.imageCaption && (
                    <figcaption className="mt-2 px-2 text-center text-[13px] italic leading-snug text-slate-500">
                      {activeItem.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}
            </Reveal>
          </Reveal>
        )}

        {/* Mode: Grid — 4 editorial variants (no repetitive Layers icon!) */}
        {block.displayMode === 'grid' && items.length > 0 && (() => {
          if (gridVariant === 'matrix_2x2') {
            return <SectorMatrix2x2View items={items} />;
          }
          const layout = getSolutionsGridLayout(items.length, block.featuredFirst, gridVariant === 'reasons');

          // Variant 1: Editorial Reasons (`.reasons-grid` — pure left accent line, no card box!)
          if (gridVariant === 'reasons') {
            return (
              <div className={`grid ${layout.gridClass}`}>
                {items.map((item, idx) => (
                  <RevealItem
                    as="article"
                    key={item.id}
                    index={idx}
                    columns={3}
                    step={0.07}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className={`border-l-2 pl-6 ${layout.getSpanClass(idx)} ${
                      isDark ? p.darkBorderLeft : p.accentBorderLeft
                    }`}
                  >
                    {item.subtitle && (
                      <span className={`block text-[11px] font-bold uppercase tracking-[0.12em] mb-1.5 ${isDark ? p.darkAccentText : p.eyebrow}`}>
                        {item.subtitle}
                      </span>
                    )}
                    <h3 className={`${typeH4} mb-2.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {item.title}
                    </h3>
                    {item.bodyHtml && (
                      <div className={`text-[15px] leading-[1.7] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        <RichTextContent html={item.bodyHtml} tone={isDark ? 'inverse' : 'default'} />
                      </div>
                    )}
                  </RevealItem>
                ))}
              </div>
            );
          }

          // Variant 2: Sectors (`.sector-card` — flat muted surface + top accent bar)
          if (gridVariant === 'sectors') {
            return (
              <div className={`grid ${layout.gridClass}`}>
                {items.map((item, idx) => (
                  <RevealItem
                    as="article"
                    key={item.id}
                    index={idx}
                    columns={3}
                    step={0.07}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className={`border-t-2 p-6 sm:p-7 ${layout.getSpanClass(idx)} ${p.accentBorderTop} ${
                      block.surface === 'soft' ? 'bg-white' : 'bg-slate-50/90'
                    }`}
                  >
                    <span className={`inline-block text-xs font-black tracking-[0.12em] tabular-nums mb-4 ${p.eyebrow}`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className={`${typeH4} mb-2.5 text-slate-900`}>{item.title}</h3>
                    {item.bodyHtml && (
                      <div className="text-sm leading-relaxed text-slate-600">
                        <RichTextContent html={item.bodyHtml} />
                      </div>
                    )}
                    {item.bullets && item.bullets.length > 0 && (
                      <ul className="space-y-1.5 mt-3">
                        {item.bullets.map((b, i) => (
                          <li key={i} className="relative pl-4 text-sm text-slate-600">
                            <span aria-hidden="true" className={`absolute left-0 top-2 w-1.5 h-1.5 rounded-full ${p.bulletDot}`} />
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </RevealItem>
                ))}
              </div>
            );
          }

          // Variant 3: Directory (`.s-service-nav` — clean clickable jump tiles to `#giai-phap-1..6`)
          if (gridVariant === 'directory') {
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item, idx) => {
                  const content = (
                    <>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className={`text-xs font-black tracking-[0.1em] tabular-nums ${p.eyebrow}`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {item.href && (
                          <ArrowDownRight
                            size={16}
                            className={`text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5 ${p.accentTextHover}`}
                          />
                        )}
                      </div>
                      <h3 className="text-[17px] font-bold leading-snug text-slate-900 mb-1.5">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <span className="block text-[13px] font-medium text-slate-500">
                          {item.subtitle}
                        </span>
                      )}
                    </>
                  );

                  const cardCls =
                    `group block h-full rounded-[8px] border border-slate-200 bg-white p-5 sm:p-6 transition-all hover:-translate-y-0.5 hover:shadow-sm ${p.accentBorder.replace('border-', 'hover:border-')}`;

                  return (
                    <RevealItem key={item.id} index={idx} columns={3} step={0.06} variant="up" distance="sm" duration={MOTION_DURATION.card} className="h-full">
                      {item.href ? (
                        <a href={item.href} className={cardCls}>
                          {content}
                        </a>
                      ) : (
                        <article className={cardCls}>
                          {content}
                        </article>
                      )}
                    </RevealItem>
                  );
                })}
              </div>
            );
          }

          // Variant 4: Crisp Editorial Cards (`.cost-services` / `.tech-card`)
          return (
            <div className={`grid ${layout.gridClass}`}>
              {items.map((item, idx) => {
                const isFeaturedCard = Boolean(block.featuredFirst && idx === 0);
                const spanClass = layout.getSpanClass(idx);
                return (
                  <RevealItem
                    as="article"
                    key={item.id}
                    index={idx}
                    columns={3}
                    step={0.07}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className={`rounded-[6px] p-6 sm:p-7 border transition-shadow ${spanClass} ${
                      isFeaturedCard
                        ? `bg-orange-50/65 border-orange-200/90 border-t-[3px] ${p.accentBorderTop} shadow-2xs`
                        : 'bg-white border-slate-200 hover:shadow-sm'
                    }`}
                  >
                    <span
                      className={`inline-block text-xs font-black tracking-[0.12em] tabular-nums mb-4 ${p.eyebrow}`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {item.subtitle && (
                      <span className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${p.eyebrow}`}>
                        {item.subtitle}
                      </span>
                    )}
                    <h3 className={`${typeH4} mb-2.5 text-slate-900`}>
                      {item.title}
                    </h3>
                    {item.bodyHtml && (
                      <div
                        className={`text-sm leading-relaxed [&_p:last-child]:mb-0 ${
                          isFeaturedCard ? 'text-slate-700' : 'text-slate-600'
                        }`}
                      >
                        <RichTextContent html={item.bodyHtml} />
                      </div>
                    )}
                  </RevealItem>
                );
              })}
            </div>
          );
        })()}

        {/* Mode: Accordion */}
        {block.displayMode === 'accordion' && items.length > 0 && (
          <Reveal variant="up" distance="sm" delay={0.06} className="border-t border-slate-200 divide-y divide-slate-200">
            {items.map((item) => (
              <details key={item.id} className="group">
                <summary className="list-none flex items-center justify-between gap-6 py-5 px-2 cursor-pointer">
                  <span className={`${typeH3} text-lg sm:text-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {item.title}
                  </span>
                  <span className={`w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center shrink-0 transition-transform group-open:rotate-45 ${p.accentText}`}>
                    <Plus size={15} />
                  </span>
                </summary>
                <div className={`pb-6 px-2 max-w-[68ch] text-base leading-[1.65] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {item.bodyHtml && (
                    <RichTextContent html={item.bodyHtml} tone={isDark ? 'inverse' : 'default'} />
                  )}
                  {item.bullets && item.bullets.length > 0 && (
                    <ul className="space-y-2 mt-3">
                      {item.bullets.map((b, i) => (
                        <li key={i} className="relative pl-5 text-[15px]">
                          <span aria-hidden="true" className={`absolute left-0 top-2.5 w-1.5 h-1.5 rounded-full ${p.bulletDot}`} />
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}
