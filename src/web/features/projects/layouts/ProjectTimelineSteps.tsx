'use client';

import React from 'react';
import { motion } from 'motion/react';
import { CIC_EASE, useMotionEnabled } from '@shared/motion';
import type { ProjectTimelineStep } from '@/features/projects/domain/projectLayoutContract';

interface ProjectTimelineStepsProps {
  steps: readonly ProjectTimelineStep[];
  disableMotion?: boolean;
}

export function ProjectTimelineSteps({
  steps,
  disableMotion = false,
}: ProjectTimelineStepsProps) {
  const motionEnabled = useMotionEnabled();
  const animate = motionEnabled && !disableMotion;

  if (steps.length === 0) return null;

  return (
    <ol className="list-none m-0 p-0">
      {steps.map((step, index) => {
        const badgeText = step.number?.trim() || String(index + 1).padStart(2, '0');
        const isLast = index === steps.length - 1;
        const inner = (
          <>
            <span className="relative z-[1] grid size-11 place-items-center rounded-full border-[1.5px] border-orange-300 bg-orange-50 text-[13px] font-extrabold text-orange-700">
              {badgeText}
            </span>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <h4 className="mb-1 text-sm font-bold text-slate-950">{step.title}</h4>
              {step.description ? (
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {step.description}
                </p>
              ) : null}
            </div>
          </>
        );

        const itemClassName = `relative grid grid-cols-[44px_1fr] gap-4 ${
          isLast ? 'pb-0' : 'pb-5 after:absolute after:bottom-0 after:left-[21px] after:top-11 after:border-l-2 after:border-orange-200 after:content-[""]'
        }`;

        if (!animate) {
          return (
            <li key={`${badgeText}-${index}`} className={itemClassName}>
              {inner}
            </li>
          );
        }

        return (
          <motion.li
            key={`${badgeText}-${index}`}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: Math.min(index * 0.16, 0.64), ease: CIC_EASE }}
            className={itemClassName}
          >
            {inner}
          </motion.li>
        );
      })}
    </ol>
  );
}
