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

export const HomeStatsSection: React.FC<HomeStatsSectionProps> = ({
  homeStats,
  renderPolicy = productionRenderPolicy,
  bindingRegistry = elementBindingRegistry,
}) => {
  return (
    <section id={SECTION_ANCHOR_IDS.homeStats} data-page-builder-section-key="home.stats" className="py-10 sm:py-12 bg-slate-50/30 relative overflow-hidden border-y border-slate-200 z-10">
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
          className="grid grid-cols-2 md:grid-cols-4 gap-y-6 sm:gap-y-8 gap-x-8 md:divide-x divide-slate-200"
        >
          {homeStats.map((stat, i) => {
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
                columns={4}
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
                className="text-center group"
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
