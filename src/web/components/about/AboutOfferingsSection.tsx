import React from 'react';
import {
  Box,
  Building2,
  Compass,
  Cpu,
  Leaf,
  Lightbulb,
  ShieldCheck,
} from 'lucide-react';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { SectionHeader } from '@shared/components/Typography';
import { BIMIcon } from '@shared/components/Icons';
import {
  ABOUT_OFFERING_DEFAULT_IMAGES,
  ABOUT_OFFERING_ICON_ORDER,
  type AboutOfferingIconKey,
  type AboutOfferingItem,
} from '@/shared/page-content/aboutOfferingsDefaults';
import { createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import type { PageRenderPolicy } from '@shared/page-content/models';
import { bindElement, textFrom } from './aboutUtils';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

interface AboutOfferingsSectionProps {
  offeringsConfig: Record<string, unknown>;
  displayedOfferingsItems: readonly AboutOfferingItem[];
  bindingRegistry: ElementBindingRegistry;
  renderPolicy: PageRenderPolicy;
  resolveMediaUrl: (id: string) => string;
  isEn: boolean;
}

const OFFERING_ICONS: Record<AboutOfferingIconKey, React.ReactNode> = {
  bim: <BIMIcon />,
  shield: <ShieldCheck />,
  cpu: <Cpu />,
  building: <Building2 />,
  box: <Box />,
  lightbulb: <Lightbulb />,
  leaf: <Leaf />,
  compass: <Compass />,
};

export function AboutOfferingsSection({
  offeringsConfig,
  displayedOfferingsItems,
  bindingRegistry,
  renderPolicy,
  resolveMediaUrl,
  isEn,
}: AboutOfferingsSectionProps) {
  return (
    <section
      data-page-builder-section-key="about.offerings"
      id={SECTION_ANCHOR_IDS.aboutOfferings}
      className="py-12 md:py-16 bg-transparent text-slate-900 relative overflow-hidden z-10 border-b border-slate-100"
    >
      <div className="w-full relative z-10">
        <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
          <SectionHeader
            title={textFrom(
              offeringsConfig,
              'title',
              isEn ? 'PRODUCTS AND SERVICES OFFERED' : 'SẢN PHẨM VÀ DỊCH VỤ CUNG CẤP'
            )}
            sub={textFrom(
              offeringsConfig,
              'subtitle',
              isEn
                ? 'Affirming capability through core technological solutions'
                : 'Khẳng định năng lực qua các giải pháp công nghệ cốt lõi'
            )}
            titleProps={
              {
                ...bindElement<HTMLHeadingElement>(
                  bindingRegistry,
                  createElementBinding({
                    sectionKey: 'about.offerings',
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
                    sectionKey: 'about.offerings',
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
        </Reveal>

        <div
          data-page-collection="product service"
          className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6"
        >
          {displayedOfferingsItems.map((item, i) => {
            const fallbackKey = ABOUT_OFFERING_ICON_ORDER[i % ABOUT_OFFERING_ICON_ORDER.length];
            const iconKey = item.icon && item.icon in OFFERING_ICONS ? item.icon : fallbackKey;
            const icon = OFFERING_ICONS[iconKey];
            const rawImgId =
              item.imageId?.trim() ||
              ABOUT_OFFERING_DEFAULT_IMAGES[i % ABOUT_OFFERING_DEFAULT_IMAGES.length];
            const resolvedSrc = resolveMediaUrl(rawImgId)?.trim() || rawImgId;

            return (
              <RevealItem
                key={i}
                index={i}
                columns={4}
                step={0.08}
                maxDelay={0.3}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                disabled={!renderPolicy.motionEnabled}
                className="h-full"
              >
                <article className="group relative flex h-full flex-col overflow-hidden rounded-[14px] border border-[#dce2e7] bg-white shadow-[0_4px_14px_rgba(23,36,50,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-[0_12px_28px_rgba(23,36,50,0.09)]">
                  <div className="relative w-full aspect-[2.05/1] overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={resolvedSrc}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      data-page-builder-media-path={JSON.stringify(['items', i, 'imageId'])}
                      data-page-builder-media-id={rawImgId}
                      className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
                    />
                  </div>

                  <div
                    className="relative flex-1 bg-white px-5 pt-7 pb-6 -mt-[9px]"
                    style={{ borderRadius: '0 48% 0 0 / 0 27px 0 0' }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[13px] -top-[42px] grid h-[64px] w-[78px] place-items-center rounded-t-[16px] bg-white text-[#f45b18] [&>svg]:h-[32px] [&>svg]:w-[32px] [&>svg]:stroke-[1.65]"
                      style={{ clipPath: 'polygon(18% 0, 75% 0, 100% 100%, 0 100%)' }}
                    >
                      {icon}
                    </div>

                    <h3
                      data-page-builder-config-path={JSON.stringify(['items', i, 'title'])}
                      className="mb-2.5 text-[17px] xl:text-[18px] font-bold leading-[1.3] tracking-[-0.02em] text-[#172432]"
                    >
                      {item.title}
                    </h3>

                    <p
                      data-page-builder-config-path={JSON.stringify(['items', i, 'desc'])}
                      className="text-[13.5px] xl:text-[14px] leading-[1.6] text-[#5e6c79] text-justify"
                    >
                      {item.desc}
                    </p>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </div>
      </div>
    </section>
  );
}
