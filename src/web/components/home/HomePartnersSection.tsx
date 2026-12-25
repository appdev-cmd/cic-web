/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { SectionHeader } from '@shared/components/Typography';
import { Reveal } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import type { HomePartnerItemModel, PageRenderPolicy } from '@shared/page-content/models';
import {
  getDefaultHomePartners,
  getHomePartnerRowLabels,
  splitHomePartnerRows,
} from '@shared/page-content/homePartnersDefaults';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { HomePartnerMarqueeRow } from './HomePartnerMarqueeRow';

interface HomePartnersSectionProps {
  title?: string;
  subtitle?: string;
  partners: ReadonlyArray<HomePartnerItemModel>;
  renderPolicy: PageRenderPolicy;
}

export const HomePartnersSection: React.FC<HomePartnersSectionProps> = ({
  title,
  subtitle,
  partners,
  renderPolicy,
}) => {
  const { locale } = useI18n();
  const lang = locale === 'en' ? 'en' : 'vi';
  const defaults = useMemo(() => getDefaultHomePartners(lang), [lang]);
  const rowLabels = useMemo(() => getHomePartnerRowLabels(lang), [lang]);
  const { partnersRow, clientsRow } = useMemo(() => splitHomePartnerRows(partners), [partners]);

  return (
    <section
      id={SECTION_ANCHOR_IDS.homePartners}
      data-page-builder-section-key="home.partners"
      className="relative z-10 overflow-hidden border-t border-slate-200/60 bg-slate-100/40 py-12 sm:py-16"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
          <SectionHeader
            title={title || defaults.title || ''}
            sub={subtitle || defaults.subtitle || ''}
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
          />
        </Reveal>
      </div>

      <Reveal
        variant="fade"
        delay={0.12}
        disabled={!renderPolicy.motionEnabled}
        className="relative z-10"
      >
        <div data-page-collection="partner" className="space-y-3.5 sm:space-y-4">
          <HomePartnerMarqueeRow
            label={rowLabels.partners}
            items={partnersRow}
            direction="left"
            motionEnabled={renderPolicy.motionEnabled}
          />
          <HomePartnerMarqueeRow
            label={rowLabels.clients}
            items={clientsRow}
            direction="right"
            motionEnabled={renderPolicy.motionEnabled}
          />
        </div>
      </Reveal>
    </section>
  );
};
