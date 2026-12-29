'use client';

import type {
  MetricsTableBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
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
    <section id={block.id} className={`py-[72px] md:py-[88px] scroll-mt-24 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-[720px] mb-9">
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
        </div>

        {metrics.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t-2 border-slate-900 border-b border-slate-300">
            {metrics.map((metric, idx) => (
              <div
                key={idx}
                className="py-7 pr-5 lg:py-8 lg:px-6 lg:first:pl-0 lg:last:pr-0 border-b lg:border-b-0 lg:border-r lg:last:border-r-0 border-slate-200"
              >
                <strong className="block text-[clamp(2.15rem,3.6vw,3.1rem)] font-light tracking-[-0.03em] text-slate-900 leading-none mb-3 tabular-nums">
                  {metric.valueMain}
                  {metric.valueSuffix && (
                    <em className="not-italic font-bold text-orange-600">{metric.valueSuffix}</em>
                  )}
                </strong>
                <p className="text-[13.5px] leading-[1.52] text-slate-600">{metric.description}</p>
              </div>
            ))}
          </div>
        )}

        {ecoRows.length > 0 && (
          <div className="mt-8 border-y border-slate-300 divide-y divide-slate-200">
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
          </div>
        )}

        {block.footnote && (
          <p className="mt-6 text-xs leading-relaxed text-slate-500">{block.footnote}</p>
        )}
      </div>
    </section>
  );
}
