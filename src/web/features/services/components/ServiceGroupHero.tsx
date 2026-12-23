'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
  SERVICE_DOMAINS,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import { typeBodyLead, typeH1, typeLabel } from '@/shared/components/Typography';

interface ServiceGroupHeroProps {
  domain: ServiceDomainOption;
  isEn: boolean;
  onNavigateHome?: () => void;
  onNavigateToList?: () => void;
}

export function ServiceGroupHero({
  domain,
  isEn,
  onNavigateHome,
  onNavigateToList,
}: ServiceGroupHeroProps) {
  const fallback = SERVICE_DOMAINS.find((item) => item.key === domain.key);
  const label = isEn ? domain.labelEn : domain.labelVi;
  const description = isEn
    ? domain.descriptionEn || fallback?.descriptionEn || ''
    : domain.descriptionVi || fallback?.descriptionVi || '';
  const image = domain.image || fallback?.image || '/images/about/offerings/construction-consulting.webp';

  return (
    <section className="bg-white pt-7 pb-10 md:pt-8 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
          <Link
            href={isEn ? '/en/services' : '/services'}
            onClick={(e) => {
              if (onNavigateToList) {
                e.preventDefault();
                onNavigateToList();
              }
            }}
            className="hover:text-orange-600 transition-colors"
          >
            {isEn ? 'Services' : 'Dịch vụ'}
          </Link>
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <span className="text-slate-800 font-semibold">{label}</span>
        </nav>

        <span className={`block ${typeLabel} text-orange-700 mb-3`}>
          {isEn ? 'CONSULTING PRACTICE' : 'LĨNH VỰC TƯ VẤN'}
        </span>

        <h1 className={`${typeH1} !normal-case !font-bold text-slate-950 max-w-4xl`}>
          {label}
        </h1>

        {description && (
          <p className={`${typeBodyLead} !font-normal text-slate-600 max-w-3xl mt-4`}>
            {description}
          </p>
        )}

        <div className="mt-7 overflow-hidden rounded-[14px] sm:rounded-[18px] border border-slate-200/70 shadow-xs bg-slate-100">
          <img
            src={image}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-full h-[220px] sm:h-[290px] object-cover object-center block"
          />
        </div>
      </div>
    </section>
  );
}
