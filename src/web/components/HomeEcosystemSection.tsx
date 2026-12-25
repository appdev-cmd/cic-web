'use client';

import React, { useEffect, useState } from 'react';
import { AccentHeading, typeCaption, typeH2 } from '@shared/components/Typography';
import { Reveal } from '@shared/motion';
import { hasSafeInlineHtml, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { useI18n } from '@/shared/i18n';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { HomeEcosystemDetailCard } from './home/HomeEcosystemDetailCard';

export interface HomeEcosystemItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  image: string;
  link?: string;
  view: 'products' | 'services';
  activeLink: 'Sản phẩm' | 'Dịch vụ';
  serviceId?: string | null;
  capabilities?: readonly string[];
  relatedIds?: readonly string[];
}

interface HomeEcosystemSectionProps {
  title?: string;
  subtitle?: string;
  items: readonly HomeEcosystemItem[];
  editMode?: boolean;
  onSelect: (item: HomeEcosystemItem) => void;
}

function formatIndex(index: number): string {
  const num = index + 1;
  return num < 10 ? `0${num}` : String(num);
}

export const HomeEcosystemSection: React.FC<HomeEcosystemSectionProps> = ({
  title = 'Hệ sinh thái Công nghệ CIC',
  subtitle = '7 nhóm giải pháp kết nối phần mềm, thiết bị, AI, BIM, Digital Twins và tư vấn chuyển đổi số trong một hệ sinh thái thống nhất.',
  items,
  editMode = false,
  onSelect,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [selectedId, setSelectedId] = useState<string>(() => items[0]?.id ?? '');

  if (items.length === 0) return null;

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );
  const activeItem = items[activeIndex] ?? items[0];

  const handleSelectIndex = (index: number) => {
    const target = items[index];
    if (target) setSelectedId(target.id);
  };

  useEffect(() => {
    if (!editMode) return;
    window.dispatchEvent(new Event('page-builder-dom-updated'));
  }, [editMode, activeIndex]);

  return (
    <section
      data-page-builder-section-key="home.ecosystem"
      id={SECTION_ANCHOR_IDS.homeEcosystem}
      className="relative z-10 scroll-mt-24 border-y border-slate-200/70 bg-gradient-to-b from-[#f3f6fa] to-slate-50 py-12 text-slate-950 sm:py-16 lg:scroll-mt-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        <Reveal variant="up" distance="sm" disabled={editMode}>
          <header className="mb-8 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className={`${typeH2} max-w-2xl text-slate-950`}
            >
              <AccentHeading text={title} />
            </h2>

            <p
              data-page-builder-config-path={JSON.stringify(['subtitle'])}
              className={`${typeCaption} max-w-md leading-relaxed text-slate-600 lg:max-w-[440px]`}
            >
              {hasSafeInlineHtml(subtitle) ? (
                <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(subtitle) }} />
              ) : (
                subtitle
              )}
            </p>
          </header>
        </Reveal>

        <Reveal variant="up" distance="md" delay={0.06} disabled={editMode}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(300px,0.76fr)_minmax(0,1.44fr)] lg:gap-4 lg:items-stretch">
            {/* Left selector rail: tight 8px gap, equal-height items flush with detail card */}
            <div
              data-page-collection="ecosystem"
              role="tablist"
              aria-label={
                isEn
                  ? 'CIC technology ecosystem categories'
                  : 'Các nhóm giải pháp trong hệ sinh thái CIC'
              }
              className="flex flex-col gap-2 lg:h-[560px]"
            >
              {items.map((item, index) => {
                const isActive = index === activeIndex;
                const thumbSrc = item.image?.trim() ?? '';
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-page-builder-preview-control="true"
                    onClick={() => handleSelectIndex(index)}
                    className={`group flex min-h-[58px] lg:min-h-0 lg:flex-1 w-full items-center gap-3 rounded-[10px] border px-2.5 py-2 pr-3.5 text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-orange-300 bg-orange-50 shadow-[inset_3.5px_0_0_#ea580c,0_4px_14px_-10px_rgba(234,88,12,0.35)]'
                        : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-[#fffcf8] hover:shadow-xs'
                    }`}
                  >
                    <span className="h-[42px] w-[66px] shrink-0 overflow-hidden rounded-[6px] border border-slate-900/5 bg-slate-100">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="block h-full w-full bg-gradient-to-br from-slate-100 to-orange-50" />
                      )}
                    </span>

                    <span
                      className={`min-w-0 flex-1 text-sm font-bold leading-snug ${
                        isActive
                          ? 'text-orange-800'
                          : 'text-slate-900 group-hover:text-slate-950'
                      }`}
                    >
                      {item.title}
                    </span>

                    <span
                      className={`shrink-0 text-[11.5px] font-bold tracking-wider tabular-nums ${
                        isActive ? 'text-orange-600' : 'text-slate-400'
                      }`}
                    >
                      {formatIndex(index)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right unified detail card (no 3D flip, zero text overlaid on photo) */}
            <HomeEcosystemDetailCard
              item={activeItem}
              activeIndex={activeIndex}
              allItems={items}
              editMode={editMode}
              isEn={isEn}
              onSelectRelated={handleSelectIndex}
              onSelectAction={onSelect}
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
};
