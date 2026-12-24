'use client';

import React from 'react';
import { Counter } from '@shared/components/Counter';
import { MOTION_DURATION, RevealItem } from '@shared/motion';
import { typeMeta, typeStat } from '@shared/components/Typography';
import { bindElement } from '@shared/visual-editing/bindElement';
import { elementBindingRegistry, type ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import { createCollectionItemPath, createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import type { HomeStatModel, PageRenderPolicy } from '@shared/page-content/models';
import { productionRenderPolicy } from '@shared/page-content/models';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

export interface HomeStatsSectionProps {
  homeStats: readonly HomeStatModel[];
  renderPolicy?: PageRenderPolicy;
  bindingRegistry?: ElementBindingRegistry;
}

function resolveStatsGridClass(count: number): string {
  if (count <= 2) return 'grid-cols-2 md:divide-x divide-slate-200';
  if (count === 3) return 'grid-cols-2 md:grid-cols-3 md:divide-x divide-slate-200';
  if (count === 4) return 'grid-cols-2 md:grid-cols-4 md:divide-x divide-slate-200';
  if (count === 5) return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:divide-x divide-slate-200';
  return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6 lg:divide-x divide-slate-200';
}

export const HomeStatsSection: React.FC<HomeStatsSectionProps> = ({
  homeStats,
  renderPolicy = productionRenderPolicy,
  bindingRegistry = elementBindingRegistry,
}) => {
  const columnsCount = Math.min(Math.max(homeStats.length, 2), 6);
  const hasOddMobileItem = homeStats.length % 2 === 1;

  return (
    <section id={SECTION_ANCHOR_IDS.homeStats} data-page-builder-section-key="home.stats" className="py-10 sm:py-12 bg-slate-100/75 relative overflow-hidden border-t border-slate-200/80 z-10">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div
          {...bindElement<HTMLDivElement>(createElementBinding({
            sectionKey: 'home.stats',
            elementPath: 'items',
            semantic: 'collection',
            ownership: 'embedded',
            editable: false,
            collectionPath: 'items',
          }), bindingRegistry)}
          className={`grid ${resolveStatsGridClass(homeStats.length)} gap-y-6 sm:gap-y-8 gap-x-4 lg:gap-x-0`}
        >
          {homeStats.map((stat, i) => {
            const isLastOddItem = hasOddMobileItem && i === homeStats.length - 1;
            const itemPath = createCollectionItemPath('items', stat.id);
            const valueBinding = createElementBinding({
              sectionKey: 'home.stats',
              elementPath: `${itemPath}.value`,
              semantic: 'text',
              ownership: 'embedded',
              editable: true,
              itemId: stat.id,
              collectionPath: 'items',
            });
            const suffixBinding = createElementBinding({
              sectionKey: 'home.stats',
              elementPath: `${itemPath}.suffix`,
              semantic: 'text',
              ownership: 'embedded',
              editable: true,
              itemId: stat.id,
              collectionPath: 'items',
            });

            return (
              <RevealItem
                key={stat.id}
                index={i}
                columns={columnsCount}
                step={0.1}
                variant="up"
                distance="lg"
                duration={MOTION_DURATION.slow}
                disabled={!renderPolicy.motionEnabled}
                {...bindElement<HTMLDivElement>(createElementBinding({
                  sectionKey: 'home.stats',
                  elementPath: itemPath,
                  semantic: 'embedded-item',
                  ownership: 'embedded',
                  editable: false,
                  itemId: stat.id,
                  collectionPath: 'items',
                }), bindingRegistry)}
                className={`text-center group px-2 lg:px-4 ${isLastOddItem ? 'col-span-2 md:col-span-1' : ''}`}
              >
                <div className={`${typeStat} text-slate-800 mb-4 flex items-center justify-center h-16 ${renderPolicy.motionEnabled ? 'group-hover:scale-110 group-hover:text-orange-500 transition-all duration-500' : ''}`}>
                  <Counter
                    value={stat.value}
                    suffix={stat.suffix}
                    motionEnabled={renderPolicy.motionEnabled}
                    elementProps={{
                      ...bindElement<HTMLSpanElement>([valueBinding, suffixBinding], bindingRegistry),
                      'data-page-builder-config-path': JSON.stringify(['items', i, 'value']),
                    } as any}
                  />
                </div>
                <div
                  {...bindElement<HTMLDivElement>(createElementBinding({
                    sectionKey: 'home.stats',
                    elementPath: `${itemPath}.label`,
                    semantic: 'text',
                    ownership: 'embedded',
                    editable: true,
                    itemId: stat.id,
                    collectionPath: 'items',
                  }), bindingRegistry)}
                  data-page-builder-config-path={JSON.stringify(['items', i, 'label'])}
                  className={`${typeMeta} text-slate-500`}
                >
                  {stat.label}
                </div>
              </RevealItem>
            );
          })}
        </div>
      </div>
    </section>
  );
};
