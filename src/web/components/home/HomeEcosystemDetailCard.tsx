'use client';

import React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { hasSafeInlineHtml, sanitizeHref, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { CIC_EASE, MOTION_DURATION } from '@shared/motion';
import type { HomeEcosystemItem } from '../HomeEcosystemSection';

interface HomeEcosystemDetailCardProps {
  item: HomeEcosystemItem;
  activeIndex: number;
  allItems: readonly HomeEcosystemItem[];
  editMode?: boolean;
  isEn: boolean;
  onSelectRelated: (targetIndex: number) => void;
  onSelectAction: (item: HomeEcosystemItem) => void;
}

export const HomeEcosystemDetailCard: React.FC<HomeEcosystemDetailCardProps> = ({
  item,
  activeIndex,
  allItems,
  editMode = false,
  isEn,
  onSelectRelated,
  onSelectAction,
}) => {
  const imageSrc = item.image?.trim() ?? '';
  const capabilities = item.capabilities ?? [];
  const relatedItems = (item.relatedIds ?? [])
    .map((relId) => {
      const targetIndex = allItems.findIndex((candidate) => candidate.id === relId);
      return targetIndex >= 0 && targetIndex !== activeIndex
        ? { index: targetIndex, item: allItems[targetIndex] }
        : null;
    })
    .filter((entry): entry is { index: number; item: HomeEcosystemItem } => entry !== null);

  const trimmedLink = (item.link ?? '').trim();
  const isExternalLink = /^https?:\/\//i.test(trimmedLink);
  const safeHref = trimmedLink ? sanitizeHref(trimmedLink) : '';
  const hasNavLink = Boolean(safeHref && safeHref !== '#' && (trimmedLink.startsWith('/') || isExternalLink));

  const ctaLabel = isEn ? 'View Details' : 'Xem chi tiết';
  const ctaClassName =
    'inline-flex items-center gap-2 rounded-[8px] bg-orange-600 px-4.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-600/25 transition-all hover:bg-orange-700 hover:-translate-y-0.5 cursor-pointer shrink-0';

  const renderCta = () => {
    if (editMode) {
      return (
        <span
          data-page-builder-config-path={JSON.stringify(['items', activeIndex, 'link'])}
          className={ctaClassName}
        >
          <span>{ctaLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      );
    }

    if (hasNavLink) {
      if (isExternalLink) {
        return (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className={ctaClassName}
          >
            <span>{ctaLabel}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        );
      }
      return (
        <Link href={safeHref} className={ctaClassName}>
          <span>{ctaLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      );
    }

    return (
      <button type="button" onClick={() => onSelectAction(item)} className={ctaClassName}>
        <span>{ctaLabel}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    );
  };

  const cardBody = (
    <>
      <div className="relative w-full aspect-[21/9] min-h-[220px] max-h-[295px] overflow-hidden bg-slate-100 shrink-0">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={item.title}
            data-page-builder-media-path={JSON.stringify(['items', activeIndex, 'imageId'])}
            data-page-builder-media-id={imageSrc}
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.025]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="block h-full w-full bg-gradient-to-br from-slate-100 via-slate-200 to-orange-50"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <span
          data-page-builder-config-path={JSON.stringify(['items', activeIndex, 'badge'])}
          className="text-[11px] font-bold uppercase tracking-[0.08em] text-orange-700 mb-1.5"
        >
          {item.badge}
        </span>

        <h3
          data-page-builder-config-path={JSON.stringify(['items', activeIndex, 'title'])}
          className="font-display text-xl sm:text-[24px] font-black leading-[1.2] tracking-[-0.02em] text-slate-950"
        >
          {hasSafeInlineHtml(item.title) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.title) }} />
          ) : (
            item.title
          )}
        </h3>

        <p
          data-page-builder-config-path={JSON.stringify(['items', activeIndex, 'description'])}
          className="mt-2.5 max-w-[68ch] text-sm sm:text-[14.5px] leading-relaxed text-slate-600"
        >
          {hasSafeInlineHtml(item.description) ? (
            <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(item.description) }} />
          ) : (
            item.description
          )}
        </p>

        {capabilities.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {capabilities.slice(0, 4).map((cap, idx) => (
              <span
                key={`${cap}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" aria-hidden="true" />
                <span>{cap}</span>
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] min-w-0">
              {relatedItems.length > 0 && (
                <>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isEn ? 'Related:' : 'Liên quan:'}
                  </span>
                  {relatedItems.map(({ index: targetIdx, item: rel }, rIdx) => (
                    <React.Fragment key={rel.id}>
                      {rIdx > 0 && (
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectRelated(targetIdx)}
                        className="font-semibold text-orange-700 hover:text-orange-600 hover:underline underline-offset-4 cursor-pointer"
                      >
                        {rel.title}
                      </button>
                    </React.Fragment>
                  ))}
                </>
              )}
            </div>

            {renderCta()}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <article
      data-ecosystem-detail-card
      className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-[0_14px_36px_-20px_rgba(15,23,42,0.16)]"
      aria-live="polite"
    >
      {editMode ? (
        cardBody
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
            className="flex h-full flex-col"
          >
            {cardBody}
          </motion.div>
        </AnimatePresence>
      )}
    </article>
  );
};
