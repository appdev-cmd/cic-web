'use client';

import { ArrowUpRight, Phone } from 'lucide-react';
import {
  RuntimeCtaButton,
  type RuntimeCtaData,
} from '@/shared/components/rich-text/RuntimeCtaButton';
import { typeLabel } from '@/shared/components/Typography';
import type { AppLocale } from '@/shared/i18n/config';
import { Reveal } from '@shared/motion';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { formatHotlineHref } from './serviceHelpers';

interface ServiceContactBandProps {
  isEn: boolean;
  locale?: AppLocale;
  title: string;
  description: string;
  ctaLabel: string;
  contactCta?: RuntimeCtaData | null;
  hotline: string;
  onOpenConsultation: () => void;
  onOpenCtaForm?: (formId: string, title: string, ctaId?: string) => void;
}

export function ServiceContactBand({
  isEn,
  locale,
  title,
  description,
  ctaLabel,
  contactCta,
  hotline,
  onOpenConsultation,
  onOpenCtaForm,
}: ServiceContactBandProps) {
  const workspace: AppLocale = locale ?? (isEn ? 'en' : 'vi');

  return (
    <section id={SECTION_ANCHOR_IDS.servicesContact} className="py-12 md:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm">
          <div className="bg-orange-50/75 border border-orange-200/80 rounded-[12px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="max-w-xl">
              <span className={`block ${typeLabel} text-orange-700 mb-3`}>
                {isEn ? 'CONNECT WITH CIC' : 'KẾT NỐI CÙNG CIC'}
              </span>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-slate-950 tracking-tight leading-snug">
                {title}
              </h2>
              <p className="mt-2.5 text-[15px] text-slate-600 leading-relaxed">
                {description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center gap-3.5 shrink-0">
              {contactCta ? (
                <RuntimeCtaButton
                  cta={contactCta}
                  workspace={workspace}
                  fallbackLabel={ctaLabel}
                  onOpenForm={onOpenCtaForm}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[8px] text-sm font-semibold shadow-sm shadow-orange-600/20 transition-colors cursor-pointer"
                />
              ) : (
                <button
                  type="button"
                  onClick={onOpenConsultation}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 transition-colors cursor-pointer"
                >
                  <span>{ctaLabel}</span>
                  <ArrowUpRight size={16} />
                </button>
              )}

              <a
                href={formatHotlineHref(hotline)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-800 transition-colors"
              >
                <Phone size={15} className="shrink-0" />
                <span>{hotline}</span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
