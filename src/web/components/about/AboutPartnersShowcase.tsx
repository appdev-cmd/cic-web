'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

const STICKY_TOP_OFFSET = 148;
const SCROLL_SWITCH_THRESHOLD = 0.45;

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
  active: boolean;
  labelPath: string;
  valuePath: string;
  descPath: string;
  interactive?: boolean;
  id?: string;
  controlsId?: string;
  onClick?: () => void;
}

const StatBlock: React.FC<StatBlockProps> = ({
  label,
  value,
  description,
  tone,
  active,
  labelPath,
  valuePath,
  descPath,
  interactive = false,
  id,
  controlsId,
  onClick,
}) => {
  const barClass = active
    ? 'bg-orange-600'
    : 'bg-slate-200/80 group-hover:bg-orange-300/80';

  const labelClass = active ? 'text-slate-600' : 'text-slate-400/70';

  const valueClass =
    tone === 'orange'
      ? active
        ? 'text-orange-600'
        : 'text-orange-500/30'
      : active
      ? 'text-[#131c2b]'
      : 'text-slate-300';

  const descClass = active ? 'text-slate-700' : 'text-slate-400/75';

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`w-[4px] shrink-0 rounded-full transition-colors duration-300 ${barClass}`}
      />
      <div className="py-1 pl-5 text-left">
        <div
          data-page-builder-config-path={labelPath}
          className={`text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-300 sm:text-[13px] ${labelClass}`}
        >
          {label}
        </div>
        <div
          data-page-builder-config-path={valuePath}
          className={`mt-1.5 font-display text-5xl font-black leading-[1.02] tracking-tight transition-colors duration-300 sm:text-[60px] xl:text-[64px] ${valueClass}`}
        >
          {value}
        </div>
        <p
          data-page-builder-config-path={descPath}
          className={`mt-3 max-w-[270px] text-sm font-normal leading-[1.6] transition-colors duration-300 sm:text-[15px] ${descClass}`}
        >
          {description}
        </p>
      </div>
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        role="tab"
        id={id}
        aria-selected={active}
        aria-controls={controlsId}
        onClick={onClick}
        className="group flex w-full cursor-pointer items-stretch rounded-lg p-1 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        {content}
      </button>
    );
  }

  return <div className="flex items-stretch p-1">{content}</div>;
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
  const stageRef = useRef<HTMLDivElement>(null);
  const [activePanel, setActivePanel] = useState<AboutPartnersShowcasePanel>('partners');

  const defaults = getDefaultAboutPartnersStats(isEn ? 'en' : 'vi');
  const globalStatLabel = textFrom(partnersConfig, 'globalStatLabel', defaults.globalStatLabel);
  const globalStatValue = textFrom(partnersConfig, 'globalStatValue', defaults.globalStatValue);
  const globalStatDesc = textFrom(partnersConfig, 'globalStatDesc', defaults.globalStatDesc);
  const clientStatLabel = textFrom(partnersConfig, 'clientStatLabel', defaults.clientStatLabel);
  const clientStatValue = textFrom(partnersConfig, 'clientStatValue', defaults.clientStatValue);
  const clientStatDesc = textFrom(partnersConfig, 'clientStatDesc', defaults.clientStatDesc);

  const useStickyScroll = !editMode && renderPolicy.motionEnabled;

  useEffect(() => {
    if (!useStickyScroll || typeof window === 'undefined') return;

    const desktopMedia = window.matchMedia('(min-width: 1024px)');
    const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      if (!desktopMedia.matches || reducedMedia.matches) return;
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const totalScrollable = Math.max(1, rect.height - window.innerHeight + STICKY_TOP_OFFSET);
      const progress = Math.max(0, Math.min(1, (-rect.top + STICKY_TOP_OFFSET) / totalScrollable));
      const nextPanel: AboutPartnersShowcasePanel =
        progress < SCROLL_SWITCH_THRESHOLD ? 'partners' : 'clients';
      setActivePanel((prev) => (prev === nextPanel ? prev : nextPanel));
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [useStickyScroll]);

  const scrollToPanel = useCallback((panel: AboutPartnersShowcasePanel) => {
    setActivePanel(panel);
    const stage = stageRef.current;
    if (!stage || typeof window === 'undefined') return;

    const rect = stage.getBoundingClientRect();
    const stageTop = window.scrollY + rect.top;
    const totalScrollable = Math.max(1, rect.height - window.innerHeight + STICKY_TOP_OFFSET);
    const targetY =
      panel === 'partners'
        ? stageTop - STICKY_TOP_OFFSET
        : stageTop - STICKY_TOP_OFFSET + totalScrollable * 0.68;

    window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
  }, []);

  const handleMapLayoutChange = useCallback(
    (nextLayout: StoredPartnerMapLayout) => {
      if (targetMapSection?.id) {
        onConfigValueChange?.(targetMapSection.id, ['partnerMapLayout'], nextLayout);
      }
    },
    [targetMapSection?.id, onConfigValueChange]
  );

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

        {/* DESKTOP: Scroll-Linked Sticky Showcase (Method 2 — frameless right panels) */}
        {useStickyScroll && (
          <div ref={stageRef} className="relative mt-10 hidden lg:block lg:h-[175vh]">
            <div className="sticky top-[148px] py-4">
              <div className="grid items-center gap-10 lg:grid-cols-[minmax(260px,3.5fr)_minmax(0,8.5fr)]">
                {/* LEFT: Clean Slide-Faithful Stat Switchers */}
                <div
                  role="tablist"
                  aria-label={
                    isEn
                      ? 'Partners and clients view selector'
                      : 'Chuyển đổi giữa đối tác và khách hàng'
                  }
                  className="flex flex-col gap-10"
                >
                  <StatBlock
                    interactive
                    id="about-partners-tab-map"
                    controlsId="about-partners-panel-map"
                    active={isPartnersActive}
                    tone="orange"
                    label={globalStatLabel}
                    value={globalStatValue}
                    description={globalStatDesc}
                    labelPath={JSON.stringify(['globalStatLabel'])}
                    valuePath={JSON.stringify(['globalStatValue'])}
                    descPath={JSON.stringify(['globalStatDesc'])}
                    onClick={() => scrollToPanel('partners')}
                  />
                  <StatBlock
                    interactive
                    id="about-partners-tab-clients"
                    controlsId="about-partners-panel-clients"
                    active={isClientsActive}
                    tone="navy"
                    label={clientStatLabel}
                    value={clientStatValue}
                    description={clientStatDesc}
                    labelPath={JSON.stringify(['clientStatLabel'])}
                    valuePath={JSON.stringify(['clientStatValue'])}
                    descPath={JSON.stringify(['clientStatDesc'])}
                    onClick={() => scrollToPanel('clients')}
                  />
                </div>

                {/* RIGHT: Frameless Live Map <-> Frameless 48-Logo Grid */}
                <div className="min-w-0">
                  <AnimatePresence mode="wait" initial={false}>
                    {isPartnersActive ? (
                      <motion.div
                        key="partners-map-panel"
                        role="tabpanel"
                        id="about-partners-panel-map"
                        aria-labelledby="about-partners-tab-map"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                        className="w-full min-w-0 overflow-hidden rounded-xl md:rounded-2xl"
                      >
                        <CountryPartnerNetwork
                          isEditable={false}
                          layoutData={savedMapLayout}
                          onLayoutChange={handleMapLayoutChange}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="clients-logo-panel"
                        role="tabpanel"
                        id="about-partners-panel-clients"
                        aria-labelledby="about-partners-tab-clients"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                      >
                        <AboutClientLogoWall
                          logos={displayedClientLogos}
                          motionEnabled={renderPolicy.motionEnabled}
                          editMode={false}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MOBILE / EDIT MODE / REDUCED MOTION: Cleanly stacked 2 rows */}
        <div className={`mt-10 space-y-12 ${useStickyScroll ? 'lg:hidden' : ''}`}>
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(260px,3.5fr)_minmax(0,8.5fr)] lg:gap-10">
            <StatBlock
              active
              tone="orange"
              label={globalStatLabel}
              value={globalStatValue}
              description={globalStatDesc}
              labelPath={JSON.stringify(['globalStatLabel'])}
              valuePath={JSON.stringify(['globalStatValue'])}
              descPath={JSON.stringify(['globalStatDesc'])}
            />
            <div className="w-full min-w-0 overflow-hidden rounded-xl md:rounded-2xl">
              <CountryPartnerNetwork
                isEditable={editMode}
                layoutData={savedMapLayout}
                onLayoutChange={handleMapLayoutChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(260px,3.5fr)_minmax(0,8.5fr)] lg:gap-10">
            <StatBlock
              active
              tone="navy"
              label={clientStatLabel}
              value={clientStatValue}
              description={clientStatDesc}
              labelPath={JSON.stringify(['clientStatLabel'])}
              valuePath={JSON.stringify(['clientStatValue'])}
              descPath={JSON.stringify(['clientStatDesc'])}
            />
            <div className="min-w-0">
              <AboutClientLogoWall
                logos={displayedClientLogos}
                motionEnabled={renderPolicy.motionEnabled}
                editMode={editMode}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
