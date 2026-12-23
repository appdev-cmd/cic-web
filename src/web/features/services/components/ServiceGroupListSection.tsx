'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ServiceDomainOption } from '@/features/services/domain/serviceCatalogContract';
import { typeH2 } from '@/shared/components/Typography';
import type { Locale } from '@/shared/i18n';
import { Reveal } from '@shared/motion';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import type { ServiceDetail } from '../types';
import { getCleanServiceTitle, getServiceExcerpt } from './serviceHelpers';
import { ServiceVisualArtwork } from './ServiceVisualArtwork';

interface ServiceGroupListSectionProps {
  domain: ServiceDomainOption;
  services: ServiceDetail[];
  locale: Locale;
  onNavigateToList?: () => void;
  onSelectService?: (serviceId: string) => void;
}

export function ServiceGroupListSection({
  domain,
  services,
  locale,
  onNavigateToList,
  onSelectService,
}: ServiceGroupListSectionProps) {
  const isEn = locale === 'en';
  const domainLabel = isEn ? domain.labelEn : domain.labelVi;
  const gridColsClass =
    services.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="py-12 md:py-16 bg-slate-50 border-y border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className={`${typeH2} !normal-case !font-bold !text-2xl sm:!text-[1.8rem] text-slate-950 mb-7`}>
          {isEn ? 'Services in this Practice' : 'Dịch vụ trong lĩnh vực'}
        </h2>

        {services.length === 0 ? (
          <div className="rounded-[12px] border border-slate-200 bg-white py-14 px-6 text-center space-y-4">
            <p className="text-sm font-medium text-slate-600">
              {isEn
                ? 'No published services are assigned to this practice area yet.'
                : 'Hiện chưa có dịch vụ nào được xuất bản trong lĩnh vực này.'}
            </p>
            <Link
              href={isEn ? '/en/services' : '/services'}
              onClick={(e) => {
                if (onNavigateToList) {
                  e.preventDefault();
                  onNavigateToList();
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors"
            >
              <ArrowLeft size={14} />
              <span>{isEn ? 'Back to all service areas' : 'Trở về các lĩnh vực dịch vụ'}</span>
            </Link>
          </div>
        ) : (
          <div className={`grid ${gridColsClass} gap-6 items-stretch`}>
            {services.map((service, index) => {
              const cleanTitle = getCleanServiceTitle(service.title);
              const excerpt = getServiceExcerpt(service);
              const detailHref = buildPublicDetailHref(locale, 'services', service.slug || service.id);
              const preset = service.cardVisualPreset ?? 'image';

              return (
                <Reveal
                  key={service.id}
                  variant="up"
                  distance="sm"
                  delay={Math.min(index, 2) * 0.07}
                >
                  <Link
                    href={detailHref}
                    onClick={(e) => {
                      if (
                        onSelectService &&
                        !e.metaKey &&
                        !e.ctrlKey &&
                        !e.shiftKey &&
                        !e.altKey &&
                        e.button === 0
                      ) {
                        e.preventDefault();
                        onSelectService(service.id);
                      }
                    }}
                    className="group relative flex flex-col h-full overflow-hidden rounded-[12px] border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-orange-300 hover:shadow-lg"
                  >
                    <div
                      className={`relative overflow-hidden flex items-center justify-center bg-[#0b1b36] shrink-0 ${
                        preset === 'image' ? 'h-[225px]' : 'h-[240px] sm:h-[245px] p-3.5 sm:p-4'
                      }`}
                    >
                      <ServiceVisualArtwork
                        preset={preset}
                        image={
                          preset === 'bim'
                            ? service.landingConfig?.hero.visualImage || service.image
                            : service.image
                        }
                        alt={cleanTitle}
                        infoCaption={
                          preset === 'bim' ? service.landingConfig?.hero.visualInfoCaption : undefined
                        }
                        infoTitle={
                          preset === 'bim' ? service.landingConfig?.hero.visualInfoTitle : undefined
                        }
                        miniTags={
                          preset === 'bim' ? service.landingConfig?.hero.visualMiniTags : undefined
                        }
                        compact={preset !== 'image'}
                      />
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col flex-1">
                      <small className="block text-xs font-semibold text-slate-500 mb-2">
                        {domainLabel}
                      </small>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 group-hover:text-orange-600 leading-snug transition-colors">
                        {cleanTitle}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mt-3 mb-5 flex-1">
                        {excerpt}
                      </p>

                      <div className="mt-auto pt-3.5 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-orange-600">
                        <span>{isEn ? 'View details' : 'Xem chi tiết'}</span>
                        <ArrowRight
                          size={15}
                          className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 inset-x-6 h-[3px] rounded-full bg-gradient-to-r from-orange-600 to-orange-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                    />
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}

        <div className="mt-8">
          <Link
            href={isEn ? '/en/services' : '/services'}
            onClick={(e) => {
              if (onNavigateToList) {
                e.preventDefault();
                onNavigateToList();
              }
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>{isEn ? 'Back to all service areas' : 'Trở về các lĩnh vực dịch vụ'}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
