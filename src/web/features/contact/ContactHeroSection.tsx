'use client';

import Link from 'next/link';
import { ArrowRight, ChevronRight, Clock } from 'lucide-react';
import type { ContactPageConfigView } from '@/features/contact/domain/contactPageConfig';
import { typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal } from '@shared/motion';

interface ContactHeroSectionProps {
  isEn: boolean;
  pageConfig: ContactPageConfigView;
  selectedTopicKey: string;
  motionEnabled: boolean;
  onNavigateHome?: () => void;
  onSelectIntent: (topicKey: string) => void;
}

export function ContactHeroSection({
  isEn,
  pageConfig,
  selectedTopicKey,
  motionEnabled,
  onNavigateHome,
  onSelectIntent,
}: ContactHeroSectionProps) {
  return (
    <section
      data-page-builder-section-key="contact.header"
      className="relative bg-white border-b border-slate-200/80 pt-7 pb-10 md:pt-8 md:pb-12 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 -right-36 h-[560px] w-[560px] rounded-full bg-orange-600 opacity-[0.045] blur-[130px]"
      />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <Reveal trigger="mount" variant="fade" duration={MOTION_DURATION.fast} disabled={!motionEnabled}>
          <nav
            aria-label={isEn ? 'Breadcrumb' : 'Điều hướng'}
            className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-6"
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
            <span className="text-slate-800 font-semibold">{pageConfig.breadcrumbLabel}</span>
          </nav>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-8 lg:gap-11 items-center">
          <Reveal
            trigger="mount"
            variant="left"
            distance="sm"
            duration={MOTION_DURATION.base}
            disabled={!motionEnabled}
            className="min-w-0"
          >
            <div className="flex flex-wrap items-center gap-3 mb-3.5">
              <span className={`${typeLabel} text-orange-700`}>{pageConfig.heroEyebrow}</span>
              {pageConfig.workingHoursBadge && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                  <Clock size={13} className="text-orange-600 shrink-0" />
                  <span>{pageConfig.workingHoursBadge}</span>
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-black uppercase tracking-[-0.03em] leading-[1.1] text-slate-950">
              <span>{pageConfig.heroTitleLine1}</span>
              <span className="block mt-0.5 text-orange-600">{pageConfig.heroTitleLine2}</span>
            </h1>

            <p className="mt-4 mb-5 max-w-[530px] text-[15.5px] sm:text-base leading-relaxed text-slate-600">
              {pageConfig.heroDescription}
            </p>

            {pageConfig.trustPoints.length > 0 && (
              <div className="flex flex-wrap items-center gap-y-2 text-[13px] font-medium text-slate-600">
                {pageConfig.trustPoints.map((point, index) => (
                  <span
                    key={`${point.prefix}-${point.label}-${index}`}
                    className={`inline-flex items-center gap-1.5 ${
                      index < pageConfig.trustPoints.length - 1
                        ? 'pr-4 mr-4 sm:border-r sm:border-slate-200'
                        : ''
                    }`}
                  >
                    {point.prefix && <strong className="font-bold text-orange-600">{point.prefix}</strong>}
                    <span>{point.label}</span>
                  </span>
                ))}
              </div>
            )}
          </Reveal>

          <Reveal
            trigger="mount"
            variant="right"
            distance="sm"
            delay={0.08}
            duration={MOTION_DURATION.base}
            disabled={!motionEnabled}
          >
            <span className="block text-xs font-bold uppercase tracking-wider text-orange-700 mb-3">
              {pageConfig.needsLabel}
            </span>
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              role="group"
              aria-label={pageConfig.needsLabel}
            >
              {pageConfig.intentCards.map((card, index) => {
                const isActive = selectedTopicKey === card.topicKey;
                return (
                  <button
                    key={`${card.topicKey}-${index}`}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectIntent(card.topicKey)}
                    className={`group relative flex flex-col items-start text-left w-full rounded-[10px] border px-4 py-4 pr-9 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-orange-50/80 border-orange-600 shadow-sm shadow-orange-600/10'
                        : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-orange-300 hover:-translate-y-0.5 hover:shadow-sm'
                    }`}
                  >
                    <span
                      className={`text-[14.5px] font-bold leading-snug mb-1 ${
                        isActive ? 'text-orange-800' : 'text-slate-950'
                      }`}
                    >
                      {card.title}
                    </span>
                    {card.description && (
                      <span className="text-[12.5px] leading-snug text-slate-500">
                        {card.description}
                      </span>
                    )}
                    <ArrowRight
                      size={16}
                      className={`absolute top-4 right-3.5 transition-all ${
                        isActive
                          ? 'text-orange-600 translate-x-0.5'
                          : 'text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
