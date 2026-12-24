'use client';

import Link from 'next/link';
import {
  buildServiceDomainHref,
  SERVICE_DOMAINS,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import { AccentHeading, typeH2, typeLabel } from '@/shared/components/Typography';
import type { Locale } from '@/shared/i18n';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import type { ServiceDetail } from '../types';
import { resolveServiceCategoryKey } from './serviceHelpers';

interface ServiceDomainGridProps {
  services: ServiceDetail[];
  domains?: readonly ServiceDomainOption[];
  locale: Locale;
  catalogTitle: string;
  catalogSubtitle: string;
}

export function ServiceDomainGrid({
  services,
  domains,
  locale,
  catalogTitle,
  catalogSubtitle,
}: ServiceDomainGridProps) {
  const isEn = locale === 'en';
  const activeDomains = domains && domains.length > 0 ? domains : SERVICE_DOMAINS;

  const domainCounts: Record<string, number> = {};
  for (const domain of activeDomains) domainCounts[domain.key] = 0;
  for (const service of services) {
    const key = resolveServiceCategoryKey(service, activeDomains);
    domainCounts[key] = (domainCounts[key] ?? 0) + 1;
  }

  return (
    <section
      id={SECTION_ANCHOR_IDS.servicesList}
      className="scroll-mt-24 py-14 md:py-16 bg-slate-50 border-y border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-9 mb-9">
          <div>
            <span className={`block ${typeLabel} text-orange-700 mb-3`}>
              {isEn ? 'AREAS OF EXPERTISE' : 'LĨNH VỰC CHUYÊN MÔN'}
            </span>
            <h2 className={`${typeH2} !normal-case !font-bold text-slate-950`}>
              <AccentHeading text={catalogTitle} />
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-[400px]">
            {catalogSubtitle}
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeDomains.map((domain, index) => {
            const fallback = SERVICE_DOMAINS.find((item) => item.key === domain.key);
            const label = isEn ? domain.labelEn : domain.labelVi;
            const eyebrow = isEn
              ? domain.eyebrowEn || fallback?.eyebrowEn || ''
              : domain.eyebrowVi || fallback?.eyebrowVi || '';
            const description = isEn
              ? domain.descriptionEn || fallback?.descriptionEn || ''
              : domain.descriptionVi || fallback?.descriptionVi || '';
            const image = domain.image || fallback?.image || '/images/services/domain-construction.jpg';
            const count = domainCounts[domain.key] ?? 0;
            const href = buildServiceDomainHref(domain, isEn ? 'en' : 'vi');

            return (
              <RevealItem
                key={domain.key}
                index={index}
                columns={3}
                step={0.09}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
              >
                <Link
                  href={href}
                  className="group relative flex flex-col h-full overflow-hidden rounded-[12px] border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-orange-300 hover:shadow-lg"
                >
                  <div className="h-[220px] sm:h-[226px] overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={image}
                      alt={label}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-6 flex flex-col flex-1">
                    {eyebrow && (
                      <small className="block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 mb-3">
                        {eyebrow}
                      </small>
                    )}

                    <h3 className="font-display text-xl lg:text-[22px] font-bold text-slate-950 group-hover:text-orange-600 transition-colors leading-snug min-h-[56px]">
                      {label}
                    </h3>

                    {description && (
                      <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mt-3 mb-6 flex-1">
                        {description}
                      </p>
                    )}

                    <div className="mt-auto pt-4 border-t border-slate-100 w-full flex items-center justify-between text-sm font-semibold text-orange-600">
                      <span>{isEn ? 'Explore services' : 'Xem dịch vụ'}</span>
                      <span className="text-xs font-medium text-slate-500 group-hover:text-orange-700 transition-colors">
                        {isEn
                          ? `${count} ${count === 1 ? 'service' : 'services'}`
                          : `${count} dịch vụ`}
                      </span>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 inset-x-6 h-[3px] rounded-full bg-gradient-to-r from-orange-600 to-orange-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                  />
                </Link>
              </RevealItem>
            );
          })}
        </div>
      </div>
    </section>
  );
}
