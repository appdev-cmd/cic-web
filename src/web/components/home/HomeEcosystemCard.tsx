'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { hasSafeInlineHtml, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import type { HomeEcosystemItem } from '../HomeEcosystemSection';

export interface HomeEcosystemCardProps {
  item: HomeEcosystemItem;
  index: number;
  editMode?: boolean;
  isEn?: boolean;
  onSelect: (item: HomeEcosystemItem) => void;
}

/**
 * Full-bleed photo card for the homepage Technology Ecosystem grid.
 * Uses a stretched accessible button overlay only outside editMode so semantic
 * headings and CMS inline-editing targets remain intact in both modes.
 */
export const HomeEcosystemCard: React.FC<HomeEcosystemCardProps> = ({
  item,
  index,
  editMode = false,
  isEn = false,
  onSelect,
}) => {
  const imageSrc = item.image?.trim() ?? '';
  const displayIndex = String(index + 1).padStart(2, '0');
  const cardClasses = [
    'group relative flex h-[360px] w-full flex-col justify-end overflow-hidden rounded-xl bg-slate-900 text-left shadow-[0_8px_28px_-12px_rgba(15,23,42,0.28)] transition-[transform,box-shadow] duration-300 sm:h-[390px] lg:h-[420px]',
    !editMode
      ? 'hover:-translate-y-1 hover:shadow-[0_20px_42px_-16px_rgba(15,23,42,0.42)]'
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article data-ecosystem-card className={cardClasses}>
      {imageSrc ? (
        <img
          src={imageSrc}
          alt=""
          loading="lazy"
          data-page-builder-media-path={JSON.stringify(['items', index, 'imageId'])}
          data-page-builder-media-id={imageSrc}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"
        />
      )}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 via-45% to-slate-950/10 transition-opacity duration-300"
      />

      <div className="relative z-10 flex flex-col p-6 sm:p-7">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-200/90">
          <span>{displayIndex}</span>
          <span aria-hidden="true">·</span>
          <span data-page-builder-config-path={JSON.stringify(['items', index, 'badge'])}>
            {item.badge}
          </span>
        </div>

        <h3
          data-page-builder-config-path={JSON.stringify(['items', index, 'title'])}
          className="mb-2.5 font-display text-xl font-extrabold leading-[1.2] tracking-[-0.015em] text-white sm:text-[22px]"
        >
          {hasSafeInlineHtml(item.title) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.title) }} />
          ) : (
            item.title
          )}
        </h3>

        <p
          data-page-builder-config-path={JSON.stringify(['items', index, 'description'])}
          className="mb-4 line-clamp-2 text-xs leading-relaxed text-slate-200/85 sm:text-[13px]"
        >
          {hasSafeInlineHtml(item.description) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.description) }} />
          ) : (
            item.description
          )}
        </p>

        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white transition-colors duration-200 group-hover:text-orange-300">
          {isEn ? 'Explore' : 'Khám phá'}
          <ArrowRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </span>
      </div>

      {!editMode ? (
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={isEn ? `Explore ${item.title}` : `Khám phá ${item.title}`}
          className="absolute inset-0 z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        />
      ) : null}
    </article>
  );
};
