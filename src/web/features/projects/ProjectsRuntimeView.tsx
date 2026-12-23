'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { Search, ChevronLeft, ChevronRight, ArrowRight, RotateCcw, X } from 'lucide-react';
import type { ProjectListItemViewModel } from '@/features/projects/types';
import { useI18n } from '@/shared/i18n';
import { AccentHeading } from '@shared/components/Typography';
import { parseProjectUrlFilters, serializeProjectUrlFilters, type ProjectUrlFilters } from '@/web/utils/catalogFilterUrl';
import { useDebouncedValue, useUrlFilterSync } from '@/web/utils/useUrlFilterSync';

interface ProjectsRuntimeViewProps {
  projects: ProjectListItemViewModel[];
  initialFilters?: ProjectUrlFilters;
  syncUrl?: boolean;
  onSelectProject?: (id: string) => void;
}

function matchFilterOption(raw: string | undefined, options: string[]): string {
  const cleaned = (raw ?? '').trim();
  if (!cleaned || cleaned.toUpperCase() === 'ALL') return 'ALL';
  const matched = options.find((opt) => opt.toLowerCase().trim() === cleaned.toLowerCase());
  return matched ?? 'ALL';
}

export function ProjectsRuntimeView({
  projects,
  initialFilters,
  syncUrl,
  onSelectProject,
}: ProjectsRuntimeViewProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const isUrlSyncEnabled = syncUrl ?? !onSelectProject;

  // Extract unique filter items
  const sectors = useMemo(
    () => [
      'ALL',
      ...(Array.from(new Set(projects.map((p) => p.sector?.trim()).filter(Boolean))) as string[]),
    ],
    [projects]
  );
  const solutions = useMemo(
    () => ['ALL', ...(Array.from(new Set(projects.map((p) => p.solution).filter(Boolean))) as string[])],
    [projects]
  );
  const customers = useMemo(
    () => ['ALL', ...(Array.from(new Set(projects.map((p) => p.customerName).filter(Boolean))) as string[])],
    [projects]
  );

  const [searchQuery, setSearchQuery] = useState(() => initialFilters?.q ?? '');
  const [selectedSector, setSelectedSector] = useState(() =>
    matchFilterOption(initialFilters?.sector, sectors),
  );
  const [selectedSolution, setSelectedSolution] = useState(() =>
    matchFilterOption(initialFilters?.solution, solutions),
  );
  const [selectedCustomer, setSelectedCustomer] = useState(() =>
    matchFilterOption(initialFilters?.client, customers),
  );
  const [currentPage, setCurrentPage] = useState(() => initialFilters?.page ?? 1);
  const itemsPerPage = 6;
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const lastInitialFiltersKeyRef = useRef(
    initialFilters ? serializeProjectUrlFilters(initialFilters) : '',
  );

  useEffect(() => {
    if (!initialFilters) return;
    const nextKey = serializeProjectUrlFilters(initialFilters);
    if (nextKey === lastInitialFiltersKeyRef.current) return;
    lastInitialFiltersKeyRef.current = nextKey;
    setSearchQuery(initialFilters.q);
    setSelectedSector(matchFilterOption(initialFilters.sector, sectors));
    setSelectedSolution(matchFilterOption(initialFilters.solution, solutions));
    setSelectedCustomer(matchFilterOption(initialFilters.client, customers));
    setCurrentPage(initialFilters.page);
  }, [initialFilters, sectors, solutions, customers]);

  const sectorRailRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateSectorScrollState = useCallback(() => {
    const el = sectorRailRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateSectorScrollState();
    const el = sectorRailRef.current;
    if (!el) return;

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSectorScrollState) : null;
    observer?.observe(el);
    window.addEventListener('resize', updateSectorScrollState);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSectorScrollState);
    };
  }, [sectors.length, updateSectorScrollState]);

  const scrollSectorRail = useCallback((direction: 'left' | 'right') => {
    const el = sectorRailRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  }, []);

  // Filter projects logic
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSector = selectedSector === 'ALL' || project.sector?.trim() === selectedSector;
      const matchesSolution = selectedSolution === 'ALL' || project.solution === selectedSolution;
      const matchesCustomer = selectedCustomer === 'ALL' || project.customerName === selectedCustomer;
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        project.title.toLowerCase().includes(query) ||
        (project.tagline && project.tagline.toLowerCase().includes(query)) ||
        (project.summary && project.summary.toLowerCase().includes(query)) ||
        (project.location && project.location.toLowerCase().includes(query));

      return matchesSector && matchesSolution && matchesCustomer && matchesSearch;
    });
  }, [projects, selectedSector, selectedSolution, selectedCustomer, searchQuery]);

  // Pagination calculation
  const totalItems = filteredProjects.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedProjects = filteredProjects.slice(startIndex, startIndex + itemsPerPage);

  const handlePopState = useCallback(
    (params: URLSearchParams) => {
      const parsed = parseProjectUrlFilters(params);
      setSearchQuery(parsed.q);
      setSelectedSector(matchFilterOption(parsed.sector, sectors));
      setSelectedSolution(matchFilterOption(parsed.solution, solutions));
      setSelectedCustomer(matchFilterOption(parsed.client, customers));
      setCurrentPage(parsed.page);
    },
    [sectors, solutions, customers],
  );

  useUrlFilterSync({
    enabled: isUrlSyncEnabled,
    queryString: serializeProjectUrlFilters({
      sector: selectedSector,
      solution: selectedSolution,
      client: selectedCustomer,
      q: debouncedSearch,
      page: safeCurrentPage,
    }),
    onPopState: handlePopState,
  });

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSector('ALL');
    setSelectedSolution('ALL');
    setSelectedCustomer('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="pt-8 pb-20 relative z-10 bg-slate-50/50 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-6">
        <div className="space-y-12">
          {/* Header section */}
          <Reveal trigger="mount" variant="left" distance="sm" className="border-l-4 border-orange-600 pl-6 space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold text-slate-950 dark:text-white uppercase tracking-tight">
              <AccentHeading text={t.projects.catalogTitle} />
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {t.projects.catalogSubtitle}
            </p>
          </Reveal>

          {/* SLEEK FILTER & CATEGORY TABS */}
          <div className="space-y-6 pt-2 border-t border-slate-200/80">
            {/* Sector Category Pill Tabs */}
            <div className="relative">
              {canScrollLeft && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-slate-50 via-slate-50/90 to-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => scrollSectorRail('left')}
                    aria-label={isEn ? 'Scroll sectors left' : 'Cuộn trái danh sách lĩnh vực'}
                    className="absolute left-0 top-[calc(50%-4px)] z-20 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:border-orange-500 hover:text-orange-600 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                </>
              )}

              <div
                ref={sectorRailRef}
                onScroll={updateSectorScrollState}
                className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none scroll-smooth"
              >
                {sectors.map((sec) => {
                  const isActive = selectedSector === sec;
                  const label = sec === 'ALL' ? (isEn ? 'All' : 'Tất cả') : sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={(event) => {
                        setSelectedSector(sec);
                        setCurrentPage(1);
                        event.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'nearest',
                          block: 'nearest',
                        });
                      }}
                      className={`shrink-0 px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all rounded-[8px] cursor-pointer ${
                        isActive
                          ? 'bg-[#FC5115] text-white shadow-md'
                          : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200 hover:text-slate-950'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {canScrollRight && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-slate-50 via-slate-50/90 to-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => scrollSectorRail('right')}
                    aria-label={isEn ? 'Scroll sectors right' : 'Cuộn phải danh sách lĩnh vực'}
                    className="absolute right-0 top-[calc(50%-4px)] z-20 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:border-orange-500 hover:text-orange-600 cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>

            {/* Secondary Filter Controls Bar (Search + Solution + Customer) */}
            <div className="flex flex-col md:flex-row flex-wrap gap-3 items-stretch md:items-center">
              {/* Search Bar */}
              <div className="flex-1 min-w-[240px] relative flex items-center">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Search className="text-slate-400" size={16} />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder={t.projects.searchPlaceholder || (isEn ? 'Search projects by name, client, location...' : 'Tìm tên dự án, chủ đầu tư, địa điểm...')}
                  className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-colors rounded-[10px]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label={isEn ? 'Clear search' : 'Xóa từ khóa'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Solution Dropdown */}
              <div className="w-full md:w-56">
                <select
                  value={selectedSolution}
                  onChange={(e) => {
                    setSelectedSolution(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 px-3.5 py-2.5 text-xs font-medium text-slate-700 focus:outline-none transition-colors rounded-[10px] cursor-pointer"
                >
                  <option value="ALL" className="font-normal">
                    {isEn ? 'Solution: All' : 'Giải pháp: Tất cả'}
                  </option>
                  {solutions
                    .filter((s) => s !== 'ALL' && s !== 'Tất cả')
                    .map((sol) => (
                      <option key={sol} value={sol} className="font-normal">
                        {sol}
                      </option>
                    ))}
                </select>
              </div>

              {/* Customer Dropdown */}
              <div className="w-full md:w-56">
                <select
                  value={selectedCustomer}
                  onChange={(e) => {
                    setSelectedCustomer(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 px-3.5 py-2.5 text-xs font-medium text-slate-700 focus:outline-none transition-colors rounded-[10px] cursor-pointer"
                >
                  <option value="ALL" className="font-normal">
                    {isEn ? 'Client: All' : 'Chủ đầu tư: Tất cả'}
                  </option>
                  {customers
                    .filter((c) => c !== 'ALL' && c !== 'Tất cả')
                    .map((cust) => (
                      <option key={cust} value={cust} className="font-normal">
                        {cust}
                      </option>
                    ))}
                </select>
              </div>

              {/* Reset Filters - Only shown when active */}
              {(searchQuery || selectedSector !== 'ALL' || selectedSolution !== 'ALL' || selectedCustomer !== 'ALL') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-orange-600 hover:text-orange-700 hover:bg-orange-50 transition-colors whitespace-nowrap rounded-[8px] cursor-pointer shrink-0"
                >
                  <RotateCcw size={13} />
                  <span>{isEn ? 'Clear' : 'Xóa lọc'}</span>
                </button>
              )}
            </div>

            {/* Found count indicator */}
            <div className="flex justify-between items-center text-xs font-medium text-slate-500">
              <span>
                {isEn ? (
                  <>Showing <strong className="text-slate-900 font-bold">{totalItems}</strong> projects</>
                ) : (
                  <>Hiển thị <strong className="text-slate-900 font-bold">{totalItems}</strong> dự án thực tế</>
                )}
              </span>
            </div>
          </div>

          {/* FULL IMAGE SHOWCASE GRID */}
          {paginatedProjects.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-slate-300 space-y-4 rounded-[10px]">
              <p className="text-slate-500 font-medium text-sm">
                {isEn ? 'No projects match the current filter criteria.' : 'Không tìm thấy dự án nào phù hợp với bộ lọc hiện tại.'}
              </p>
              <button
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#FC5115] text-white text-xs font-bold uppercase tracking-wider hover:bg-orange-700 transition-all rounded-[8px] shadow-sm cursor-pointer"
              >
                {isEn ? 'Reset all filters' : 'Đặt lại tất cả bộ lọc'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
              {paginatedProjects.map((project, idx) => {
                const mod = idx % 4;
                let spanClass = 'col-span-12 md:col-span-7 h-[380px] lg:h-[440px]';
                if (mod === 0) {
                  spanClass = 'col-span-12 md:col-span-7 h-[380px] lg:h-[440px]';
                } else if (mod === 1) {
                  spanClass = 'col-span-12 md:col-span-5 h-[380px] lg:h-[440px]';
                } else if (mod === 2) {
                  spanClass = 'col-span-12 md:col-span-5 h-[380px] lg:h-[440px]';
                } else if (mod === 3) {
                  spanClass = 'col-span-12 md:col-span-7 h-[380px] lg:h-[440px]';
                }

                const cardContent = (
                  <>
                    {/* 1. Full Image background */}
                    {project.image ? (
                      <img
                        src={project.image}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.08]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-800" />
                    )}

                    {/* 2. Default subtle bottom gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent transition-opacity duration-500 group-hover:opacity-0" />

                    {/* Default state title badge at bottom */}
                    <div className="absolute bottom-6 left-6 right-6 transition-all duration-500 group-hover:opacity-0 group-hover:translate-y-4">
                      <div className="flex items-center gap-2 mb-2">
                        {project.sector && (
                          <span className="px-2.5 py-0.5 bg-[#FC5115] text-white text-[9px] font-bold uppercase tracking-wider rounded-[8px]">
                            {project.sector}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-300 font-semibold uppercase tracking-wider">
                          {project.timeDisplay}
                        </span>
                      </div>
                      <h3 className="text-base lg:text-lg font-bold text-white leading-snug line-clamp-1">
                        {project.title}
                      </h3>
                    </div>

                    {/* 3. Full Hover Overlay */}
                    <div className="absolute inset-0 bg-slate-950/80 opacity-0 group-hover:opacity-100 transition-all duration-500 p-6 lg:p-8 flex flex-col justify-end">
                      <div className="transform translate-y-8 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500 ease-out space-y-3">
                        <div className="w-8 h-0.5 bg-[#FC5115] rounded-[8px]" />

                        <h3 className="text-base lg:text-xl font-bold text-white leading-snug line-clamp-2">
                          {project.title}
                        </h3>

                        {project.summary && (
                          <p className="text-sm text-slate-200 line-clamp-2 font-medium leading-relaxed max-w-3xl">
                            {project.summary}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {project.sector && (
                            <span className="px-3 py-1 bg-white/20 text-white border border-white/20 text-[10px] font-bold uppercase tracking-wider rounded-[8px]">
                              {project.sector}
                            </span>
                          )}
                          {project.solution && (
                            <span className="px-3 py-1 bg-white/20 text-white border border-white/20 text-[10px] font-bold uppercase tracking-wider rounded-[8px]">
                              {project.solution}
                            </span>
                          )}
                          {project.customerName && (
                            <span className="px-3 py-1 bg-white/20 text-white border border-white/20 text-[10px] font-bold uppercase tracking-wider rounded-[8px]">
                              {project.customerName}
                            </span>
                          )}
                        </div>

                        <div className="pt-2 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#FC5115]">
                          <span>{t.projects.viewProject}</span>
                          <ArrowRight size={16} className="transform group-hover:translate-x-2 transition-transform duration-300" />
                        </div>
                      </div>
                    </div>
                  </>
                );

                const projectHref = locale === 'en' ? `/en/projects/${project.slug}` : `/projects/${project.slug}`;

                return (
                  <RevealItem
                    key={project.id}
                    index={idx}
                    columns={2}
                    step={0.1}
                    variant="up"
                    distance="md"
                    duration={MOTION_DURATION.base}
                    className={spanClass}
                  >
                    <div className="relative w-full h-full overflow-hidden cursor-pointer group rounded-[10px] bg-slate-900 transition-all duration-500">
                      {onSelectProject ? (
                        <div
                          onClick={() => onSelectProject(project.id)}
                          className="block w-full h-full"
                        >
                          {cardContent}
                        </div>
                      ) : (
                        <Link href={projectHref} className="block w-full h-full">
                          {cardContent}
                        </Link>
                      )}
                    </div>
                  </RevealItem>
                );
              })}
            </div>
          )}

          {/* PAGINATION CONTROLS */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={safeCurrentPage === 1}
                className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                const isCurrent = page === safeCurrentPage;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 border flex items-center justify-center text-xs font-bold transition-all rounded-[8px] cursor-pointer ${
                      isCurrent
                        ? 'bg-orange-600 border-orange-600 text-white shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-orange-600 hover:text-orange-600'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={safeCurrentPage === totalPages}
                className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
