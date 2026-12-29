'use client';

import type {
  MetricsTableBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';
import { MonumentalProofView } from './MonumentalProofView';

interface MetricsTableBlockProps {
  block: MetricsTableBlock;
  accent: ServiceThemeAccent;
}

export function MetricsTableBlock({ block, accent }: MetricsTableBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';

  if (block.displayMode === 'monumental_proof') {
    return <MonumentalProofView block={block} accent={accent} />;
  }

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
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
          {block.description && (
            <p className={`mt-3 text-base leading-relaxed max-w-[68ch] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.description}
            </p>
          )}
        </Reveal>

        {/* Display mode: table */}
        {block.displayMode === 'table' && (block.tableRows?.length ?? 0) > 0 && (
          <Reveal variant="up" distance="sm" delay={0.08} className="overflow-x-auto rounded-[8px] border border-white/10">
            <table className="w-full min-w-[620px] border-collapse text-sm leading-relaxed">
              {block.tableCaption && (
                <caption className={`text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-300 bg-slate-900/60' : 'text-slate-500 bg-slate-50'}`}>
                  {block.tableCaption}
                </caption>
              )}
              {(block.tableHeaders?.length ?? 0) > 0 && (
                <thead>
                  <tr className={isDark ? 'bg-[#13294b] text-slate-200' : 'bg-slate-100 text-slate-800'}>
                    {block.tableHeaders!.map((header, idx) => (
                      <th key={idx} className={`text-left px-5 py-4 font-semibold border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {block.tableRows!.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={`border-b last:border-b-0 ${isDark ? 'border-slate-700/70' : 'border-slate-200'}`}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-5 py-4 align-top ${
                          cIdx === 0
                            ? `whitespace-nowrap font-bold ${isDark ? p.darkAccentText : p.accentText}`
                            : isDark
                            ? 'text-slate-200'
                            : 'text-slate-600'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        )}

        {/* Display mode: checklist (Wind `.dark .check-list` — 2-column technical standards) */}
        {block.displayMode === 'checklist' && (block.checklist?.length ?? 0) > 0 && (
          <div role="list" className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-7">
            {block.checklist!.map((item, idx) => (
              <RevealItem
                role="listitem"
                key={idx}
                index={idx}
                columns={2}
                step={0.07}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className={`relative pl-7 pb-5 border-b ${
                  isDark ? 'border-white/15' : 'border-slate-200'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-2 w-2.5 h-2.5 border-2 rounded-[2px] ${
                    isDark ? p.darkBulletSquareBorder : p.bulletSquareBorder
                  }`}
                />
                {item.title && (
                  <strong className={`block text-base font-bold mb-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {item.title}
                  </strong>
                )}
                <span className={`text-[15px] leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                  {item.text}
                </span>
              </RevealItem>
            ))}
          </div>
        )}

        {/* Display mode: stats */}
        {block.displayMode === 'stats' && (block.stats?.length ?? 0) > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
            {block.stats!.map((stat, idx) => (
              <RevealItem
                key={idx}
                index={idx}
                columns={3}
                step={0.08}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className={`border-l-2 pl-6 ${isDark ? p.darkBorderLeft : p.accentBorderLeft}`}
              >
                <strong className={`block text-3xl sm:text-4xl font-black tracking-[-0.03em] tabular-nums leading-none ${isDark ? p.heroAccentText : p.accentText}`}>
                  {stat.value}
                </strong>
                <span className={`block mt-3 text-sm font-medium leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                  {stat.label}
                </span>
              </RevealItem>
            ))}
          </div>
        )}

        {/* Display mode: tags */}
        {block.displayMode === 'tags' && (block.tags?.length ?? 0) > 0 && (
          <Reveal variant="up" distance="sm" delay={0.08} className="flex flex-wrap gap-3">
            {block.tags!.map((tag, idx) => (
              <span
                key={idx}
                className={`px-5 py-3 rounded-[4px] border text-[15px] font-medium ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-slate-100'
                    : 'border-slate-200 bg-slate-50/80 text-slate-800'
                }`}
              >
                {tag}
              </span>
            ))}
          </Reveal>
        )}

        {block.footnote && (
          <p className={`mt-6 text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {block.footnote}
          </p>
        )}
      </div>
    </section>
  );
}
