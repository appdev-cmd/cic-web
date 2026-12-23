import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AccentHeading } from '@shared/components/Typography';
import { CIC_EASE, MOTION_DURATION, Reveal } from '@shared/motion';
import { Search, Filter, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { EventItem } from '@shared/types';
import { EventCard } from './EventCard';
import { EventHeroBanner } from './EventHeroBanner';
import { EventConsultationCta } from '../shared/EventConsultationCta';
import { useI18n } from '@/shared/i18n';
import {
  parseEventUrlFilters,
  serializeEventUrlFilters,
  type EventSortFilterValue,
  type EventStatusFilterValue,
  type EventUrlFilters,
} from '@/web/utils/catalogFilterUrl';
import { useDebouncedValue, useUrlFilterSync } from '@/web/utils/useUrlFilterSync';

interface EventListViewProps {
  eventsData: EventItem[];
  heroEvent: EventItem | null;
  featuredEvents?: EventItem[];
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  initialFilters?: EventUrlFilters;
  syncUrl?: boolean;
  useDirectRegistrationLink?: boolean;
  onSelectEvent: (event: EventItem) => void;
  onOpenRegistration: (event: EventItem) => void;
  onOpenConsultation?: () => void;
}

export const EventListView: React.FC<EventListViewProps> = ({
  eventsData,
  heroEvent,
  featuredEvents = [],
  timeLeft,
  initialFilters,
  syncUrl = false,
  useDirectRegistrationLink = true,
  onSelectEvent,
  onOpenRegistration,
  onOpenConsultation,
}) => {
  const { locale } = useI18n();
  const [searchTerm, setSearchTerm] = useState(() => initialFilters?.q ?? '');
  const [statusFilter, setStatusFilter] = useState<EventStatusFilterValue>(
    () => initialFilters?.status ?? 'all',
  );
  const [sortBy, setSortBy] = useState<EventSortFilterValue>(
    () => initialFilters?.sort ?? 'newest',
  );
  const [currentPage, setCurrentPage] = useState(() => initialFilters?.page ?? 1);
  const ITEMS_PER_PAGE = 8;
  const debouncedSearch = useDebouncedValue(searchTerm, 250);
  const lastInitialFiltersKeyRef = useRef(
    initialFilters ? serializeEventUrlFilters(initialFilters) : '',
  );

  useEffect(() => {
    if (!initialFilters) return;
    const nextKey = serializeEventUrlFilters(initialFilters);
    if (nextKey === lastInitialFiltersKeyRef.current) return;
    lastInitialFiltersKeyRef.current = nextKey;
    setSearchTerm(initialFilters.q);
    setStatusFilter(initialFilters.status);
    setSortBy(initialFilters.sort);
    setCurrentPage(initialFilters.page);
  }, [initialFilters]);

  const showHeroBlock = Boolean(heroEvent && statusFilter === 'all' && !searchTerm.trim());

  const filteredEvents = useMemo(() => {
    return eventsData
      .filter((event) => {
        const q = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !q ||
          event.title.toLowerCase().includes(q) ||
          event.shortDesc.toLowerCase().includes(q) ||
          event.location.toLowerCase().includes(q) ||
          (event.eventType && event.eventType.toLowerCase().includes(q));

        const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.startDate).getTime() || 0;
        const dateB = new Date(b.startDate).getTime() || 0;

        if (sortBy === 'oldest') {
          return dateA - dateB;
        }

        // Khi lọc theo trạng thái/tìm kiếm (khối Hero ẩn), đưa sự kiện nổi bật của nhóm đó lên đầu
        if (!showHeroBlock) {
          const featA = a.isFeatured ? 0 : 1;
          const featB = b.isFeatured ? 0 : 1;
          if (featA !== featB) return featA - featB;
          if (a.isFeatured && b.isFeatured) {
            const pA = a.ordering && a.ordering > 0 ? a.ordering : 999;
            const pB = b.ordering && b.ordering > 0 ? b.ordering : 999;
            if (pA !== pB) return pA - pB;
          }
        }

        if (statusFilter === 'all') {
          const statusPriority: Record<string, number> = {
            ongoing: 1,
            upcoming: 2,
            past: 3,
          };
          const priorityA = statusPriority[a.status] ?? 99;
          const priorityB = statusPriority[b.status] ?? 99;
          if (priorityA !== priorityB) {
            return priorityA - priorityB;
          }
        }

        // Tôn trọng thứ tự user tự sắp xếp trong CMS (>=100), sau đó mới đến Mới nhất
        const customA = !a.isFeatured && (a.ordering ?? 0) >= 100 ? (a.ordering ?? 999999) : 999999;
        const customB = !b.isFeatured && (b.ordering ?? 0) >= 100 ? (b.ordering ?? 999999) : 999999;
        if (customA !== customB) return customA - customB;

        return dateB - dateA || Number(b.id) - Number(a.id);
      });
  }, [eventsData, searchTerm, statusFilter, sortBy, showHeroBlock, featuredEvents, heroEvent]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const currentEvents = filteredEvents.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  const handlePopState = useCallback((params: URLSearchParams) => {
    const parsed = parseEventUrlFilters(params);
    setSearchTerm(parsed.q);
    setStatusFilter(parsed.status);
    setSortBy(parsed.sort);
    setCurrentPage(parsed.page);
  }, []);

  useUrlFilterSync({
    enabled: syncUrl,
    queryString: serializeEventUrlFilters({
      status: statusFilter,
      q: debouncedSearch,
      sort: sortBy,
      page: safeCurrentPage,
    }),
    onPopState: handlePopState,
  });

  return (
    <motion.div
      key="overview-list"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
      className="space-y-8"
    >
      {/* PAGE TITLE BANNER */}
      <Reveal
        trigger="mount"
        variant="up"
        distance="sm"
        className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4"
      >
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-orange-600 block">
            {locale === 'en' ? 'CIC Events & Conferences' : 'Sự kiện & Hội thảo CIC'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold uppercase tracking-tight text-slate-950 dark:text-white mt-1">
            <AccentHeading text={locale === 'en' ? 'Tech Events & Webinars' : 'Cổng Sự Kiện Công Nghệ'} />
          </h1>
          <p className="text-slate-500 text-sm mt-1 max-w-2xl font-medium">
            {locale === 'en'
              ? 'Join in-depth Webinars, Workshops, and Launch Events on BIM, AI, CAD, and Digital Infrastructure hosted by CIC and international partners.'
              : 'Tham dự các buổi Webinar, Workshop chuyên sâu và Lễ ra mắt công nghệ BIM, AI, CAD và Hạ tầng số do CIC cùng các đối tác quốc tế tổ chức.'}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="bg-white border border-slate-200 px-4 py-2 text-center shadow-sm">
            <span className="text-xl font-black text-slate-950 block">
              {eventsData.filter((e) => e.status === 'upcoming').length}
            </span>
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
              {locale === 'en' ? 'Upcoming' : 'Sắp diễn ra'}
            </span>
          </div>
          <div className="bg-white border border-slate-200 px-4 py-2 text-center shadow-sm">
            <span className="text-xl font-black text-orange-600 block">
              {eventsData.filter((e) => e.isOpenRegistration).length}
            </span>
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
              {locale === 'en' ? 'Open Reg' : 'Mở Đăng ký'}
            </span>
          </div>
        </div>
      </Reveal>

      {/* TẦNG 1: HERO EVENT CARD (1 KHỐI SỰ KIỆN NỔI BẬT DUY NHẤT) */}
      {showHeroBlock && heroEvent && (
        <EventHeroBanner
          heroEvent={heroEvent}
          timeLeft={timeLeft}
          useDirectRegistrationLink={useDirectRegistrationLink}
          onSelectEvent={onSelectEvent}
          onOpenRegistration={onOpenRegistration}
        />
      )}

      {/* FILTER & SEARCH CONTROLS BAR */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Bar */}
        <div className="relative flex-1 w-full md:max-w-lg">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
            <Search className="text-slate-400" size={16} />
          </div>
          <input
            type="text"
            placeholder={locale === 'en' ? 'Search events, locations, topics...' : 'Tìm kiếm sự kiện, địa điểm, chủ đề...'}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-white border border-slate-200 focus:border-[#FC5115] focus:ring-1 focus:ring-[#FC5115] pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-colors rounded-[10px]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              aria-label={locale === 'en' ? 'Clear search' : 'Xóa từ khóa'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter controls right */}
        <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap sm:flex-nowrap">
          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as EventStatusFilterValue);
              setCurrentPage(1);
            }}
            className="bg-white border border-slate-200 focus:border-[#FC5115] px-3.5 py-2.5 text-xs font-medium text-slate-700 focus:outline-none transition-colors rounded-[10px] cursor-pointer min-w-[150px] w-full sm:w-auto"
          >
            <option value="all">{locale === 'en' ? 'Status: All' : 'Trạng thái: Tất cả'}</option>
            <option value="upcoming">{locale === 'en' ? 'Upcoming' : 'Sắp diễn ra'}</option>
            <option value="ongoing">{locale === 'en' ? 'Ongoing' : 'Đang diễn ra'}</option>
            <option value="past">{locale === 'en' ? 'Past Events' : 'Đã kết thúc'}</option>
          </select>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as EventSortFilterValue);
              setCurrentPage(1);
            }}
            className="bg-white border border-slate-200 focus:border-[#FC5115] px-3.5 py-2.5 text-xs font-medium text-slate-700 focus:outline-none transition-colors rounded-[10px] cursor-pointer min-w-[150px] w-full sm:w-auto"
          >
            <option value="newest">{locale === 'en' ? 'Sort: Newest' : 'Sắp xếp: Mới nhất'}</option>
            <option value="oldest">{locale === 'en' ? 'Sort: Oldest' : 'Sắp xếp: Cũ nhất'}</option>
          </select>

          {/* Reset Filters - Only shown when active */}
          {(searchTerm || statusFilter !== 'all' || sortBy !== 'newest') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setSortBy('newest');
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-orange-600 hover:text-orange-700 hover:bg-orange-50 transition-colors whitespace-nowrap rounded-[8px] cursor-pointer shrink-0"
            >
              <RotateCcw size={13} />
              <span>{locale === 'en' ? 'Clear' : 'Xóa lọc'}</span>
            </button>
          )}
        </div>
      </div>

      {/* UNIFIED MIXED EVENTS LIST (3-4 COLS) WITH PAGINATION */}
      {filteredEvents.length > 0 ? (
        <div className="space-y-8">
          {/* Mixed Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {currentEvents.map((event, idx) => (
              <EventCard key={event.id} event={event} index={idx} onSelect={onSelectEvent} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                disabled={safeCurrentPage === 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, Math.min(p, totalPages) - 1));
                  window.scrollTo({ top: 400, behavior: 'smooth' });
                }}
                className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setCurrentPage(p);
                    window.scrollTo({ top: 400, behavior: 'smooth' });
                  }}
                  className={`w-10 h-10 border flex items-center justify-center text-xs font-bold transition-all rounded-[8px] cursor-pointer ${
                    safeCurrentPage === p
                      ? 'bg-orange-600 border-orange-600 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-orange-600 hover:text-orange-600'
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                disabled={safeCurrentPage === totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 400, behavior: 'smooth' });
                }}
                className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 py-16 px-6 text-center shadow-sm">
          <Filter className="text-slate-400 mx-auto mb-3" size={32} />
          <h3 className="text-base font-black uppercase text-slate-950">
            {locale === 'en' ? 'No events found' : 'Không tìm thấy sự kiện nào'}
          </h3>
          <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
            {locale === 'en'
              ? 'Please try adjusting your search terms or filter selection.'
              : 'Vui lòng thử điều chỉnh từ khóa tìm kiếm hoặc chọn danh mục bộ lọc khác.'}
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
              setSortBy('newest');
              setCurrentPage(1);
            }}
            className="mt-4 border border-slate-200 hover:border-orange-600 text-xs font-black uppercase px-6 py-2 transition-all text-slate-700 hover:text-orange-600 cursor-pointer"
          >
            {locale === 'en' ? 'Reset all filters' : 'Xóa tất cả bộ lọc'}
          </button>
        </div>
      )}

      {/* TẦNG 4: FOOTER CONSULTATION CALLOUT */}
      <EventConsultationCta onOpenConsultation={onOpenConsultation} />
    </motion.div>
  );
};
