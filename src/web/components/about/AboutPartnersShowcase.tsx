'use client';

import React, { useCallback } from 'react';
import { Reveal } from '@shared/motion';
import { SectionHeader } from '@shared/components/Typography';
import { createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import type { PageRenderPolicy } from '@shared/page-content/models';
import {
  getDefaultAboutPartnersStats,
  type AboutClientLogoItem,
} from '@/shared/page-content/aboutClientsDefaults';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { CountryPartnerNetwork, type StoredPartnerMapLayout } from '../CountryPartnerNetwork';
import { AboutClientLogoWall } from './AboutClientLogoWall';
import { AboutScrollFocusRow } from './AboutScrollFocusRow';
import { bindElement, textFrom } from './aboutUtils';

export type AboutPartnersShowcasePanel = 'partners' | 'clients';

export interface AboutPartnersShowcaseProps {
  partnersConfig: Record<string, unknown>;
  displayedClientLogos: readonly AboutClientLogoItem[];
  savedMapLayout?: StoredPartnerMapLayout;
  targetMapSection?: { id?: string };
  bindingRegistry: ElementBindingRegistry;
  renderPolicy: PageRenderPolicy;
  isEn: boolean;
  editMode?: boolean;
  onConfigValueChange?: (sectionId: string, path: Array<string | number>, value: any) => void;
}

interface StatBlockProps {
  label: string;
  value: string;
  description: string;
  tone: 'orange' | 'navy';
  labelPath: string;
  valuePath: string;
  descPath: string;
}

const StatBlock: React.FC<StatBlockProps> = ({
  label,
  value,
  description,
  tone,
  labelPath,
  valuePath,
  descPath,
}) => {
  const valueClass = tone === 'orange' ? 'text-orange-600' : 'text-[#131c2b]';

  return (
    <div className="flex items-stretch p-1">
      <span aria-hidden="true" className="w-[4px] shrink-0 rounded-full bg-orange-600" />
      <div className="py-1 pl-5 text-left">
        <div
          data-page-builder-config-path={labelPath}
          className="text-xs font-bold uppercase tracking-[0.12em] text-slate-600 sm:text-[13px]"
        >
          {label}
        </div>
        <div
          data-page-builder-config-path={valuePath}
          className={`mt-1.5 font-display text-5xl font-black leading-[1.02] tracking-tight sm:text-[60px] xl:text-[64px] ${valueClass}`}
        >
          {value}
        </div>
        <p
          data-page-builder-config-path={descPath}
          className="mt-3 max-w-[270px] text-sm font-normal leading-[1.6] text-slate-700 sm:text-[15px]"
        >
          {description}
        </p>
      </div>
    </div>
  );
};

export const AboutPartnersShowcase: React.FC<AboutPartnersShowcaseProps> = ({
  partnersConfig,
  displayedClientLogos,
  savedMapLayout,
  targetMapSection,
  bindingRegistry,
  renderPolicy,
  isEn,
  editMode = false,
  onConfigValueChange,
}) => {
  const defaults = getDefaultAboutPartnersStats(isEn ? 'en' : 'vi');
  const globalStatLabel = textFrom(partnersConfig, 'globalStatLabel', defaults.globalStatLabel);
  const globalStatValue = textFrom(partnersConfig, 'globalStatValue', defaults.globalStatValue);
  const globalStatDesc = textFrom(partnersConfig, 'globalStatDesc', defaults.globalStatDesc);
  const clientStatLabel = textFrom(partnersConfig, 'clientStatLabel', defaults.clientStatLabel);
  const clientStatValue = textFrom(partnersConfig, 'clientStatValue', defaults.clientStatValue);
  const clientStatDesc = textFrom(partnersConfig, 'clientStatDesc', defaults.clientStatDesc);

  const handleMapLayoutChange = useCallback(
    (nextLayout: StoredPartnerMapLayout) => {
      if (targetMapSection?.id) {
        onConfigValueChange?.(targetMapSection.id, ['partnerMapLayout'], nextLayout);
      }
    },
    [targetMapSection?.id, onConfigValueChange]
  );

  const useScrollFocus = !editMode && renderPolicy.motionEnabled;

  return (
    <section
      id={SECTION_ANCHOR_IDS.aboutPartners}
      data-page-builder-section-key="about.partners"
      className="relative z-10 border-b border-slate-100 bg-transparent py-12 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-6">
        <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
          <SectionHeader
            title={textFrom(
              partnersConfig,
              'title',
              isEn
                ? 'Strategic Partners & Key Clients'
                : 'Đối tác chiến lược & Khách hàng tiêu biểu'
            )}
            sub={textFrom(
              partnersConfig,
              'subtitle',
              isEn
                ? 'Cooperating with leading global tech corporations'
                : 'Hợp tác cùng các tập đoàn công nghệ hàng đầu thế giới'
            )}
            titleProps={
              {
                ...bindElement<HTMLHeadingElement>(
                  bindingRegistry,
                  createElementBinding({
                    sectionKey: 'about.partners',
                    elementPath: 'title',
                    semantic: 'text',
                    ownership: 'section-config',
                    editable: true,
                  })
                ),
                'data-page-builder-config-path': JSON.stringify(['title']),
              } as any
            }
            subProps={
              {
                ...bindElement<HTMLParagraphElement>(
                  bindingRegistry,
                  createElementBinding({
                    sectionKey: 'about.partners',
                    elementPath: 'subtitle',
                    semantic: 'text',
                    ownership: 'section-config',
                    editable: true,
                  })
                ),
                'data-page-builder-config-path': JSON.stringify(['subtitle']),
              } as any
            }
          />

          <div className="mt-5 text-center">
            <p
              {...bindElement(
                bindingRegistry,
                createElementBinding({
                  sectionKey: 'about.partners',
                  elementPath: 'description',
                  semantic: 'text',
                  ownership: 'section-config',
                  editable: true,
                })
              )}
              data-page-builder-config-path={JSON.stringify(['description'])}
              className="mx-auto max-w-4xl text-center text-sm font-normal leading-relaxed text-slate-600 md:text-base"
            >
              {textFrom(
                partnersConfig,
                'description',
                isEn
                  ? 'With a nationwide network, CIC is currently a trusted partner of more than 4,000 customers in Vietnam and an official partner of over 100 world-leading technology companies.'
                  : 'Với mạng lưới khách hàng rộng khắp trên cả nước, CIC hiện là đối tác tin cậy của hơn 4.000 khách hàng tại Việt Nam và là đối tác chính thức của hơn 100 hãng công nghệ hàng đầu thế giới.'
              )}
            </p>
          </div>
        </Reveal>

        {/* Scroll-Focus Alternating Zigzag: Row 1 (100+ Left | Map Right), Row 2 (Logos Left | 4.000+ Right) */}
        <div className="mt-12 space-y-16 lg:mt-16 lg:space-y-24">
          <AboutScrollFocusRow
            rowKey="partners"
            motionEnabled={useScrollFocus}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(260px,3.5fr)_minmax(0,8.5fr)] lg:gap-12"
          >
            <StatBlock
              tone="orange"
              label={globalStatLabel}
              value={globalStatValue}
              description={globalStatDesc}
              labelPath={JSON.stringify(['globalStatLabel'])}
              valuePath={JSON.stringify(['globalStatValue'])}
              descPath={JSON.stringify(['globalStatDesc'])}
            />
            <div
              data-partners-map-box
              className="w-full min-w-0 overflow-hidden rounded-xl md:rounded-2xl"
            >
              <CountryPartnerNetwork
                isEditable={editMode}
                layoutData={savedMapLayout}
                onLayoutChange={handleMapLayoutChange}
              />
            </div>
          </AboutScrollFocusRow>

          <AboutScrollFocusRow
            rowKey="clients"
            motionEnabled={useScrollFocus}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,8.5fr)_minmax(260px,3.5fr)] lg:gap-12"
          >
            <div data-clients-wall-box className="order-2 min-w-0 lg:order-1">
              <AboutClientLogoWall
                logos={displayedClientLogos}
                motionEnabled={renderPolicy.motionEnabled}
                editMode={editMode}
              />
            </div>
            <div data-clients-stat-box className="order-1 lg:order-2">
              <StatBlock
                tone="navy"
                label={clientStatLabel}
                value={clientStatValue}
                description={clientStatDesc}
                labelPath={JSON.stringify(['clientStatLabel'])}
                valuePath={JSON.stringify(['clientStatValue'])}
                descPath={JSON.stringify(['clientStatDesc'])}
              />
            </div>
          </AboutScrollFocusRow>
        </div>
      </div>
    </section>
  );
};
