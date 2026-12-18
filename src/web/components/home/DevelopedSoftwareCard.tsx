'use client';

import React from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { HomeDevelopedSoftwareItemModel } from '@shared/page-content/models';
import { hasSafeInlineHtml, sanitizeHref, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';

export interface DevelopedSoftwareCardProps {
  item: HomeDevelopedSoftwareItemModel;
  index: number;
  editMode?: boolean;
  isEn?: boolean;
}

/**
 * Renders a single CIC-developed software showcase card with balanced logo header,
 * concise capability copy, technology tags, and either an external link CTA or a
 * muted status pill when no destination URL is configured yet.
 */
export const DevelopedSoftwareCard: React.FC<DevelopedSoftwareCardProps> = ({
  item,
  index,
  editMode = false,
  isEn = false,
}) => {
  const logoSrc = (item.logo || item.imageId || '').trim();
  const safeHref = item.link?.trim() ? sanitizeHref(item.link.trim(), '') : '';
  const isExternal = /^https?:\/\//i.test(safeHref);
  const logoClassName =
    item.logoVariant === 'tall'
      ? 'max-h-[124px] max-w-[168px] object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]'
      : 'max-h-[72px] max-w-[205px] object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]';

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-orange-300/90 hover:shadow-[0_18px_36px_-14px_rgba(15,23,42,0.12)]">
      <div className="relative flex h-40 sm:h-44 items-center justify-center px-6 py-5 after:absolute after:bottom-0 after:inset-x-6 after:h-px after:bg-slate-100">
        {logoSrc ? (
          <img
            src={logoSrc}
            alt={item.title}
            loading="lazy"
            data-page-builder-media-path={JSON.stringify(['items', index, 'imageId'])}
            data-page-builder-media-id={item.imageId || logoSrc}
            className={logoClassName}
          />
        ) : (
          <span className="text-lg font-extrabold tracking-tight text-slate-400">
            {item.title}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-6 pt-5 pb-4">
        <p
          data-page-builder-config-path={JSON.stringify(['items', index, 'category'])}
          className="mb-1.5 text-xs font-semibold text-slate-500"
        >
          {hasSafeInlineHtml(item.category) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.category) }} />
          ) : (
            item.category
          )}
        </p>

        <h3
          data-page-builder-config-path={JSON.stringify(['items', index, 'title'])}
          className="mb-3 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 transition-colors group-hover:text-orange-600"
        >
          {hasSafeInlineHtml(item.title) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.title) }} />
          ) : (
            item.title
          )}
        </h3>

        <p
          data-page-builder-config-path={JSON.stringify(['items', index, 'description'])}
          className="mb-5 flex-1 text-sm sm:text-[15px] leading-relaxed text-slate-600"
        >
          {hasSafeInlineHtml(item.description) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.description) }} />
          ) : (
            item.description
          )}
        </p>

        <p
          data-page-builder-config-path={JSON.stringify(['items', index, 'tags'])}
          className="text-xs font-semibold tracking-wide text-slate-500"
        >
          {hasSafeInlineHtml(item.tags) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.tags) }} />
          ) : (
            item.tags
          )}
        </p>
      </div>

      <div className="px-6 pb-6 pt-1">
        {safeHref ? (
          <a
            href={safeHref}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            onClick={(e) => {
              if (editMode) e.preventDefault();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-orange-500/80 bg-orange-50/70 px-4 py-2.5 text-sm font-bold text-orange-700 transition-colors duration-200 hover:border-orange-600 hover:bg-orange-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
          >
            <span data-page-builder-config-path={JSON.stringify(['items', index, 'ctaLabel'])}>
              {item.ctaLabel || (isEn ? 'Learn more' : 'Tìm hiểu thêm')}
            </span>
            <ArrowUpRight className="size-4 shrink-0" />
          </a>
        ) : (
          <div
            role="status"
            aria-disabled="true"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-sm font-semibold text-slate-500 select-none"
          >
            <Clock className="size-4 shrink-0 text-slate-400" />
            <span data-page-builder-config-path={JSON.stringify(['items', index, 'ctaLabel'])}>
              {item.ctaLabel || (isEn ? 'Coming soon' : 'Đang cập nhật')}
            </span>
          </div>
        )}
      </div>
    </article>
  );
};
