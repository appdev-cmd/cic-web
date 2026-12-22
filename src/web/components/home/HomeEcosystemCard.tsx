'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { hasSafeInlineHtml, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import type { HomeEcosystemItem } from '../HomeEcosystemSection';
import {
  isSustainabilityEcosystemItem,
  type EcosystemBentoTileLayout,
} from './ecosystemBentoLayout';

export interface HomeEcosystemCardProps {
  item: HomeEcosystemItem;
  index: number;
  layout: EcosystemBentoTileLayout;
  editMode?: boolean;
  isEn?: boolean;
  onSelect: (item: HomeEcosystemItem) => void;
}

/**
 * Responsive Bento photo tile for the homepage Technology Ecosystem grid.
 * Uses a stretched accessible button overlay only outside editMode so semantic
 * headings and CMS inline-editing targets remain intact in both modes.
 */
export const HomeEcosystemCard: React.FC<HomeEcosystemCardProps> = ({
  item,
  index,
  layout,
  editMode = false,
  isEn = false,
  onSelect,
}) => {
  const imageSrc = item.image?.trim() ?? '';
  const isSustainability = isSustainabilityEcosystemItem(item);
  const isFeature = layout.variant === 'feature';
  const shouldRenderDescription = layout.showDescription || editMode;

  const cardClasses = [
    'group relative flex h-full w-full flex-col justify-end overflow-hidden rounded-[10px] bg-[#111c2e] text-left ring-1 ring-inset ring-white/10 transition-[transform,box-shadow] duration-300',
    layout.minHeightClass,
    !editMode
      ? 'hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-16px_rgba(15,23,42,0.42)]'
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const overlayStyle: React.CSSProperties = {
    background: isSustainability
      ? 'linear-gradient(to top, rgba(7, 24, 22, 0.90) 0%, rgba(7, 24, 22, 0.76) 36%, rgba(7, 24, 22, 0.36) 58%, rgba(7, 24, 22, 0.06) 76%, rgba(7, 24, 22, 0) 90%)'
      : 'linear-gradient(to top, rgba(7, 15, 27, 0.90) 0%, rgba(7, 15, 27, 0.76) 36%, rgba(7, 15, 27, 0.36) 58%, rgba(7, 15, 27, 0.06) 76%, rgba(7, 15, 27, 0) 90%)',
  };

  const headingClasses = isFeature
    ? 'mt-2 font-display text-[22px] font-extrabold leading-[1.2] tracking-[-0.02em] text-white sm:text-2xl lg:text-[26px] xl:text-[28px]'
    : 'mt-2 font-display text-[17px] font-bold leading-[1.25] tracking-[-0.015em] text-white sm:text-[19px] lg:text-[21px]';

  return (
    <article data-ecosystem-card data-bento-variant={layout.variant} className={cardClasses}>
      {imageSrc ? (
        <img
          src={imageSrc}
          alt=""
          loading="lazy"
          data-page-builder-media-path={JSON.stringify(['items', index, 'imageId'])}
          data-page-builder-media-id={imageSrc}
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.055]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-800 via-[#111c2e] to-slate-950"
        />
      )}

      <span
        aria-hidden="true"
        style={overlayStyle}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />

      <div className={`relative z-10 flex max-w-[95%] flex-col [text-shadow:_0_2px_10px_rgba(0,0,0,0.6)] ${layout.paddingClass}`}>
        <span
          data-page-builder-config-path={JSON.stringify(['items', index, 'badge'])}
          className="text-[10px] font-bold uppercase tracking-[0.13em] text-white/95 sm:text-[11px]"
        >
          {item.badge}
        </span>

        <h3
          data-page-builder-config-path={JSON.stringify(['items', index, 'title'])}
          className={headingClasses}
        >
          {hasSafeInlineHtml(item.title) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.title) }} />
          ) : (
            item.title
          )}
        </h3>

        {shouldRenderDescription ? (
          <p
            data-page-builder-config-path={JSON.stringify(['items', index, 'description'])}
            className="mt-2.5 line-clamp-2 max-w-[420px] text-xs leading-relaxed text-slate-100/95 sm:text-[13.5px]"
          >
            {hasSafeInlineHtml(item.description) ? (
              <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.description) }} />
            ) : (
              item.description
            )}
          </p>
        ) : null}

        <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-white transition-colors duration-200 group-hover:text-orange-300 sm:mt-4 sm:text-[13px]">
          {isEn ? 'Explore solution' : 'Chi tiết giải pháp'}
          <ArrowRight
            className="size-3.5 transition-transform duration-200 group-hover:translate-x-1 sm:size-4"
            aria-hidden="true"
          />
        </span>
      </div>

      {!editMode ? (
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={isEn ? `Explore ${item.title}` : `Chi tiết ${item.title}`}
          className="absolute inset-0 z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        />
      ) : null}
    </article>
  );
};
