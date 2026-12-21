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
import { Reveal } from '@shared/motion';

export interface NewsListViewProps {
  items: PublicNewsItem[];
  categories?: PublicNewsCategoryItem[];
  initialCategory?: NewsCategoryTabId | null;
  onSelectNews: (id: string) => void;
  onOpenConsultation?: () => void;
}

export function NewsListView({
  items,
  categories = [],
  initialCategory = 'all',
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
  });

  // Resolve display label for active category (for Hero context badge)
  const activeCategoryLabel = useMemo(() => {
    if (filters.activeCategory === 'all') return null;
    const match = categories.find(
      (c) => c.alias === filters.activeCategory || c.id === filters.activeCategory
    );
    if (match?.name) return match.name;
    if (filters.activeCategory === 'company' || filters.activeCategory === 'tin-cong-ty') {
      return isEn ? 'Company News' : 'Tin công ty';
    }
    if (filters.activeCategory === 'specialty' || filters.activeCategory === 'tin-chuyen-nganh') {
      return isEn ? 'Technical Insights' : 'Tin chuyên ngành';
    }
    if (filters.activeCategory === 'promotion' || filters.activeCategory === 'tin-khuyen-mai') {
      return isEn ? 'Promotions' : 'Tin khuyến mại';
    }
    if (filters.activeCategory === 'recruitment' || filters.activeCategory === 'tin-tuyen-dung') {
      return isEn ? 'Careers' : 'Tin tuyển dụng';
    }
    return null;
  }, [filters.activeCategory, categories, isEn]);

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

  const showHeroNow =
    !filters.isShareholderActive &&
    filters.heroSelection.showHero &&
    Boolean(filters.heroSelection.mainStory) &&
    filters.currentPage === 1;

  const shouldRenderGrid =
    !filters.isShareholderActive &&
    !(filters.heroSelection.showHero && filters.paginatedNews.length === 0);

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 overflow-x-clip">
      <div className="py-8 sm:py-12 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* 1. Main Title & Editorial Headline */}
          <Reveal trigger="mount" variant="left" distance="sm" className="border-l-4 border-orange-600 pl-6 space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold text-[#444] dark:text-white uppercase tracking-tight">
              {t.news.catalogTitle}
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

          {/* 3. CATEGORY SELECTOR PILL TABS (Anchored above dynamic content — zero layout jump) */}
          <NewsCategoryTabs
            categories={categories}
            activeCategory={filters.activeCategory}
            onSelectCategory={filters.setActiveCategory}
            shareholderDocType={filters.shareholderDocType}
            onSelectShareholderDocType={filters.setShareholderDocType}
          />

          {/* 4. FILTER AND SEARCH BAR (Anchored directly under tabs) */}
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

          {/* 5. DYNAMIC CONTENT AREA (Per-category Hero + non-duplicate Grid / Shareholder PDFs) */}
          <div ref={listTopRef} className="scroll-mt-24 space-y-8 pt-2">
            {filters.isShareholderActive ? (
              <ShareholderDocumentList
                items={filters.paginatedNews}
                onDownloadAttachment={handleDownloadAttachment}
                pdfDownloadedId={pdfDownloadedId}
                downloadProgress={downloadProgress}
              />
            ) : (
              <>
                {showHeroNow && filters.heroSelection.mainStory && (
                  <NewsHeroSection
                    key={filters.activeCategory}
                    mainStory={filters.heroSelection.mainStory}
                    mainStoryIsPinned={filters.heroSelection.mainStoryIsPinned}
                    sideStories={filters.heroSelection.sideStories}
                    activeCategoryLabel={activeCategoryLabel}
                    isAllCategory={filters.activeCategory === 'all'}
                    onSelectNews={onSelectNews}
                    getTypeSimpleText={getTypeSimpleText}
                  />
                )}

                {shouldRenderGrid && (
                  <div className="space-y-5">
                    {showHeroNow && filters.paginatedNews.length > 0 && (
                      <div className="flex items-center justify-between gap-3 pt-2 pb-2 border-b border-slate-200/80">
                        <h2 className="text-sm font-extrabold uppercase tracking-tight text-slate-900">
                          {isEn ? 'More Articles' : 'Bài viết khác'}
                        </h2>
                        <span className="text-xs font-semibold text-slate-500">
                          {isEn
                            ? `${filters.totalGridItems} articles`
                            : `${filters.totalGridItems} bài viết`}
                        </span>
                      </div>
                    )}
                    <NewsGrid
                      items={filters.paginatedNews}
                      onSelectNews={onSelectNews}
                      getTypeSimpleText={getTypeSimpleText}
                      onResetFilters={filters.resetFilters}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* PAGINATION CONTROLS */}
          <NewsPagination
            currentPage={filters.currentPage}
            totalPages={filters.totalPages}
            onPageChange={handlePageChange}
          />

          {/* BOTTOM CTA BANNER */}
          <NewsCtaSection onOpenConsultation={onOpenConsultation} />
        </div>
      </div>
    </div>
  );
}
