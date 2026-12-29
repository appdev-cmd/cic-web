'use client';

import type {
  MetricsTableBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface MonumentalProofViewProps {
  block: MetricsTableBlock;
  accent: ServiceThemeAccent;
}

export function MonumentalProofView({ block, accent }: MonumentalProofViewProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const metrics = block.proofMetrics ?? [];
  const ecoRows = block.ecosystemRows ?? [];

  return (
    <section id={block.id} className={`py-[72px] md:py-[88px] scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="max-w-[720px] mb-9">
          {block.eyebrow && (
            <span className={`block ${typeLabel} mb-3 ${p.eyebrow}`}>{block.eyebrow}</span>
          )}
          {block.title && (
            <h2 className={`${typeH2} !normal-case text-slate-900`}>{block.title}</h2>
          )}
          {block.description && (
            <p className="mt-3 text-base leading-[1.65] text-slate-600 max-w-[60ch]">
              {block.description}
            </p>
          )}
        </Reveal>

        {metrics.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t-2 border-slate-900 border-b border-slate-300">
            {metrics.map((metric, idx) => {
              const suffix = metric.valueSuffix?.trim() ?? '';
              const isWordSuffix = /[a-zA-ZÀ-ỹ]/.test(suffix);

              return (
                <div
                  key={idx}
                  className="py-7 pr-5 lg:py-8 lg:px-6 lg:first:pl-0 lg:last:pr-0 border-b lg:border-b-0 lg:border-r lg:last:border-r-0 border-slate-200"
                >
                  <RevealItem
                    index={idx}
                    columns={4}
                    step={0.08}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                  >
                    <div className="flex items-center gap-2 mb-3.5" aria-hidden="true">
                      <span className="text-[11px] font-bold tracking-[0.08em] text-orange-600 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="h-px w-5 bg-orange-500/50" />
                    </div>
                    <strong className="flex items-baseline whitespace-nowrap text-[clamp(2.15rem,3.5vw,3rem)] font-light tracking-[-0.03em] text-slate-900 leading-none mb-3.5 tabular-nums">
                      <span>{metric.valueMain.trim()}</span>
                      {suffix && (
                        <em
                          className={
                            isWordSuffix
                              ? 'not-italic ml-2.5 text-[0.46em] font-medium tracking-[0.01em] text-orange-600 leading-none'
                              : 'not-italic ml-1.5 text-[0.68em] font-light text-orange-600 -translate-y-[0.16em] leading-none select-none'
                          }
                        >
                          {suffix}
                        </em>
                      )}
                    </strong>
                    <p className="text-[13.5px] leading-[1.52] text-slate-600">{metric.description}</p>
                  </RevealItem>
                </div>
              );
            })}
          </div>
        )}

        {ecoRows.length > 0 && (
          <Reveal
            variant="up"
            distance="sm"
            delay={0.08}
            className="mt-8 border-y border-slate-300 divide-y divide-slate-200"
          >
            {ecoRows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-[310px_1fr] gap-2.5 md:gap-7 py-[18px] items-center"
              >
                <div>
                  <strong className="block text-[13.5px] text-slate-900">{row.title}</strong>
                  {row.subtitle && (
                    <span className="block text-[12px] text-slate-500 mt-0.5">{row.subtitle}</span>
                  )}
                </div>
                <div
                  className={`flex flex-wrap gap-x-[18px] gap-y-2 text-[14.5px] font-bold ${
                    row.highlight ? 'text-orange-700' : 'text-slate-800'
                  }`}
                >
                  {row.items.map((item, iIdx) => (
                    <span key={iIdx} className="inline-flex items-center">
                      <span>{item}</span>
                      {iIdx < row.items.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="ml-[18px] font-light text-slate-300 select-none"
                        >
                          /
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </Reveal>
        )}

        {block.footnote && (
          <p className="mt-6 text-xs leading-relaxed text-slate-500">{block.footnote}</p>
        )}
      </div>
    </section>
  );
}
