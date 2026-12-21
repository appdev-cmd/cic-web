'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CIC_EASE, MOTION_DURATION, Reveal } from '@shared/motion';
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
  const [activePanel, setActivePanel] = useState<AboutPartnersShowcasePanel>('partners');
  const defaults = getDefaultAboutPartnersStats(isEn ? 'en' : 'vi');

  const globalStatLabel = textFrom(partnersConfig, 'globalStatLabel', defaults.globalStatLabel);
  const globalStatValue = textFrom(partnersConfig, 'globalStatValue', defaults.globalStatValue);
  const globalStatDesc = textFrom(partnersConfig, 'globalStatDesc', defaults.globalStatDesc);

  const clientStatLabel = textFrom(partnersConfig, 'clientStatLabel', defaults.clientStatLabel);
  const clientStatValue = textFrom(partnersConfig, 'clientStatValue', defaults.clientStatValue);
  const clientStatDesc = textFrom(partnersConfig, 'clientStatDesc', defaults.clientStatDesc);

  const isPartnersActive = activePanel === 'partners';
  const isClientsActive = activePanel === 'clients';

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

        {/* 2-Column Interactive Split: Left Stat Switchers <-> Right Map / Logo Wall */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Clickable Stat Switchers */}
          <div
            role="tablist"
            aria-label={
              isEn ? 'Partners and clients view selector' : 'Chuyển đổi giữa đối tác và khách hàng'
            }
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:gap-7"
          >
            {/* Switcher 1: Global Partners (100+) */}
            <button
              type="button"
              role="tab"
              id="about-partners-tab-map"
              aria-selected={isPartnersActive}
              aria-controls="about-partners-panel-map"
              onClick={() => setActivePanel('partners')}
              className={`group relative flex cursor-pointer items-stretch rounded-xl p-2 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isPartnersActive ? 'opacity-100' : 'opacity-45 hover:opacity-80'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1 shrink-0 rounded-full transition-colors duration-300 ${
                  isPartnersActive ? 'bg-orange-600' : 'bg-slate-200 group-hover:bg-orange-300'
                }`}
              />
              <div className="pl-5 py-1.5">
                <div
                  data-page-builder-config-path={JSON.stringify(['globalStatLabel'])}
                  className={`text-xs font-extrabold uppercase tracking-[0.14em] transition-colors ${
                    isPartnersActive ? 'text-slate-600' : 'text-slate-500'
                  }`}
                >
                  {globalStatLabel}
                </div>
                <div
                  data-page-builder-config-path={JSON.stringify(['globalStatValue'])}
                  className={`mt-1.5 font-display text-5xl font-black leading-none tracking-tight transition-colors sm:text-6xl ${
                    isPartnersActive ? 'text-orange-600' : 'text-orange-400/80'
                  }`}
                >
                  {globalStatValue}
                </div>
                <p
                  data-page-builder-config-path={JSON.stringify(['globalStatDesc'])}
                  className={`mt-3 max-w-[260px] text-sm leading-relaxed transition-colors sm:text-[15px] ${
                    isPartnersActive ? 'text-slate-700' : 'text-slate-500'
                  }`}
                >
                  {globalStatDesc}
                </p>
                {!isPartnersActive && (
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-orange-600">
                    {isEn ? 'View partner map' : 'Xem bản đồ đối tác'}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </div>
            </button>

            {/* Switcher 2: Domestic Clients (4.000+) */}
            <button
              type="button"
              role="tab"
              id="about-partners-tab-clients"
              aria-selected={isClientsActive}
              aria-controls="about-partners-panel-clients"
              onClick={() => setActivePanel('clients')}
              className={`group relative flex cursor-pointer items-stretch rounded-xl p-2 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isClientsActive ? 'opacity-100' : 'opacity-45 hover:opacity-80'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1 shrink-0 rounded-full transition-colors duration-300 ${
                  isClientsActive ? 'bg-orange-600' : 'bg-slate-200 group-hover:bg-orange-300'
                }`}
              />
              <div className="pl-5 py-1.5">
                <div
                  data-page-builder-config-path={JSON.stringify(['clientStatLabel'])}
                  className={`text-xs font-extrabold uppercase tracking-[0.14em] transition-colors ${
                    isClientsActive ? 'text-slate-700' : 'text-slate-500'
                  }`}
                >
                  {clientStatLabel}
                </div>
                <div
                  data-page-builder-config-path={JSON.stringify(['clientStatValue'])}
                  className={`mt-1.5 font-display text-5xl font-black leading-none tracking-tight transition-colors sm:text-6xl ${
                    isClientsActive ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {clientStatValue}
                </div>
                <p
                  data-page-builder-config-path={JSON.stringify(['clientStatDesc'])}
                  className={`mt-3 max-w-[260px] text-sm leading-relaxed transition-colors sm:text-[15px] ${
                    isClientsActive ? 'text-slate-700' : 'text-slate-500'
                  }`}
                >
                  {clientStatDesc}
                </p>
                {!isClientsActive && (
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-orange-600">
                    {isEn ? 'View client logos' : 'Xem logo khách hàng'}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </div>
            </button>
          </div>

          {/* RIGHT: Interactive Display Stage (Map <-> Logo Wall) */}
          <div className="min-w-0 lg:col-span-8">
            <AnimatePresence mode="wait" initial={false}>
              {isPartnersActive ? (
                <motion.div
                  key="partners-map-panel"
                  role="tabpanel"
                  id="about-partners-panel-map"
                  aria-labelledby="about-partners-tab-map"
                  {...(renderPolicy.motionEnabled
                    ? {
                        initial: { opacity: 0, y: 12 },
                        animate: { opacity: 1, y: 0 },
                        exit: { opacity: 0, y: -12 },
                        transition: { duration: MOTION_DURATION.fast, ease: CIC_EASE },
                      }
                    : { initial: false })}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] sm:p-3"
                >
                  <CountryPartnerNetwork
                    isEditable={editMode}
                    layoutData={savedMapLayout}
                    onLayoutChange={(nextLayout) => {
                      if (targetMapSection?.id) {
                        onConfigValueChange?.(
                          targetMapSection.id,
                          ['partnerMapLayout'],
                          nextLayout
                        );
                      }
                    }}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="clients-logo-panel"
                  role="tabpanel"
                  id="about-partners-panel-clients"
                  aria-labelledby="about-partners-tab-clients"
                  {...(renderPolicy.motionEnabled
                    ? {
                        initial: { opacity: 0, y: 12 },
                        animate: { opacity: 1, y: 0 },
                        exit: { opacity: 0, y: -12 },
                        transition: { duration: MOTION_DURATION.fast, ease: CIC_EASE },
                      }
                    : { initial: false })}
                >
                  <AboutClientLogoWall
                    logos={displayedClientLogos}
                    isEn={isEn}
                    motionEnabled={renderPolicy.motionEnabled}
                    editMode={editMode}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
