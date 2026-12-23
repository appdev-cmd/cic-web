'use client';

import React, { useMemo, useRef, useState } from 'react';
import type { PublicNewsCategoryItem, PublicNewsItem } from '../../types';
import {
  comparePinnedHotNews,
  isShareholderNewsItem,
} from '@/features/news/domain/newsSpotlight';
import { useNewsFilters } from '../../hooks/useNewsFilters';
import { NewsTicker } from './NewsTicker';
import { NewsHeroSection } from './NewsHeroSection';
import { NewsCategoryTabs, type NewsCategoryTabId } from './NewsCategoryTabs';
import { NewsFilterBar } from './NewsFilterBar';
import { NewsGrid } from './NewsGrid';
import { ShareholderDocumentList } from './ShareholderDocumentList';
import { NewsPagination } from './NewsPagination';
import { NewsCtaSection } from '../shared/NewsCtaSection';
import { useI18n } from '@/shared/i18n';
import { AccentHeading } from '@shared/components/Typography';
import { Reveal } from '@shared/motion';
import type { NewsUrlFilters } from '@/web/utils/catalogFilterUrl';

export interface NewsListViewProps {
  items: PublicNewsItem[];
  categories?: PublicNewsCategoryItem[];
  initialCategory?: NewsCategoryTabId | null;
  initialFilters?: NewsUrlFilters;
  syncUrl?: boolean;
  onSelectNews: (id: string) => void;
  onOpenConsultation?: () => void;
}

export function NewsListView({
  items,
  categories = [],
  initialCategory = 'all',
  initialFilters,
  syncUrl = false,
  onSelectNews,
  onOpenConsultation,
}: NewsListViewProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const listTopRef = useRef<HTMLDivElement>(null);
  const [pdfDownloadedId, setPdfDownloadedId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const filters = useNewsFilters({
    items,
    categories,
    initialCategory: initialCategory || 'all',
    initialFilters,
    syncUrl,
  });

  // Hot news ticker list (global non-shareholder hot stories)
  const breakingNewsList = useMemo(() => {
    const eligible = items.filter((item) => !isShareholderNewsItem(item));
    const hot = eligible.filter((item) => item.isHot).sort(comparePinnedHotNews);
    if (hot.length > 0) return hot.slice(0, 6);
    return eligible.slice(0, 6);
  }, [items]);

  const handlePageChange = (page: number) => {
    filters.setCurrentPage(page);
    if (typeof window !== 'undefined' && listTopRef.current) {
      listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadAttachment = (e: React.MouseEvent, item: PublicNewsItem) => {
    e.stopPropagation();
    if (!item.pdfUrl) return;

    const link = document.createElement('a');
    link.href = item.pdfUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setPdfDownloadedId(item.id);
    setDownloadProgress(0);

    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setPdfDownloadedId(null), 1500);
          return 100;
        }
        return prev + 25;
      });
    }, 80);
  };

  const getTypeSimpleText = (item: PublicNewsItem): string => {
    if (item.categoryName) return item.categoryName;
    if (item.category === 'company' || item.category === 'tin-cong-ty') return item.subType || (isEn ? 'Company News' : 'Tin công ty');
    if (item.category === 'specialty' || item.category === 'tin-chuyen-nganh') return item.subType || (isEn ? 'Technical Insights' : 'Tin chuyên ngành');
    if (item.category === 'international') return item.subType || (isEn ? 'International Cooperation' : 'Hợp tác quốc tế');
    if (item.category === 'recruitment' || item.category === 'tin-tuyen-dung') return item.department || (isEn ? 'Careers' : 'Tuyển dụng');
    if (item.category === 'promotion' || item.category === 'tin-khuyen-mai') return isEn ? 'Promotions' : 'Khuyến mại';
    if (item.category === 'shareholder' || item.category === 'quan-he-co-dong') return item.docType || (isEn ? 'Investor Relations' : 'Quan hệ cổ đông');
    return isEn ? 'News' : 'Tin tức';
  };

  const shouldRenderGrid =
    !filters.isShareholderActive &&
    !(filters.shouldDeduplicateHero && filters.paginatedNews.length === 0);

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 overflow-x-clip">
      <div className="py-8 sm:py-12 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* 1. Main Title & Editorial Headline */}
          <Reveal trigger="mount" variant="left" distance="sm" className="border-l-4 border-orange-600 pl-6 space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold text-slate-950 dark:text-white uppercase tracking-tight">
              <AccentHeading text={t.news.catalogTitle} />
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {t.news.catalogSubtitle}
            </p>
          </Reveal>

          {/* 2. Running News Ticker */}
          <NewsTicker
            breakingNews={breakingNewsList}
            onSelectNews={onSelectNews}
          />

          {/* 3. PERSISTENT GLOBAL HERO NEWSROOM SECTION (Always stays visible above tabs — 0px layout jump) */}
          {filters.heroSelection.showHero && filters.heroSelection.mainStory && (
            <NewsHeroSection
              mainStory={filters.heroSelection.mainStory}
              mainStoryIsPinned={filters.heroSelection.mainStoryIsPinned}
              sideStories={filters.heroSelection.sideStories}
              onSelectNews={onSelectNews}
              getTypeSimpleText={getTypeSimpleText}
            />
          )}

          {/* 4. CATEGORY TABS + FILTER BAR + LISTING CONTENT */}
          <div ref={listTopRef} className="scroll-mt-24 space-y-6 pt-2">
            <NewsCategoryTabs
              categories={categories}
              activeCategory={filters.activeCategory}
              onSelectCategory={filters.setActiveCategory}
              shareholderDocType={filters.shareholderDocType}
              onSelectShareholderDocType={filters.setShareholderDocType}
            />

            <NewsFilterBar
              activeCategory={filters.activeCategory}
              searchQuery={filters.searchQuery}
              onSearchChange={filters.setSearchQuery}
              companySubType={filters.companySubType}
              onCompanySubTypeChange={filters.setCompanySubType}
              specialtySubType={filters.specialtySubType}
              onSpecialtySubTypeChange={filters.setSpecialtySubType}
              internationalSubType={filters.internationalSubType}
              onInternationalSubTypeChange={filters.setInternationalSubType}
              recruitmentDept={filters.recruitmentDept}
              onRecruitmentDeptChange={filters.setRecruitmentDept}
              recruitmentLoc={filters.recruitmentLoc}
              onRecruitmentLocChange={filters.setRecruitmentLoc}
              recruitmentStatus={filters.recruitmentStatus}
              onRecruitmentStatusChange={filters.setRecruitmentStatus}
              promotionStatus={filters.promotionStatus}
              onPromotionStatusChange={filters.setPromotionStatus}
              shareholderYear={filters.shareholderYear}
              onShareholderYearChange={filters.setShareholderYear}
              onResetFilters={filters.resetFilters}
              totalFilteredCount={filters.totalItems}
              hasActiveFilters={filters.hasActiveFilters}
            />

            <div className="pt-2">
              {filters.isShareholderActive ? (
                <ShareholderDocumentList
                  items={filters.paginatedNews}
                  onDownloadAttachment={handleDownloadAttachment}
                  pdfDownloadedId={pdfDownloadedId}
                  downloadProgress={downloadProgress}
                />
              ) : shouldRenderGrid ? (
                <NewsGrid
                  items={filters.paginatedNews}
                  onSelectNews={onSelectNews}
                  getTypeSimpleText={getTypeSimpleText}
                  onResetFilters={filters.resetFilters}
                />
              ) : null}
            </div>

            <NewsPagination
              currentPage={filters.currentPage}
              totalPages={filters.totalPages}
              onPageChange={handlePageChange}
            />
          </div>

          {/* 5. BOTTOM CTA BANNER */}
          <NewsCtaSection onOpenConsultation={onOpenConsultation} />
        </div>
      </div>
    </div>
  );
}
