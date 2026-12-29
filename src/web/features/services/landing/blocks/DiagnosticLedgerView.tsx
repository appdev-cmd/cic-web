'use client';

import type {
  OverviewHighlightsBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface DiagnosticLedgerViewProps {
  block: OverviewHighlightsBlock;
  accent: ServiceThemeAccent;
}

export function DiagnosticLedgerView({ block, accent }: DiagnosticLedgerViewProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const seq = block.sequenceCompare;
  const hasSeq =
    seq &&
    ((seq.badSteps && seq.badSteps.length > 0) || (seq.goodSteps && seq.goodSteps.length > 0));

  const rows =
    block.diagnosticItems && block.diagnosticItems.length > 0
      ? block.diagnosticItems
      : (block.highlights ?? []).map((text) => ({
          title: text,
          leadLabel: '',
          description: '',
        }));

  return (
    <section
      id={block.id}
      className={`py-[72px] md:py-[88px] scroll-mt-32 overflow-x-clip ${surfaceClass}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[0.84fr_1.32fr] gap-11 lg:gap-16 items-start">
          <Reveal
            variant="up"
            distance="sm"
            className="min-w-0 lg:sticky lg:top-[calc(var(--public-header-height)+76px)]"
          >
            {block.eyebrow && (
              <span className={`block ${typeLabel} mb-3 ${p.eyebrow}`}>{block.eyebrow}</span>
            )}
            {block.title && (
              <h2 className={`${typeH2} !normal-case text-slate-900`}>{block.title}</h2>
            )}
            {block.introHtml && (
              <div className="mt-3.5 text-base leading-[1.65] text-slate-600 max-w-[60ch] [&_p:last-child]:mb-0">
                <RichTextContent html={block.introHtml} />
              </div>
            )}

            {hasSeq && seq && (
              <div className="mt-7 border border-slate-300 rounded-[3px] bg-slate-50">
                {seq.badSteps && seq.badSteps.length > 0 && (
                  <div className="px-4 py-3.5 border-b border-slate-200">
                    {seq.badLabel && (
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-2">
                        {seq.badLabel}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-semibold text-slate-600">
                      {seq.badSteps.map((step, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1.5">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-slate-400 font-normal">
                              —✕→
                            </span>
                          )}
                          <span>{step}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {seq.goodSteps && seq.goodSteps.length > 0 && (
                  <div className="px-4 py-3.5 bg-white">
                    {seq.goodLabel && (
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-orange-700 mb-2">
                        {seq.goodLabel}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-semibold text-slate-900">
                      {seq.goodSteps.map((step, idx) => {
                        const isLast = idx === seq.goodSteps.length - 1;
                        return (
                          <span key={idx} className="inline-flex items-center gap-1.5">
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-orange-600 font-black">
                                →
                              </span>
                            )}
                            <span
                              className={
                                isLast
                                  ? 'text-orange-700 font-extrabold underline decoration-2 underline-offset-[3px]'
                                  : ''
                              }
                            >
                              {step}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Reveal>

          <div className="min-w-0 border-t-2 border-slate-900">
            {rows.map((item, idx) => (
              <RevealItem
                as="article"
                key={idx}
                index={idx}
                columns={Math.max(rows.length, 4)}
                step={0.07}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="grid grid-cols-[44px_1fr] md:grid-cols-[54px_0.88fr_1.12fr] gap-4 md:gap-[22px] py-[26px] border-b border-slate-200 items-baseline"
              >
                <div className="text-[1.75rem] font-light text-slate-400 leading-none tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <h3 className="text-[1.1rem] font-extrabold text-slate-900 leading-[1.3]">
                  {item.title}
                </h3>
                {(item.leadLabel || item.description) && (
                  <p className="col-start-2 md:col-start-auto text-[14.5px] leading-[1.62] text-slate-600">
                    {item.leadLabel && (
                      <strong className="text-slate-900 font-bold">{item.leadLabel} </strong>
                    )}
                    {item.description}
                  </p>
                )}
              </RevealItem>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
