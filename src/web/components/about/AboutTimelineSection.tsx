'use client';

import { motion } from 'motion/react';
import { CIC_EASE, MOTION_DURATION, RevealItem, useMotionEnabled } from '@shared/motion';
import { typeH2 } from '@shared/components/Typography';
import {
  createCollectionItemPath,
  createElementBinding,
} from '@shared/visual-editing/elementBindingTypes';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import type { AboutPageModel, PageRenderPolicy } from '@shared/page-content/models';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { bindElement, textFrom } from './aboutUtils';

export interface AboutTimelineMilestone {
  id?: string;
  year?: string;
  description?: string;
  title?: string;
}

export interface AboutTimelineSectionProps {
  timelineConfig: Record<string, unknown>;
  aboutContent: AboutPageModel;
  displayedMilestones: readonly AboutTimelineMilestone[];
  bindingRegistry: ElementBindingRegistry;
  renderPolicy: PageRenderPolicy;
  isEn: boolean;
}

const TIMELINE_HEADER_VIEWPORT = { once: true, amount: 0.35, margin: '-60px 0px' } as const;
const TIMELINE_RAIL_VIEWPORT = { once: true, amount: 0.25 } as const;

const badgeVariants = {
  hidden: { opacity: 0, y: 14, scale: 0.94 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: CIC_EASE } },
};

const headingMaskVariants = {
  hidden: { opacity: 0, y: '100%' },
  visible: {
    opacity: 1,
    y: '0%',
    transition: { duration: 0.72, delay: 0.1, ease: CIC_EASE },
  },
};

const accentBarVariants = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: { duration: 0.55, delay: 0.24, ease: CIC_EASE },
  },
};

const descriptionVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.3, ease: CIC_EASE },
  },
};

function renderTimelineTitle(rawTitle: string) {
  const lower = rawTitle.toLowerCase();
  if (lower.includes('35 năm')) {
    const [prefix] = rawTitle.split(/35\s*năm/i);
    return (
      <>
        <span className="text-slate-900">{prefix || 'Hành trình '}</span>
        <span className="text-orange-600">35 năm</span>
      </>
    );
  }
  if (lower.includes('35-year') || lower.includes('35 year')) {
    return (
      <>
        <span className="text-orange-600">35-Year</span>{' '}
        <span className="text-slate-900">Journey</span>
      </>
    );
  }
  return <span className="text-slate-900">{rawTitle}</span>;
}

export function AboutTimelineSection({
  timelineConfig,
  aboutContent,
  displayedMilestones,
  bindingRegistry,
  renderPolicy,
  isEn,
}: AboutTimelineSectionProps) {
  const motionEnabled = useMotionEnabled();
  const animate = renderPolicy.motionEnabled && motionEnabled;

  const badgeText = textFrom(timelineConfig, 'badge', isEn ? '35-Year Journey' : 'Hành trình 35 năm');
  const titleText = textFrom(
    timelineConfig,
    'title',
    isEn ? '35-Year Journey' : (aboutContent.timeline.title || 'Hành trình 35 năm')
  );
  const descriptionText = textFrom(
    timelineConfig,
    'description',
    isEn
      ? 'The journey of rising to become one of the pioneers in technology and construction consulting in Vietnam.'
      : 'Chặng đường vươn lên trở thành một trong những đơn vị tiên phong trong lĩnh vực công nghệ và tư vấn xây dựng tại Việt Nam.'
  );

  const badgeInner = (
    <>
      <span
        className={`w-2 h-2 rounded-full bg-orange-600 ${
          renderPolicy.motionEnabled ? 'animate-pulse' : ''
        }`}
      />
      <span
        {...bindElement(
          bindingRegistry,
          createElementBinding({
            sectionKey: 'about.timeline',
            elementPath: 'badge',
            semantic: 'text',
            ownership: 'section-config',
            editable: true,
          })
        )}
        data-page-builder-config-path={JSON.stringify(['badge'])}
        className="text-[10px] font-black uppercase tracking-widest"
      >
        {badgeText}
      </span>
    </>
  );

  const headingInner = (
    <h2
      {...bindElement(
        bindingRegistry,
        createElementBinding({
          sectionKey: 'about.timeline',
          elementPath: 'title',
          semantic: 'text',
          ownership: 'section-config',
          editable: true,
        })
      )}
      data-page-builder-config-path={JSON.stringify(['title'])}
      className={`${typeH2} text-slate-900`}
    >
      {renderTimelineTitle(titleText)}
    </h2>
  );

  const descriptionInner = (
    <p
      {...bindElement(
        bindingRegistry,
        createElementBinding({
          sectionKey: 'about.timeline',
          elementPath: 'description',
          semantic: 'text',
          ownership: 'section-config',
          editable: true,
        })
      )}
      data-page-builder-config-path={JSON.stringify(['description'])}
      className="text-slate-500 max-w-2xl mx-auto text-sm"
    >
      {descriptionText}
    </p>
  );

  return (
    <section
      id={SECTION_ANCHOR_IDS.aboutTimeline}
      data-page-builder-section-key="about.timeline"
      className="py-6 md:py-8 bg-transparent relative overflow-hidden border-b border-slate-100 z-10"
    >
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {animate ? (
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={TIMELINE_HEADER_VIEWPORT}
            className="text-center mb-6"
          >
            <motion.div
              variants={badgeVariants}
              className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-600 rounded-[8px] mb-3"
            >
              {badgeInner}
            </motion.div>

            <div className="overflow-hidden py-1">
              <motion.div variants={headingMaskVariants}>{headingInner}</motion.div>
            </div>

            <motion.div
              aria-hidden="true"
              variants={accentBarVariants}
              className="mx-auto my-3 h-1 w-16 origin-center rounded-full bg-orange-600"
            />

            <motion.div variants={descriptionVariants}>{descriptionInner}</motion.div>
          </motion.div>
        ) : (
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-600 rounded-[8px] mb-3">
              {badgeInner}
            </div>

            <div className="overflow-hidden py-1">
              <div>{headingInner}</div>
            </div>

            <div
              aria-hidden="true"
              className="mx-auto my-3 h-1 w-16 rounded-full bg-orange-600"
            />

            <div>{descriptionInner}</div>
          </div>
        )}

        <div className="relative max-w-6xl mx-auto px-4 mt-4 md:mt-6">
          {/* Horizontal Line - Thin */}
          {animate ? (
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={TIMELINE_RAIL_VIEWPORT}
              transition={{ duration: 0.9, delay: 0.15, ease: CIC_EASE }}
              className="absolute top-[28px] left-[10%] right-[10%] h-[1px] origin-left bg-slate-300 hidden md:block"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute top-[28px] left-[10%] right-[10%] h-[1px] bg-slate-300 hidden md:block"
            />
          )}

          <div
            {...bindElement(
              bindingRegistry,
              createElementBinding({
                sectionKey: 'about.timeline',
                elementPath: 'milestones',
                semantic: 'collection',
                ownership: 'embedded',
                editable: false,
                collectionPath: 'milestones',
              })
            )}
            className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-8 relative z-10"
          >
            {displayedMilestones.map((item, index) => {
              if (!item || typeof item !== 'object') return null;
              const itemId = item.id ?? `ms-${index}`;
              const itemPath = createCollectionItemPath('milestones', itemId);
              return (
                <RevealItem
                  key={`timeline-item-${itemId}-${index}`}
                  index={index}
                  columns={5}
                  step={0.08}
                  maxDelay={0.35}
                  variant="up"
                  distance="md"
                  duration={MOTION_DURATION.card}
                  disabled={!renderPolicy.motionEnabled}
                  {...bindElement(
                    bindingRegistry,
                    createElementBinding({
                      sectionKey: 'about.timeline',
                      elementPath: itemPath,
                      semantic: 'embedded-item',
                      ownership: 'embedded',
                      editable: false,
                      itemId,
                      collectionPath: 'milestones',
                    })
                  )}
                  className="relative flex flex-col items-center text-center group"
                >
                  {/* Dot */}
                  <div
                    className={`hidden md:flex w-3 h-3 rounded-full bg-orange-500 ring-[6px] ring-white mb-6 relative z-10 items-center justify-center -translate-y-1/2 mt-[28px] ${
                      renderPolicy.motionEnabled
                        ? 'group-hover:scale-150 group-hover:bg-orange-600 transition-all duration-300'
                        : ''
                    }`}
                  >
                    <div
                      className={`absolute inset-0 rounded-full bg-orange-500 opacity-50 ${
                        renderPolicy.motionEnabled ? 'animate-ping' : ''
                      }`}
                    />
                  </div>

                  {/* Content */}
                  <div className="w-full flex flex-col items-center md:-mt-4">
                    <h3
                      {...bindElement(
                        bindingRegistry,
                        createElementBinding({
                          sectionKey: 'about.timeline',
                          elementPath: `${itemPath}.year`,
                          semantic: 'text',
                          ownership: 'embedded',
                          editable: true,
                          itemId,
                          collectionPath: 'milestones',
                        })
                      )}
                      data-page-builder-config-path={JSON.stringify(['milestones', index, 'year'])}
                      className="text-3xl font-black text-slate-900 tracking-tighter mb-2"
                    >
                      {item.year ?? ''}
                    </h3>
                    <p
                      {...bindElement(
                        bindingRegistry,
                        createElementBinding({
                          sectionKey: 'about.timeline',
                          elementPath: `${itemPath}.description`,
                          semantic: 'text',
                          ownership: 'embedded',
                          editable: true,
                          itemId,
                          collectionPath: 'milestones',
                        })
                      )}
                      data-page-builder-config-path={JSON.stringify([
                        'milestones',
                        index,
                        'description',
                      ])}
                      className="text-slate-600 text-sm leading-relaxed"
                    >
                      {item.description ?? ''}
                    </p>
                  </div>
                </RevealItem>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
