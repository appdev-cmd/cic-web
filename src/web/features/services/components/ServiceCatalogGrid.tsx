'use client';

import type { MouseEvent } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  SERVICE_DOMAINS,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import type { Locale } from '@/shared/i18n';
import { Reveal } from '@shared/motion';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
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

  const categoryCounts: Record<string, number> = {
    all: services.length,
  };
  for (const domain of activeDomains) {
    categoryCounts[domain.key] = 0;
  }
  for (const service of services) {
    const key = resolveServiceCategoryKey(service, activeDomains);
    categoryCounts[key] = (categoryCounts[key] ?? 0) + 1;
  }

  const normalizedQuery = normalizeSearchText(searchQuery);
  const filteredServices = services.filter((service) => {
    const categoryKey = resolveServiceCategoryKey(service, activeDomains);
    if (activeCategory !== 'all' && categoryKey !== activeCategory) {
      return false;
    }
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
    <section id="danh-muc" className="scroll-mt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Catalog Heading */}
        <Reveal variant="up" distance="sm" className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
                {catalogTitle}
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 max-w-2xl">
                {catalogSubtitle}
              </p>
            </div>
          </div>
        </Reveal>

        {/* Toolbar: Domain Pills + Search */}
        <div className="border-y border-slate-200 py-4 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label={isEn ? 'Service domain filters' : 'Lọc theo lĩnh vực dịch vụ'}
            className="flex flex-wrap items-center gap-2"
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
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-600 text-white shadow-sm'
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
              className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 focus:outline-none transition-colors"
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

        {/* Result Count */}
        <p className="text-xs font-medium text-slate-500 mb-6">
          {isEn
            ? `Showing ${filteredServices.length} of ${services.length} services`
            : `Hiển thị ${filteredServices.length} / ${services.length} dịch vụ`}
        </p>

        {/* 6-Column Bento Editorial Grid or Clean Empty State */}
        {filteredServices.length === 0 ? (
          <div className="rounded-[14px] border border-slate-200 bg-slate-50/70 py-14 px-6 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
              <Search size={18} />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {isEn
                ? searchQuery
                  ? `No services matched "${searchQuery}".`
                  : 'No services found in this category.'
                : searchQuery
                ? `Không tìm thấy dịch vụ nào phù hợp với "${searchQuery}".`
                : 'Chưa có dịch vụ nào trong lĩnh vực này.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                onSearchChange('');
              }}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {isEn ? 'Show all services' : 'Xem tất cả dịch vụ'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {filteredServices.map((service, index) => {
              const categoryKey = resolveServiceCategoryKey(service, activeDomains);
              const categoryLabel = getServiceCategoryLabel(categoryKey, locale, activeDomains);
              const cleanTitle = getCleanServiceTitle(service.title);
              const excerpt = getServiceExcerpt(service);
              const detailHref = buildPublicDetailHref(locale, 'services', service.slug || service.id);
              const isFeatured = !isFeaturedDisabled(isFiltered, index);

              if (isFeatured) {
                return (
                  <a
                    key={service.id}
                    href={detailHref}
                    onClick={(e) => handleCardClick(e, service.id)}
                    className="md:col-span-3 min-h-[328px] relative rounded-[14px] overflow-hidden border border-slate-200/80 bg-slate-900 group flex flex-col justify-between p-6 shadow-sm hover:shadow-xl transition-all duration-300"
                  >
                    {service.image?.trim() && (
                      <img
                        src={service.image.trim()}
                        alt={cleanTitle}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(15, 23, 42, 0.92) 0%, rgba(15, 23, 42, 0.50) 52%, rgba(15, 23, 42, 0.16) 100%)',
                      }}
                    />

                    <span className="relative z-10 self-start px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] font-semibold tracking-wide">
                      {categoryLabel}
                    </span>

                    <div className="relative z-10 flex items-end justify-between gap-4 mt-auto pt-24">
                      <div className="min-w-0">
                        <h3 className="text-xl sm:text-[22px] font-bold text-white leading-snug tracking-tight group-hover:text-orange-200 transition-colors">
                          {cleanTitle}
                        </h3>
                        <p className="mt-2 text-[13.5px] text-white/80 leading-relaxed line-clamp-2 max-w-xl">
                          {excerpt}
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className="shrink-0 w-10 h-10 rounded-full bg-orange-600 group-hover:bg-orange-500 text-white flex items-center justify-center shadow-md transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      >
                        <ArrowUpRight size={18} />
                      </span>
                    </div>
                  </a>
                );
              }

              return (
                <a
                  key={service.id}
                  href={detailHref}
                  onClick={(e) => handleCardClick(e, service.id)}
                  className="md:col-span-2 rounded-[14px] overflow-hidden bg-white border border-slate-200/90 hover:border-orange-200 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col group"
                >
                  <div className="h-[188px] w-full overflow-hidden bg-slate-100 relative shrink-0">
                    {service.image?.trim() && (
                      <img
                        src={service.image.trim()}
                        alt={cleanTitle}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 mb-1.5">
                      {categoryLabel}
                    </span>
                    <h3 className="text-[17px] font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug mb-2 line-clamp-2">
                      {cleanTitle}
                    </h3>
                    <p className="text-[13.5px] text-slate-600 leading-relaxed line-clamp-3 mb-4 flex-1">
                      {excerpt}
                    </p>

                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-slate-700 group-hover:text-orange-600 transition-colors">
                        {isEn ? 'View details' : 'Xem chi tiết'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 group-hover:bg-orange-600 group-hover:text-white flex items-center justify-center transition-colors"
                      >
                        <ArrowUpRight size={15} />
                      </span>
                    </div>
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

function isFeaturedDisabled(isFiltered: boolean, index: number): boolean {
  return isFiltered || index >= 2;
}
