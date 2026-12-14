'use client';

import React from 'react';
import { SectionHeader } from '@shared/components/Typography';
import { Reveal } from '@shared/motion';
import { AwardsSlider } from '../AwardsSlider';
import type { HomeAwardItemModel } from '@shared/page-content/models';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

export interface HomeAwardsSectionProps {
  title?: string;
  subtitle?: string;
  awards: HomeAwardItemModel[];
  editMode?: boolean;
}

export const HomeAwardsSection: React.FC<HomeAwardsSectionProps> = ({
  title,
  subtitle,
  awards,
  editMode = false,
}) => {
  return (
    <section id={SECTION_ANCHOR_IDS.homeAwards} data-page-builder-section-key="home.awards" className="py-10 sm:py-12 bg-white/40 relative overflow-hidden z-10 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <Reveal variant="up" distance="sm" disabled={editMode}>
          <SectionHeader 
            title={title || "Thành tựu & Giải thưởng"} 
            sub={subtitle || "Minh chứng cho nỗ lực không ngừng nghỉ"} 
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
          />
        </Reveal>
        <Reveal variant="fade" delay={0.12} disabled={editMode} className="mt-1">
          <AwardsSlider awards={awards} paused={editMode} />
        </Reveal>
      </div>
    </section>
  );
};
