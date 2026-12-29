'use client';

import type {
  OverviewHighlightsBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeBodyLead, typeH2, typeLabel } from '@/shared/components/Typography';
import { Reveal } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';
import { DiagnosticLedgerView } from './DiagnosticLedgerView';

interface OverviewHighlightsBlockProps {
  block: OverviewHighlightsBlock;
  accent: ServiceThemeAccent;
}

export function OverviewHighlightsBlock({ block, accent }: OverviewHighlightsBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';
  const panelStyle = block.panelStyle ?? 'dark';
  const hasStat = Boolean(block.statValue?.trim());
  const hasHighlights = Boolean(block.highlights && block.highlights.length > 0);
  const hasRightCol = hasStat || hasHighlights;

  if (panelStyle === 'diagnostic_ledger') {
    return <DiagnosticLedgerView block={block} accent={accent} />;
  }

  // Editorial layout (Sustainability `.s-overview`: left heading, right accented prose + clean list)
  if (panelStyle === 'editorial') {
    return (
      <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 overflow-x-clip ${surfaceClass}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.45fr] gap-10 lg:gap-16 items-start">
            <Reveal variant="up" distance="sm" className="lg:sticky lg:top-[calc(var(--public-header-height)+76px)]">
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
            </Reveal>

            <Reveal variant="up" distance="sm" delay={0.08} className="min-w-0 space-y-6">
              {block.introHtml && (
                <div
                  className={`border-l-[3px] pl-6 text-base sm:text-[17px] leading-[1.8] space-y-3 ${
                    isDark ? `${p.darkBorderLeft} text-slate-200` : `${p.accentBorderLeft} text-slate-700`
                  }`}
                >
                  <RichTextContent html={block.introHtml} tone={isDark ? 'inverse' : 'default'} />
                </div>
              )}

              {hasHighlights && (
                <div className={`pt-5 border-t ${isDark ? 'border-white/15' : 'border-slate-200'}`}>
                  {block.highlightsTitle && (
                    <span className={`block text-[11px] font-bold uppercase tracking-[0.12em] mb-3.5 ${isDark ? p.darkAccentText : p.eyebrow}`}>
                      {block.highlightsTitle}
                    </span>
                  )}
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                    {block.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className={`relative pl-5 text-[15px] leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-2.5 w-1.5 h-1.5 rounded-full ${isDark ? p.darkBulletDot : p.bulletDot}`}
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 overflow-x-clip ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="mb-9 max-w-[850px]">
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
        </Reveal>

        <div className={hasRightCol ? 'grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-10 lg:gap-14 items-center' : ''}>
          {block.introHtml && (
            <Reveal variant="left" distance="sm" className={`text-base leading-[1.75] max-w-[68ch] ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
              <RichTextContent html={block.introHtml} tone={isDark ? 'inverse' : 'default'} />
            </Reveal>
          )}

          {hasStat ? (
            <Reveal variant="right" distance="sm" delay={0.08} className={`border-t-2 ${p.accentBorderTop} pt-6`}>
              <strong className={`block text-6xl md:text-7xl font-normal tracking-[-0.04em] tabular-nums leading-none ${p.accentText}`}>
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
                  className={`inline-block mt-3 text-sm font-semibold border-b border-current pb-0.5 ${isDark ? p.darkAccentText : p.accentText}`}
                >
                  {block.statLinkLabel}
                </a>
              )}
            </Reveal>
          ) : hasHighlights && panelStyle === 'soft' ? (
            /* Soft Outcome Panel (Wind `.outcome-panel`) */
            <Reveal variant="right" distance="sm" delay={0.08} className={`p-7 sm:p-8 rounded-[6px] border-t-[3px] ${p.accentSoftBg} ${p.accentBorderTop}`}>
              {block.highlightsTitle && (
                <span className={`block text-[11px] font-bold uppercase tracking-[0.12em] mb-4 ${p.eyebrow}`}>
                  {block.highlightsTitle}
                </span>
              )}
              <ul className="space-y-3.5">
                {block.highlights.map((item, idx) => (
                  <li key={idx} className="relative pl-5 text-[15px] leading-relaxed text-slate-700 pb-3 border-b border-slate-200/80 last:border-b-0 last:pb-0">
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-2.5 w-1.5 h-1.5 rounded-full ${p.bulletDot}`}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : hasHighlights ? (
            /* Clean Slate Accent Box (replaces isolated dark `#0b1b36` box inside light sections) */
            <Reveal
              variant="right"
              distance="sm"
              delay={0.08}
              className={`p-7 sm:p-8 rounded-[6px] border border-t-[3px] shadow-2xs ${p.accentBorderTop} ${
                isDark
                  ? 'border-white/15 bg-white/5 text-white'
                  : 'border-slate-200/90 bg-slate-50/95 text-slate-900'
              }`}
            >
              {block.highlightsTitle && (
                <span
                  className={`block text-[11px] font-bold uppercase tracking-[0.12em] mb-4 ${
                    isDark ? p.darkAccentText : p.eyebrow
                  }`}
                >
                  {block.highlightsTitle}
                </span>
              )}
              <ul className={`divide-y ${isDark ? 'divide-white/15' : 'divide-slate-200/80'}`}>
                {block.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className={`py-3.5 first:pt-0 last:pb-0 text-[15px] leading-relaxed ${
                      isDark ? 'text-slate-100' : 'text-slate-700'
                    }`}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}
