'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { ServicesPageConfigView } from '@/features/services/domain/serviceCatalogContract';
import { typeBodyLead, typeHero, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal } from '@shared/motion';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

interface ServiceHeroSectionProps {
  isEn: boolean;
  pageConfig: ServicesPageConfigView;
  onNavigateHome?: () => void;
}

export function ServiceHeroSection({ isEn, pageConfig, onNavigateHome }: ServiceHeroSectionProps) {
  const handleScrollToDomains = () => {
    const el = document.getElementById(SECTION_ANCHOR_IDS.servicesList);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id={SECTION_ANCHOR_IDS.servicesHero}
      className="relative bg-white pt-7 pb-12 md:pt-8 md:pb-14 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal trigger="mount" variant="fade" duration={MOTION_DURATION.fast}>
          <nav
            aria-label={isEn ? 'Breadcrumb' : 'Điều hướng'}
            className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-6 md:mb-8"
          >
            <Link
              href={isEn ? '/en' : '/'}
              onClick={(e) => {
                if (onNavigateHome) {
                  e.preventDefault();
                  onNavigateHome();
                }
              }}
              className="hover:text-orange-600 transition-colors"
            >
              {isEn ? 'Home' : 'Trang chủ'}
            </Link>
            <ChevronRight size={13} className="text-slate-400 shrink-0" />
            <span className="text-slate-800 font-semibold">{isEn ? 'Services' : 'Dịch vụ'}</span>
          </nav>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-14 items-center">
          <Reveal trigger="mount" variant="left" distance="md" duration={MOTION_DURATION.base} className="min-w-0">
            <span className={`block ${typeLabel} text-orange-700 mb-4`}>
              {isEn ? 'CONSULTING & SOLUTIONS' : 'DỊCH VỤ TƯ VẤN & GIẢI PHÁP'}
            </span>

            <h1
              className={`${typeHero} !text-[length:clamp(2.15rem,3.6vw,3.5rem)] !font-bold !leading-[1.15] text-slate-950`}
            >
              {pageConfig.heroTitleLine1}
              <span className="block mt-1">
                <span className="relative inline-block text-orange-600">
                  {pageConfig.heroTitleLine2}
                  <span
                    aria-hidden="true"
                    className="block h-[3px] w-full rounded-full bg-gradient-to-r from-orange-400/90 to-transparent mt-1.5"
                  />
                </span>
              </span>
            </h1>

            <p className={`${typeBodyLead} !font-normal text-slate-600 max-w-[530px] mt-5 mb-7`}>
              {pageConfig.heroDescription}
            </p>

            <button
              type="button"
              onClick={handleScrollToDomains}
              className="inline-flex items-center justify-center px-6 py-3 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              {pageConfig.heroCtaLabel}
            </button>
          </Reveal>

          <Reveal trigger="mount" variant="right" distance="md" delay={0.1} duration={MOTION_DURATION.base} className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-3.5 -bottom-3.5 w-[72px] h-[72px] border-l-[3px] border-b-[3px] border-orange-400 rounded-bl-[20px] z-0"
            />
            <div className="relative z-10 overflow-hidden rounded-tl-[36px] sm:rounded-tl-[56px] rounded-tr-[8px] rounded-br-[36px] sm:rounded-br-[56px] rounded-bl-[8px] border border-slate-200/80 shadow-md bg-slate-100">
              <img
                src={pageConfig.heroPrimaryImage || '/images/services/domain-construction.jpg'}
                alt={
                  isEn
                    ? 'CIC engineering specialists and digital consulting services'
                    : 'Chuyên gia kỹ thuật và dịch vụ tư vấn chuyển đổi số CIC'
                }
                referrerPolicy="no-referrer"
                className="w-full h-[250px] sm:h-[340px] lg:h-[370px] object-cover object-center block"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
