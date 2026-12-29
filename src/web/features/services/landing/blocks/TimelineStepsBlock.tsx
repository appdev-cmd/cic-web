'use client';

import type {
  ServiceThemeAccent,
  TimelineStepsBlock,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeH4, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';
import { GanttStepsView } from './GanttStepsView';

interface TimelineStepsBlockProps {
  block: TimelineStepsBlock;
  accent: ServiceThemeAccent;
}

export function TimelineStepsBlock({ block, accent }: TimelineStepsBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';

  if (block.displayMode === 'gantt_gates') {
    return <GanttStepsView block={block} accent={accent} />;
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
            <p className={`mt-3 text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.description}
            </p>
          )}
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
          {(block.steps ?? []).map((step, idx) => (
            <RevealItem
              key={step.id}
              index={idx}
              columns={2}
              step={0.08}
              variant="up"
              distance="sm"
              duration={MOTION_DURATION.card}
              className={`flex items-start gap-5 pb-6 border-b ${isDark ? 'border-white/15' : 'border-slate-200'}`}
            >
              <div
                className={`w-14 h-14 rounded-full border shrink-0 flex items-center justify-center text-base font-black tabular-nums ${p.timelineCircle}`}
              >
                {step.stepLabel || String(idx + 1).padStart(2, '0')}
              </div>
              <div className="min-w-0">
                <h3 className={`${typeH4} mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {step.title}
                </h3>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {step.description}
                </p>
              </div>
            </RevealItem>
          ))}
        </div>
      </div>
    </section>
  );
}
