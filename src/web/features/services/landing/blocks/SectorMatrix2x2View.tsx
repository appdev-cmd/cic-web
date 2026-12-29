'use client';

import type {
  SectorCadMark,
  SolutionsGroupBlock,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { MOTION_DURATION, RevealItem } from '@shared/motion';

interface SectorMatrix2x2ViewProps {
  items: SolutionsGroupBlock['items'];
}

function SectorCadGlyph({ mark }: { mark?: SectorCadMark }) {
  switch (mark) {
    case 'factory':
      return (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#334155" strokeWidth="1.3" aria-hidden="true">
          <path d="M3 22V12l6 4v-4l6 4V6h8v16H3Z" strokeLinejoin="round" />
          <line x1="17" y1="11" x2="21" y2="11" stroke="#ea580c" />
        </svg>
      );
    case 'bim_cube':
      return (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#334155" strokeWidth="1.3" aria-hidden="true">
          <polygon points="13,3 22,8 13,13 4,8" stroke="#ea580c" />
          <polygon points="4,8 13,13 13,23 4,18" />
          <polygon points="22,8 13,13 13,23 22,18" />
        </svg>
      );
    case 'network':
      return (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#334155" strokeWidth="1.3" aria-hidden="true">
          <circle cx="5" cy="13" r="2.5" />
          <circle cx="21" cy="6" r="2.5" />
          <circle cx="21" cy="20" r="2.5" />
          <line x1="7.5" y1="12" x2="18.5" y2="7" stroke="#ea580c" />
          <line x1="7.5" y1="14" x2="18.5" y2="19" />
        </svg>
      );
    case 'investor':
    default:
      return (
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#334155" strokeWidth="1.3" aria-hidden="true">
          <rect x="3" y="10" width="8" height="13" />
          <rect x="13" y="3" width="10" height="20" />
          <line x1="16" y1="8" x2="20" y2="8" stroke="#ea580c" />
          <line x1="16" y1="12" x2="20" y2="12" />
        </svg>
      );
  }
}

export function SectorMatrix2x2View({ items }: SectorMatrix2x2ViewProps) {
  return (
    <div className="relative grid grid-cols-1 md:grid-cols-2 bg-white border border-slate-300">
      <span
        aria-hidden="true"
        className="hidden md:block pointer-events-none select-none absolute left-1/2 top-1/2 w-[17px] h-[17px] -ml-[8.5px] -mt-[8.5px] text-orange-600 bg-white text-[18px] leading-[17px] text-center font-light"
      >
        +
      </span>

      {items.map((item, idx) => {
        const hasSplit = Boolean(item.challengeText || item.focusText);
        const isLast = idx === items.length - 1;
        const isOddLeft = idx % 2 === 0;
        const isBottomRow = idx >= items.length - 2;
        return (
          <article
            key={item.id}
            className={`p-7 sm:p-8 border-slate-300 ${isLast ? 'border-b-0' : 'border-b'} ${
              isBottomRow ? 'md:border-b-0' : ''
            } ${isOddLeft ? 'md:border-r' : ''}`}
          >
            <RevealItem
              index={idx}
              columns={2}
              step={0.08}
              variant="up"
              distance="sm"
              duration={MOTION_DURATION.card}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold text-orange-700 tracking-[0.1em] uppercase tabular-nums">
                  {item.subtitle || `Nhóm ${String(idx + 1).padStart(2, '0')}`}
                </span>
                <SectorCadGlyph mark={item.cadMark} />
              </div>

              <h3 className="text-[1.25rem] font-extrabold tracking-[-0.015em] text-slate-900 mb-4 leading-snug">
                {item.title}
              </h3>

              {hasSplit ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 pt-4 border-t border-slate-200">
                  <div>
                    <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-1">
                      {item.challengeLabel || 'Bài toán thực tế'}
                    </span>
                    <p className="text-[13.5px] leading-[1.55] text-slate-700">
                      {item.challengeText}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-orange-700 mb-1">
                      {item.focusLabel || 'Trọng tâm CIC'}
                    </span>
                    <p className="text-[13.5px] leading-[1.55] text-slate-700">{item.focusText}</p>
                  </div>
                </div>
              ) : (
                item.bodyHtml && (
                  <div className="pt-4 border-t border-slate-200 text-[13.5px] leading-[1.55] text-slate-700">
                    <RichTextContent html={item.bodyHtml} />
                  </div>
                )
              )}
            </RevealItem>
          </article>
        );
      })}
    </div>
  );
}
