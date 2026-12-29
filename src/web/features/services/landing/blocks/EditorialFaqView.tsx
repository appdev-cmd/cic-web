'use client';

import type {
  ServiceThemeAccent,
  SolutionsGroupBlock,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface EditorialFaqViewProps {
  block: SolutionsGroupBlock;
  accent: ServiceThemeAccent;
}

export function EditorialFaqView({ block, accent }: EditorialFaqViewProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const items = block.items ?? [];

  return (
    <section
      id={block.id}
      className={`py-[72px] md:py-[88px] scroll-mt-32 border-t border-slate-200 ${surfaceClass}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[0.72fr_1.28fr] gap-10 lg:gap-16 items-start">
          <Reveal
            variant="up"
            distance="sm"
            className="lg:sticky lg:top-[calc(var(--public-header-height)+76px)]"
          >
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
            {block.jumpLabel && (
              <a
                href={block.jumpHref || '#lien-he'}
                className="inline-block mt-[18px] text-[14px] font-bold text-orange-700 underline underline-offset-4 hover:text-orange-800"
              >
                {block.jumpLabel}
              </a>
            )}
          </Reveal>

          <div className="border-t-2 border-slate-900">
            {items.map((item, idx) => (
              <RevealItem
                key={item.id}
                index={idx}
                columns={Math.max(items.length, 6)}
                step={0.05}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
              >
                <details
                  open={idx === 0}
                  className="group border-b border-slate-300"
                >
                  <summary className="list-none [&::-webkit-details-marker]:hidden grid grid-cols-[36px_1fr_24px] gap-3 items-baseline py-5 cursor-pointer text-[16px] font-bold text-slate-900 leading-[1.4]">
                    <span className="text-[12.5px] font-normal text-orange-600 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item.title}</span>
                    <span
                      aria-hidden="true"
                      className="text-right text-[20px] font-light text-slate-500 leading-none group-open:text-orange-600"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <div className="pb-[22px] pl-12 pr-7 text-[14.5px] leading-[1.68] text-slate-600 max-w-[66ch] [&_p:last-child]:mb-0">
                    {item.bodyHtml && <RichTextContent html={item.bodyHtml} />}
                  </div>
                </details>
              </RevealItem>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
