'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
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

const HEADER_CLEARANCE = 132;
const STICKY_RUNWAY_PX = 280;
const SCROLL_SWITCH_THRESHOLD = 0.28;
const DEFAULT_STICKY_HEIGHT = 612;
const DEFAULT_STICKY_TOP = 160;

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

interface StatContentProps {
  label: string;
  value: string;
  description: string;
  tone: 'orange' | 'navy';
  labelPath: string;
  valuePath: string;
  descPath: string;
}

const StatContent: React.FC<StatContentProps> = ({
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
    <>
      <div
        data-page-builder-config-path={labelPath}
        className="text-xs font-extrabold uppercase tracking-[0.12em] text-slate-600"
      >
        {label}
      </div>
      <div
        data-page-builder-config-path={valuePath}
        className={`mt-1.5 whitespace-nowrap font-display text-5xl font-black leading-[0.95] tracking-tight tabular-nums sm:text-[60px] lg:text-[68px] xl:text-[76px] ${valueClass}`}
      >
        {value}
      </div>
      <p
        data-page-builder-config-path={descPath}
        className="mt-3 max-w-[280px] text-sm font-normal leading-[1.6] text-slate-700 sm:text-[15px]"
      >
        {description}
      </p>
    </>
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
  const stageRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const partnersTabRef = useRef<HTMLButtonElement>(null);
  const clientsTabRef = useRef<HTMLButtonElement>(null);
  const [activePanel, setActivePanel] = useState<AboutPartnersShowcasePanel>('partners');
  const [stickyHeight, setStickyHeight] = useState<number>(DEFAULT_STICKY_HEIGHT);
  const [stickyTop, setStickyTop] = useState<number>(DEFAULT_STICKY_TOP);
  const [indicatorStyle, setIndicatorStyle] = useState<{ top: number; height: number }>({
    top: 4,
    height: 148,
  });

  const defaults = getDefaultAboutPartnersStats(isEn ? 'en' : 'vi');
  const globalStatLabel = textFrom(partnersConfig, 'globalStatLabel', defaults.globalStatLabel);
  const globalStatValue = textFrom(partnersConfig, 'globalStatValue', defaults.globalStatValue);
  const globalStatDesc = textFrom(partnersConfig, 'globalStatDesc', defaults.globalStatDesc);
  const clientStatLabel = textFrom(partnersConfig, 'clientStatLabel', defaults.clientStatLabel);
  const clientStatValue = textFrom(partnersConfig, 'clientStatValue', defaults.clientStatValue);
  const clientStatDesc = textFrom(partnersConfig, 'clientStatDesc', defaults.clientStatDesc);

  const useStickyScroll = !editMode && renderPolicy.motionEnabled;

  const syncIndicator = useCallback((panel: AboutPartnersShowcasePanel) => {
    const el = panel === 'partners' ? partnersTabRef.current : clientsTabRef.current;
    if (!el) return;
    setIndicatorStyle({
      top: el.offsetTop,
      height: el.offsetHeight,
    });
  }, []);

  useEffect(() => {
    if (!useStickyScroll || typeof window === 'undefined') return;
    syncIndicator(activePanel);

    const handleResize = () => syncIndicator(activePanel);
    window.addEventListener('resize', handleResize, { passive: true });
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncIndicator(activePanel);
      });
    }
    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
    };
  }, [activePanel, syncIndicator, useStickyScroll]);

  useEffect(() => {
    if (!useStickyScroll || typeof window === 'undefined') return;
    const stickyEl = stickyRef.current;
    if (!stickyEl) return;

    const computeStickyTop = (measuredStickyH: number) => {
      const usableH = window.innerHeight - HEADER_CLEARANCE;
      const centered = Math.round(HEADER_CLEARANCE + (usableH - measuredStickyH) / 2);
      return Math.min(300, Math.max(HEADER_CLEARANCE, centered));
    };

    const syncStickyMetrics = () => {
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const nextH = Math.round(stickyEl.offsetHeight);
      if (nextH > 0) {
        setStickyHeight((prev) => (prev === nextH ? prev : nextH));
        const nextTop = computeStickyTop(nextH);
        setStickyTop((prev) => (prev === nextTop ? prev : nextTop));
      }
    };

    syncStickyMetrics();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncStickyMetrics) : null;
    observer?.observe(stickyEl);
    window.addEventListener('resize', syncStickyMetrics, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncStickyMetrics);
    };
  }, [useStickyScroll]);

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
      const measuredStickyH = stickyRef.current?.offsetHeight || stickyHeight;
      const stickyTravel = Math.max(1, rect.height - measuredStickyH);
      const progress = Math.max(0, Math.min(1, (stickyTop - rect.top) / stickyTravel));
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
  }, [useStickyScroll, stickyHeight, stickyTop]);

  const scrollToPanel = useCallback(
    (panel: AboutPartnersShowcasePanel) => {
      setActivePanel(panel);
      const stage = stageRef.current;
      if (!stage || typeof window === 'undefined') return;

      const rect = stage.getBoundingClientRect();
      const stageTop = window.scrollY + rect.top;
      const measuredStickyH = stickyRef.current?.offsetHeight || stickyHeight;
      const stickyTravel = Math.max(1, rect.height - measuredStickyH);
      const targetY =
        panel === 'partners'
          ? stageTop - stickyTop
          : stageTop - stickyTop + stickyTravel * 0.65;

      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    },
    [stickyHeight, stickyTop]
  );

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
      className="relative z-10 bg-transparent pt-10 pb-0 md:pt-12 md:pb-0"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div
          ref={stageRef}
          style={
            useStickyScroll
              ? ({
                  '--about-partners-stage-h': `${stickyHeight + STICKY_RUNWAY_PX}px`,
                } as React.CSSProperties)
              : undefined
          }
          className={useStickyScroll ? 'relative lg:h-[var(--about-partners-stage-h)]' : 'relative'}
        >
          <div
            ref={stickyRef}
            style={
              useStickyScroll
                ? ({
                    '--about-partners-sticky-top': `${stickyTop}px`,
                  } as React.CSSProperties)
                : undefined
            }
            className={
              useStickyScroll ? 'lg:sticky lg:top-[var(--about-partners-sticky-top)] lg:py-1' : ''
            }
          >
            <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
              <SectionHeader
                className="!mb-2"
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

              <div className="mt-1.5 text-center">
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

            {/* DESKTOP: Option A — Unified Header + Same-Axis Sticky Scroll */}
            {useStickyScroll && (
              <div className="mt-5 hidden items-center gap-7 lg:grid lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
                {/* LEFT: Unified vertical axis with gliding orange indicator */}
                <Reveal
                  variant="left"
                  distance="sm"
                  duration={MOTION_DURATION.card}
                  delay={0.08}
                  disabled={!renderPolicy.motionEnabled}
                >
                  <div
                    role="tablist"
                    aria-label={
                      isEn
                        ? 'Partners and clients view selector'
                        : 'Chuyển đổi giữa đối tác và khách hàng'
                    }
                    className="relative flex flex-col gap-8 pl-6"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 left-0 top-1 w-[3px] rounded-full bg-slate-200"
                    />
                    <span
                      data-axis-indicator
                      aria-hidden="true"
                      style={{
                        transform: `translateY(${indicatorStyle.top}px)`,
                        height: `${indicatorStyle.height}px`,
                      }}
                      className="absolute -left-[0.5px] top-0 w-[4px] rounded-full bg-orange-600 transition-[transform,height] duration-300 ease-out"
                    />

                    <button
                      ref={partnersTabRef}
                      type="button"
                      role="tab"
                      id="about-partners-tab-map"
                      aria-selected={isPartnersActive}
                      aria-controls="about-partners-panel-map"
                      onClick={() => scrollToPanel('partners')}
                      className={`cursor-pointer rounded-lg py-1 text-left transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                        isPartnersActive ? 'opacity-100' : 'opacity-60 hover:opacity-85'
                      }`}
                    >
                      <StatContent
                        tone="orange"
                        label={globalStatLabel}
                        value={globalStatValue}
                        description={globalStatDesc}
                        labelPath={JSON.stringify(['globalStatLabel'])}
                        valuePath={JSON.stringify(['globalStatValue'])}
                        descPath={JSON.stringify(['globalStatDesc'])}
                      />
                    </button>

                    <button
                      ref={clientsTabRef}
                      type="button"
                      role="tab"
                      id="about-partners-tab-clients"
                      aria-selected={isClientsActive}
                      aria-controls="about-partners-panel-clients"
                      onClick={() => scrollToPanel('clients')}
                      className={`cursor-pointer rounded-lg py-1 text-left transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                        isClientsActive ? 'opacity-100' : 'opacity-60 hover:opacity-85'
                      }`}
                    >
                      <StatContent
                        tone="navy"
                        label={clientStatLabel}
                        value={clientStatValue}
                        description={clientStatDesc}
                        labelPath={JSON.stringify(['clientStatLabel'])}
                        valuePath={JSON.stringify(['clientStatValue'])}
                        descPath={JSON.stringify(['clientStatDesc'])}
                      />
                    </button>
                  </div>
                </Reveal>

                {/* RIGHT: CSS Grid overlap stage — zero hardcoded height, equal natural height */}
                <Reveal
                  variant="right"
                  distance="sm"
                  duration={MOTION_DURATION.card}
                  delay={0.16}
                  disabled={!renderPolicy.motionEnabled}
                  className="min-w-0"
                >
                  <div data-overlap-stage className="grid min-w-0 grid-cols-1 grid-rows-1">
                    <motion.div
                      role="tabpanel"
                      id="about-partners-panel-map"
                      aria-labelledby="about-partners-tab-map"
                      aria-hidden={!isPartnersActive}
                      initial={false}
                      animate={{
                        opacity: isPartnersActive ? 1 : 0,
                        y: isPartnersActive ? 0 : -14,
                      }}
                      transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                      className={`col-start-1 row-start-1 flex min-w-0 items-center ${
                        isPartnersActive ? 'pointer-events-auto z-10' : 'pointer-events-none z-0'
                      }`}
                    >
                      <div className="w-full min-w-0 overflow-hidden rounded-xl md:rounded-2xl">
                        <CountryPartnerNetwork
                          isEditable={false}
                          layoutData={savedMapLayout}
                          onLayoutChange={handleMapLayoutChange}
                        />
                      </div>
                    </motion.div>

                    <motion.div
                      role="tabpanel"
                      id="about-partners-panel-clients"
                      aria-labelledby="about-partners-tab-clients"
                      aria-hidden={!isClientsActive}
                      initial={false}
                      animate={{
                        opacity: isClientsActive ? 1 : 0,
                        y: isClientsActive ? 0 : 14,
                      }}
                      transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                      className={`col-start-1 row-start-1 flex min-w-0 items-center ${
                        isClientsActive ? 'pointer-events-auto z-10' : 'pointer-events-none z-0'
                      }`}
                    >
                      <div className="w-full min-w-0">
                        <AboutClientLogoWall
                          logos={displayedClientLogos}
                          motionEnabled={renderPolicy.motionEnabled}
                          editMode={false}
                        />
                      </div>
                    </motion.div>
                  </div>
                </Reveal>
              </div>
            )}

            {/* MOBILE / EDIT MODE / REDUCED MOTION: Cleanly stacked matching surfaces */}
            <div className={`mt-7 space-y-10 ${useStickyScroll ? 'lg:hidden' : ''}`}>
              <Reveal
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                delay={0.08}
                disabled={!renderPolicy.motionEnabled}
                className="space-y-5"
              >
                <div className="flex items-stretch p-1">
                  <span aria-hidden="true" className="w-[4px] shrink-0 rounded-full bg-orange-600" />
                  <div className="py-0.5 pl-4 text-left">
                    <StatContent
                      tone="orange"
                      label={globalStatLabel}
                      value={globalStatValue}
                      description={globalStatDesc}
                      labelPath={JSON.stringify(['globalStatLabel'])}
                      valuePath={JSON.stringify(['globalStatValue'])}
                      descPath={JSON.stringify(['globalStatDesc'])}
                    />
                  </div>
                </div>
                <div className="w-full min-w-0 overflow-hidden rounded-xl md:rounded-2xl">
                  <CountryPartnerNetwork
                    isEditable={editMode}
                    layoutData={savedMapLayout}
                    onLayoutChange={handleMapLayoutChange}
                  />
                </div>
              </Reveal>

              <Reveal
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                delay={0.14}
                disabled={!renderPolicy.motionEnabled}
                className="space-y-5"
              >
                <div className="flex items-stretch p-1">
                  <span aria-hidden="true" className="w-[4px] shrink-0 rounded-full bg-orange-600" />
                  <div className="py-0.5 pl-4 text-left">
                    <StatContent
                      tone="navy"
                      label={clientStatLabel}
                      value={clientStatValue}
                      description={clientStatDesc}
                      labelPath={JSON.stringify(['clientStatLabel'])}
                      valuePath={JSON.stringify(['clientStatValue'])}
                      descPath={JSON.stringify(['clientStatDesc'])}
                    />
                  </div>
                </div>
                <div className="w-full min-w-0">
                  <AboutClientLogoWall
                    logos={displayedClientLogos}
                    motionEnabled={renderPolicy.motionEnabled}
                    editMode={editMode}
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
