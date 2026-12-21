'use client';

import type {
  OverviewHighlightsBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeBodyLead, typeH2, typeLabel } from '@/shared/components/Typography';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface OverviewHighlightsBlockProps {
  block: OverviewHighlightsBlock;
  accent: ServiceThemeAccent;
}

export function OverviewHighlightsBlock({ block, accent }: OverviewHighlightsBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';
  const hasStat = Boolean(block.statValue?.trim());
  const hasHighlights = Boolean(block.highlights && block.highlights.length > 0);
  const hasRightCol = hasStat || hasHighlights;

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-[850px]">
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
        </div>

        <div className={hasRightCol ? 'grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-10 lg:gap-14 items-center' : ''}>
          {block.introHtml && (
            <div className={`text-base leading-[1.7] max-w-[68ch] ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
              <RichTextContent html={block.introHtml} />
            </div>
          )}

          {hasStat ? (
            <div className={`border-t-2 ${p.accentBorderTop} pt-6`}>
              <strong className={`block text-5xl md:text-6xl font-black tracking-[-0.03em] tabular-nums leading-none ${p.accentText}`}>
                {block.statValue}
              </strong>
              {block.statCaption && (
                <p className={`mt-4 ${typeBodyLead} ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {block.statCaption}
                </p>
              )}
              {block.statLinkLabel && block.statLinkHref && (
                <a
                  href={block.statLinkHref}
                  className={`inline-block mt-3 text-sm font-bold border-b border-current pb-0.5 ${isDark ? p.darkAccentText : p.accentText}`}
                >
                  {block.statLinkLabel}
                </a>
              )}
            </div>
          ) : hasHighlights ? (
            <div className={`p-7 rounded-[10px] border-t-4 shadow-md text-white ${accent === 'green' ? 'bg-[#092e2a]' : 'bg-[#0b1b36]'} ${p.accentBorderTop}`}>
              {block.highlightsTitle && (
                <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 mb-4">
                  {block.highlightsTitle}
                </span>
              )}
              <ul className="space-y-3.5">
                {block.highlights.map((item, idx) => (
                  <li key={idx} className="relative pl-6 text-[15px] leading-relaxed text-slate-100">
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-2 w-2 h-2 border-2 rounded-[2px] ${p.bulletSquareBorder}`}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
