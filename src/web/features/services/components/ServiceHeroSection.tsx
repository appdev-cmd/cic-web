'use client';

import { ChevronRight } from 'lucide-react';
import type { ServicesPageConfigView } from '@/features/services/domain/serviceCatalogContract';
import { typeBodyLead, typeButton, typeHero, typeLabel } from '@/shared/components/Typography';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

interface ServiceHeroSectionProps {
  isEn: boolean;
  pageConfig: ServicesPageConfigView;
  onNavigateHome?: () => void;
}

export function ServiceHeroSection({ isEn, pageConfig, onNavigateHome }: ServiceHeroSectionProps) {
  const handleScrollToCatalog = () => {
    const el = document.getElementById(SECTION_ANCHOR_IDS.servicesList);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id={SECTION_ANCHOR_IDS.servicesHero}
      className="relative overflow-hidden bg-[#0b1b36] text-white py-14 md:py-20"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
          backgroundSize: '52px 52px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label={isEn ? 'Breadcrumb' : 'Điều hướng'}
          className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-6"
        >
          <button
            type="button"
            onClick={() => onNavigateHome?.()}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {isEn ? 'Home' : 'Trang chủ'}
          </button>
          <ChevronRight size={13} className="text-slate-500 shrink-0" />
          <span className="text-white">{isEn ? 'Services' : 'Dịch vụ'}</span>
        </nav>

        <span className={`block ${typeLabel} text-slate-300 mb-4`}>
          {isEn ? 'CIC TECHNOLOGY & CONSULTANCY JSC' : 'CÔNG TY CỔ PHẦN CÔNG NGHỆ VÀ TƯ VẤN CIC'}
        </span>

        <h1 className={`${typeHero} text-white max-w-[980px]`}>
          {pageConfig.heroTitleLine1}
          <span className="block text-orange-400 mt-1">{pageConfig.heroTitleLine2}</span>
        </h1>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <p className={`${typeBodyLead} text-slate-300 max-w-[600px]`}>
            {pageConfig.heroDescription}
          </p>

          <button
            type="button"
            onClick={handleScrollToCatalog}
            className={`inline-flex items-center justify-center px-6 py-3 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white shadow-sm transition-all hover:-translate-y-0.5 cursor-pointer shrink-0 ${typeButton} !normal-case`}
          >
            {pageConfig.heroCtaLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
