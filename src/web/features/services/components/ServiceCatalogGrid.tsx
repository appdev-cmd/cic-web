'use client';

import type { MouseEvent } from 'react';
import { Search, X } from 'lucide-react';
import {
  SERVICE_DOMAINS,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import type { ServiceThemeAccent } from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeH3, typeLabel } from '@/shared/components/Typography';
import type { Locale } from '@/shared/i18n';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import { SERVICE_THEME_PALETTES } from '../landing/themeTokens';
import type { ServiceDetail } from '../types';
import {
  buildServiceCategoryOptions,
  getCleanServiceTitle,
  getServiceCategoryLabel,
  getServiceExcerpt,
  normalizeSearchText,
  resolveServiceCategoryKey,
  type ServiceCategoryKey,
} from './serviceHelpers';
import { ServiceVisualArtwork } from './ServiceVisualArtwork';

interface ServiceCatalogGridProps {
  services: ServiceDetail[];
  domains?: readonly ServiceDomainOption[];
  locale: Locale;
  catalogTitle: string;
  catalogSubtitle: string;
  activeCategory: ServiceCategoryKey;
  searchQuery: string;
  onCategoryChange: (key: ServiceCategoryKey) => void;
  onSearchChange: (value: string) => void;
  onSelectService: (serviceId: string) => void;
}

export function ServiceCatalogGrid({
  services,
  domains,
  locale,
  catalogTitle,
  catalogSubtitle,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onSelectService,
}: ServiceCatalogGridProps) {
  const isEn = locale === 'en';
  const activeDomains = domains && domains.length > 0 ? domains : SERVICE_DOMAINS;
  const categoryOptions = buildServiceCategoryOptions(activeDomains);

  const categoryCounts: Record<string, number> = { all: services.length };
  for (const domain of activeDomains) categoryCounts[domain.key] = 0;
  for (const service of services) {
    const key = resolveServiceCategoryKey(service, activeDomains);
    categoryCounts[key] = (categoryCounts[key] ?? 0) + 1;
  }

  const normalizedQuery = normalizeSearchText(searchQuery);
  const filteredServices = services.filter((service) => {
    const categoryKey = resolveServiceCategoryKey(service, activeDomains);
    if (activeCategory !== 'all' && categoryKey !== activeCategory) return false;
    if (!normalizedQuery) return true;

    const searchable = normalizeSearchText(
      [
        service.title,
        service.shortDesc,
        service.tagline ?? '',
        getServiceCategoryLabel(categoryKey, locale, activeDomains),
        ...(service.tags ?? []),
      ].join(' '),
    );
    return searchable.includes(normalizedQuery);
  });

  const isFiltered = activeCategory !== 'all' || normalizedQuery.length > 0;

  const handleCardClick = (event: MouseEvent<HTMLAnchorElement>, serviceId: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onSelectService(serviceId);
  };

  return (
    <section id="danh-muc" className="scroll-mt-24 py-14 md:py-18 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className={`${typeH2} !normal-case text-slate-900`}>{catalogTitle}</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              {catalogSubtitle}
            </p>
          </div>
          <div className="relative w-full lg:w-[290px] shrink-0">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Search size={16} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label={isEn ? 'Search consulting services' : 'Tìm kiếm dịch vụ'}
              placeholder={isEn ? 'Search services...' : 'Tìm kiếm dịch vụ...'}
              className="w-full rounded-[8px] border border-slate-200 bg-slate-50 pl-10 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={isEn ? 'Clear search' : 'Xóa tìm kiếm'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div
          role="tablist"
          aria-label={isEn ? 'Service domain filters' : 'Lọc theo lĩnh vực dịch vụ'}
          className="flex flex-wrap items-center gap-2 pb-5 mb-8 border-b border-slate-200"
        >
          {categoryOptions.map((option) => {
            const isActive = activeCategory === option.key;
            const count = categoryCounts[option.key] ?? 0;
            return (
              <button
                key={option.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategoryChange(option.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600'
                }`}
              >
                <span>{isEn ? option.labelEn : option.labelVi}</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredServices.length === 0 ? (
          <div className="rounded-[10px] border border-slate-200 bg-slate-50 py-14 px-6 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
              <Search size={18} />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {isEn
                ? 'No matching services found.'
                : 'Không tìm thấy dịch vụ phù hợp.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                onSearchChange('');
              }}
              className="inline-flex items-center px-4 py-2 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {isEn ? 'Show all services' : 'Xem tất cả dịch vụ'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredServices.map((service, index) => {
              const categoryKey = resolveServiceCategoryKey(service, activeDomains);
              const categoryLabel = getServiceCategoryLabel(categoryKey, locale, activeDomains);
              const cleanTitle = getCleanServiceTitle(service.title);
              const excerpt = getServiceExcerpt(service);
              const detailHref = buildPublicDetailHref(locale, 'services', service.slug || service.id);
              const accent: ServiceThemeAccent = service.themeAccent ?? 'orange';
              const p = SERVICE_THEME_PALETTES[accent];
              const preset = service.cardVisualPreset ?? 'image';
              const isFeatured = !isFiltered && index === 0;

              return (
                <a
                  key={service.id}
                  href={detailHref}
                  onClick={(e) => handleCardClick(e, service.id)}
                  className={`group rounded-[10px] border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 ${
                    isFeatured
                      ? 'md:col-span-2 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]'
                      : 'flex flex-col'
                  }`}
                >
                  <div
                    className={`relative overflow-hidden flex items-center justify-center ${
                      accent === 'green' ? 'bg-[#092e2a]' : 'bg-[#0b1b36]'
                    } ${
                      preset === 'image'
                        ? isFeatured
                          ? 'min-h-[280px] lg:min-h-[340px]'
                          : 'h-[240px]'
                        : isFeatured
                        ? 'p-6 sm:p-8 min-h-[280px] lg:min-h-[340px]'
                        : 'p-5 h-[245px]'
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

                  <div
                    className={`flex flex-col ${
                      isFeatured ? 'p-7 sm:p-10 justify-center items-start' : 'p-6 sm:p-7 flex-1'
                    }`}
                  >
                    <span className={`block ${typeLabel} mb-2.5 ${p.eyebrow}`}>
                      {categoryLabel}
                    </span>
                    <h3
                      className={`${
                        isFeatured ? `${typeH2} !normal-case` : typeH3
                      } text-slate-900 mb-3`}
                    >
                      {cleanTitle}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-5">
                      {excerpt}
                    </p>
                    <span
                      className={`mt-auto self-start inline-block text-sm font-bold border-b-2 pb-0.5 ${p.accentText} ${p.accentLinkBorder}`}
                    >
                      {isEn ? 'View service page' : 'Xem trang dịch vụ'}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
