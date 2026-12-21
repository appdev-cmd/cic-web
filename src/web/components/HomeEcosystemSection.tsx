'use client';

import React from 'react';
import { typeCaption, typeH2 } from '@shared/components/Typography';
import { Reveal, staggerDelay } from '@shared/motion';
import { hasSafeInlineHtml, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { useI18n } from '@/shared/i18n';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { HomeEcosystemCard } from './home/HomeEcosystemCard';
import { getEcosystemBentoTileLayout } from './home/ecosystemBentoLayout';

export interface HomeEcosystemItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  image: string;
  view: 'products' | 'services';
  activeLink: 'Sản phẩm' | 'Dịch vụ';
  serviceId?: string | null;
}

interface HomeEcosystemSectionProps {
  title?: string;
  subtitle?: string;
  items: readonly HomeEcosystemItem[];
  editMode?: boolean;
  onSelect: (item: HomeEcosystemItem) => void;
}

export const HomeEcosystemSection: React.FC<HomeEcosystemSectionProps> = ({
  title = 'Hệ sinh thái Công nghệ CIC',
  subtitle = 'Phần mềm, thiết bị, AI, BIM, Digital Twins cùng năng lực tư vấn và đào tạo chuyên sâu trong một hệ sinh thái công nghệ thống nhất.',
  items,
  editMode = false,
  onSelect,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  return (
    <section
      data-page-builder-section-key="home.ecosystem"
      id={SECTION_ANCHOR_IDS.homeEcosystem}
      className="relative z-10 scroll-mt-24 border-t border-slate-100 bg-white/40 py-12 text-slate-950 sm:py-16 lg:scroll-mt-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        <Reveal variant="up" distance="sm" disabled={editMode}>
          <header className="mb-8 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className={`${typeH2} max-w-2xl text-slate-950`}
            >
              {hasSafeInlineHtml(title) ? (
                <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(title) }} />
              ) : (
                title
              )}
            </h2>

            <p
              data-page-builder-config-path={JSON.stringify(['subtitle'])}
              className={`${typeCaption} max-w-md leading-relaxed text-slate-600 lg:max-w-[380px]`}
            >
              {hasSafeInlineHtml(subtitle) ? (
                <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(subtitle) }} />
              ) : (
                subtitle
              )}
            </p>
          </header>
        </Reveal>

        <div
          data-page-collection="ecosystem"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6"
        >
          {items.map((item, index) => {
            const layout = getEcosystemBentoTileLayout(index, items.length);
            return (
              <Reveal
                key={item.id}
                variant="up"
                distance="md"
                delay={staggerDelay(index, 3, 0.06, 0.18)}
                disabled={editMode}
                className={`${layout.colSpanClass} h-full`}
              >
                <HomeEcosystemCard
                  item={item}
                  index={index}
                  layout={layout}
                  editMode={editMode}
                  isEn={isEn}
                  onSelect={onSelect}
                />
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
