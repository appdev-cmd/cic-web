'use client';

import React from 'react';
import { Mail } from 'lucide-react';
import type { HomeDevelopedSoftwareModel } from '@shared/page-content/models';
import { typeCaption, typeH2 } from '@shared/components/Typography';
import { Reveal, staggerDelay } from '@shared/motion';
import { formatAccentHeadingHtml } from '@/shared/lib/accentHeading';
import { hasSafeInlineHtml, sanitizeHref, sanitizeHtmlContent, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { useI18n } from '@/shared/i18n';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { DevelopedSoftwareCard } from './DevelopedSoftwareCard';

export interface HomeDevelopedSoftwareSectionProps {
  data: HomeDevelopedSoftwareModel;
  editMode?: boolean;
}

function formatDevelopedSoftwareTitle(rawTitle?: string): string {
  if (!rawTitle) return '';
  if (/<[a-z][\s\S]*>/i.test(rawTitle)) return sanitizeHtmlContent(rawTitle);

  const trimmed = rawTitle.trim();
  const knownSplits: Array<[string, string]> = [
    ['Khám phá các phần mềm', 'do CIC phát triển'],
    ['Explore Software', 'Developed by CIC'],
  ];

  for (const [main, highlight] of knownSplits) {
    if (trimmed.toLowerCase().includes(highlight.toLowerCase()) && trimmed.toLowerCase().startsWith(main.toLowerCase())) {
      return `${main} <br /><span class="text-orange-600">${highlight}</span>`;
    }
  }

  if (trimmed.includes('\n')) {
    const [line1, ...rest] = trimmed.split('\n');
    return `${line1.trim()} <br /><span class="text-orange-600">${rest.join(' ').trim()}</span>`;
  }

  return formatAccentHeadingHtml(trimmed);
}

/**
 * Renders the "Phần mềm do CIC phát triển" showcase section right after
 * `home.ecosystem`, featuring CIC's flagship proprietary engineering products.
 */
export const HomeDevelopedSoftwareSection: React.FC<HomeDevelopedSoftwareSectionProps> = ({
  data,
  editMode = false,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const contactAnchorHref = `#${SECTION_ANCHOR_IDS.homeContact}`;
  const ctaHref = sanitizeHref(data.ctaUrl || contactAnchorHref, contactAnchorHref);

  const handleFooterCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (editMode) {
      e.preventDefault();
      return;
    }
    if (ctaHref.startsWith('#')) {
      const targetEl = document.getElementById(ctaHref.slice(1));
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <section
      data-page-builder-section-key="home.developed_software"
      id={SECTION_ANCHOR_IDS.homeDevelopedSoftware}
      className="relative scroll-mt-24 overflow-hidden border-t border-slate-200/80 bg-slate-100/75 py-10 sm:py-12 z-10 lg:scroll-mt-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        <Reveal variant="up" distance="sm" disabled={editMode}>
          <header className="mx-auto mb-8 max-w-3xl text-center">
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className={`${typeH2} mb-4 text-slate-950`}
              dangerouslySetInnerHTML={{
                __html: sanitizeHtmlContent(formatDevelopedSoftwareTitle(data.title)),
              }}
            />

            {data.subtitle ? (
              <p
                data-page-builder-config-path={JSON.stringify(['subtitle'])}
                className={`${typeCaption} mx-auto max-w-[54ch] text-slate-500`}
              >
                {hasSafeInlineHtml(data.subtitle) ? (
                  <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(data.subtitle) }} />
                ) : (
                  data.subtitle
                )}
              </p>
            ) : null}
          </header>
        </Reveal>

        <div
          data-page-collection="developed_software"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {data.items.map((item, index) => (
            <Reveal
              key={item.id || `dev-sw-${index}`}
              variant="up"
              distance="md"
              delay={staggerDelay(index, 4, 0.08, 0.24)}
              disabled={editMode}
              className="h-full"
            >
              <DevelopedSoftwareCard
                item={item}
                index={index}
                editMode={editMode}
                isEn={isEn}
              />
            </Reveal>
          ))}
        </div>

        {(data.footerNote || data.ctaLabel) && (
          <div className="mt-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            {data.footerNote ? (
              <p
                data-page-builder-config-path={JSON.stringify(['footerNote'])}
                className="text-sm sm:text-[15px] text-slate-600"
              >
                {hasSafeInlineHtml(data.footerNote) ? (
                  <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(data.footerNote) }} />
                ) : (
                  data.footerNote
                )}
              </p>
            ) : (
              <span />
            )}

            {data.ctaLabel ? (
              <a
                href={ctaHref}
                onClick={handleFooterCtaClick}
                className="inline-flex shrink-0 items-center gap-2 text-sm sm:text-[15px] font-bold text-orange-700 underline decoration-orange-300 underline-offset-4 transition-colors hover:text-orange-600"
              >
                <Mail className="size-4 shrink-0" />
                <span data-page-builder-config-path={JSON.stringify(['ctaLabel'])}>
                  {data.ctaLabel}
                </span>
              </a>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
};
