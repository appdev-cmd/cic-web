'use client';

import type {
  MetricsTableBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface MetricsTableBlockProps {
  block: MetricsTableBlock;
  accent: ServiceThemeAccent;
}

export function MetricsTableBlock({ block, accent }: MetricsTableBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';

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
          {block.description && (
            <p className={`mt-3 text-base leading-relaxed max-w-[68ch] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.description}
            </p>
          )}
        </div>

        {/* Display mode: table */}
        {block.displayMode === 'table' && (block.tableRows?.length ?? 0) > 0 && (
          <div className="overflow-x-auto rounded-[10px] border border-white/10">
            <table className="w-full min-w-[620px] border-collapse text-sm leading-relaxed">
              {block.tableCaption && (
                <caption className={`text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-300 bg-slate-900/60' : 'text-slate-500 bg-slate-50'}`}>
                  {block.tableCaption}
                </caption>
              )}
              {(block.tableHeaders?.length ?? 0) > 0 && (
                <thead>
                  <tr className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-slate-100 text-slate-800'}>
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
                    className={`border-b last:border-b-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-5 py-4 align-top ${
                          cIdx === 0
                            ? `whitespace-nowrap font-bold ${isDark ? p.heroAccentText : p.accentText}`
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
          </div>
        )}

        {/* Display mode: stats */}
        {block.displayMode === 'stats' && (block.stats?.length ?? 0) > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
            {block.stats!.map((stat, idx) => (
              <div
                key={idx}
                className={`border-l-2 pl-6 ${isDark ? 'border-cyan-300/80' : p.accentBorderLeft}`}
              >
                <strong className={`block text-3xl sm:text-4xl font-black tracking-[-0.03em] tabular-nums leading-none ${isDark ? p.heroAccentText : p.accentText}`}>
                  {stat.value}
                </strong>
                <span className={`block mt-3 text-sm font-medium leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Display mode: tags */}
        {block.displayMode === 'tags' && (block.tags?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-2.5">
            {block.tags!.map((tag, idx) => (
              <span
                key={idx}
                className={`px-4 py-2.5 rounded-[8px] border text-sm font-medium ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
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
