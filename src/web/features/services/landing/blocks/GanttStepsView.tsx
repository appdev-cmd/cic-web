'use client';

import type {
  ServiceThemeAccent,
  TimelineStepsBlock,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface GanttStepsViewProps {
  block: TimelineStepsBlock;
  accent: ServiceThemeAccent;
}

export function GanttStepsView({ block, accent }: GanttStepsViewProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const steps = block.steps ?? [];
  const colHeaders =
    block.columnHeaders && block.columnHeaders.length > 0
      ? block.columnHeaders
      : steps.map((_, idx) => `GĐ ${String(idx + 1).padStart(2, '0')}`);
  const totalCols = Math.max(1, colHeaders.length);

  return (
    <section id={block.id} className={`py-[72px] md:py-[88px] scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="max-w-[740px] mb-9">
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

        <div
          className="border-t-2 border-slate-900 border-b border-slate-300"
          aria-label={block.title || 'Biểu đồ tiến độ'}
        >
          <div className="hidden lg:grid lg:grid-cols-[280px_1fr_240px] border-b border-slate-300 bg-slate-50 text-[11px] font-bold tracking-[0.06em] uppercase text-slate-500">
            <div className="px-4 py-2.5">{block.phaseHeaderLabel || 'Giai đoạn triển khai'}</div>
            <div
              className="grid border-x border-slate-200 tabular-nums"
              style={{ gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))` }}
            >
              {colHeaders.map((col, idx) => (
                <span
                  key={idx}
                  className="px-2 py-2.5 text-center border-r border-dashed last:border-r-0 border-slate-200"
                >
                  {col}
                </span>
              ))}
            </div>
            <div className="px-4 py-2.5">{block.gateHeaderLabel || 'Hồ sơ nghiệm thu'}</div>
          </div>

          {steps.map((step, idx) => {
            const start = step.colStart ?? Math.min(idx + 1, totalCols);
            const end = step.colEnd ?? Math.min(start + 1, totalCols + 1);
            const muted = step.barTone === 'muted';

            return (
              <RevealItem
                key={step.id}
                index={idx}
                columns={Math.max(steps.length, 5)}
                step={0.06}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="grid grid-cols-1 lg:grid-cols-[280px_1fr_240px] gap-2.5 lg:gap-0 py-4 lg:py-0 border-b last:border-b-0 border-slate-200 items-stretch"
              >
                <div className="flex items-baseline gap-3 lg:px-4 lg:py-[18px]">
                  <span className="text-[1.25rem] font-light text-orange-600 tabular-nums shrink-0">
                    {step.stepLabel || String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <strong className="block text-[14.5px] text-slate-900 leading-snug">
                      {step.title}
                    </strong>
                    <span className="block text-[12.5px] text-slate-500 mt-0.5 leading-[1.4]">
                      {step.description}
                    </span>
                  </div>
                </div>

                <div
                  className="hidden lg:grid items-center border-x border-slate-200 px-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))`,
                    backgroundImage:
                      'linear-gradient(90deg, transparent calc(100% - 1px), rgba(203, 213, 225, 0.7) 100%)',
                    backgroundSize: `${100 / totalCols}% 100%`,
                  }}
                >
                  <div
                    className={`relative h-[14px] rounded-[2px] flex items-center justify-end ${
                      muted ? 'bg-slate-800' : 'bg-orange-600'
                    }`}
                    style={{ gridColumn: `${start} / ${end}` }}
                  >
                    <span className="w-3 h-3 bg-white border-2 border-orange-600 rotate-45 -mr-1.5 shrink-0" />
                  </div>
                </div>

                <div className="text-[13px] text-slate-700 leading-[1.45] pl-8 lg:px-4 lg:py-[18px] lg:flex lg:flex-col lg:justify-center">
                  {step.gateLabel && (
                    <strong className="block text-[10.5px] tracking-[0.08em] uppercase text-orange-700 mb-0.5">
                      {step.gateLabel}
                    </strong>
                  )}
                  <span>{step.deliverable}</span>
                </div>
              </RevealItem>
            );
          })}
        </div>
      </div>
    </section>
  );
}
