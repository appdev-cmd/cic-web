'use client';

import React, { useMemo, useState } from 'react';
import type { PublicNewsCategoryItem, PublicNewsItem } from '../../types';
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
  const [pdfDownloadedId, setPdfDownloadedId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const isNotShareholder = (item: PublicNewsItem) =>
    item.category !== 'shareholder' &&
    item.category !== 'quan-he-co-dong' &&
    item.categoryId !== '11' &&
    item.parentCategoryId !== '11';

  // Hero section items: Ưu tiên các bài được đánh dấu nổi bật (isHot) theo đúng thứ tự user sắp xếp trong CMS, nếu thiếu mới lấy thêm bài mới nhất
  const highlightedNews = useMemo(() => {
    const getTime = (item: PublicNewsItem) => {
      const ts = item.rawDate ? new Date(item.rawDate).getTime() : NaN;
      return Number.isFinite(ts) ? ts : 0;
    };
    const hotArticles = items
      .filter((item) => item.isHot && isNotShareholder(item))
      .sort((a, b) => {
        const ordA = a.ordering && a.ordering > 0 ? a.ordering : 999;
        const ordB = b.ordering && b.ordering > 0 ? b.ordering : 999;
        if (ordA !== ordB) return ordA - ordB;
        return getTime(b) - getTime(a) || Number(b.id) - Number(a.id);
      });
    if (hotArticles.length >= 4) {
      return hotArticles.slice(0, 4);
    }
    const hotIds = new Set(hotArticles.map((item) => item.id));
    const nonHotArticles = items
      .filter((item) => !hotIds.has(item.id) && isNotShareholder(item))
      .sort((a, b) => {
        const ordA = (a.ordering ?? 0) >= 100 ? (a.ordering ?? 999999) : 999999;
        const ordB = (b.ordering ?? 0) >= 100 ? (b.ordering ?? 999999) : 999999;
        if (ordA !== ordB) return ordA - ordB;
        return getTime(b) - getTime(a) || Number(b.id) - Number(a.id);
      });
    return [...hotArticles, ...nonHotArticles].slice(0, 4);
  }, [items]);

  const highlightedIds = useMemo(
    () => highlightedNews.map((item) => item.id),
    [highlightedNews]
  );

  const filters = useNewsFilters({
    items,
    categories,
    initialCategory: initialCategory || 'all',
    heroHighlightedIds: highlightedIds,
  });

  // Hot news ticker list
  const breakingNewsList = useMemo(() => {
    const hot = items
      .filter((item) => item.isHot && isNotShareholder(item))
      .sort((a, b) => (a.ordering || 999) - (b.ordering || 999));
    if (hot.length > 0) return hot.slice(0, 6);
    return highlightedNews.length > 0 ? highlightedNews : items.filter(isNotShareholder).slice(0, 6);
  }, [items, highlightedNews]);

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

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 overflow-x-clip">
      <div className="py-8 sm:py-12 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Main Title & Editorial Headline */}
          <Reveal trigger="mount" variant="left" distance="sm" className="border-l-4 border-orange-600 pl-6 space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold text-[#444] dark:text-white uppercase tracking-tight">
              {t.news.catalogTitle}
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {t.news.catalogSubtitle}
            </p>
          </Reveal>

          {/* Running News Ticker */}
          <NewsTicker
            breakingNews={breakingNewsList}
            onSelectNews={onSelectNews}
          />

          {/* HERO NEWSROOM SECTION (Top Highlight Story + Vertical Side Features) */}
          {filters.activeCategory === 'all' && !filters.hasActiveFilters && highlightedNews.length > 0 && (
            <NewsHeroSection
              highlightedNews={highlightedNews}
              onSelectNews={onSelectNews}
              getTypeSimpleText={getTypeSimpleText}
            />
          )}

          {/* CATEGORY SELECTOR PILL TABS */}
          <NewsCategoryTabs
            categories={categories}
            activeCategory={filters.activeCategory}
            onSelectCategory={filters.setActiveCategory}
            shareholderDocType={filters.shareholderDocType}
            onSelectShareholderDocType={filters.setShareholderDocType}
          />

          {/* FILTER AND SEARCH BAR */}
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

          {/* MAIN NEWS CONTENT CONTAINER */}
          <div className="pt-2">
            {filters.isShareholderActive ? (
              <ShareholderDocumentList
                items={filters.paginatedNews}
                onDownloadAttachment={handleDownloadAttachment}
                pdfDownloadedId={pdfDownloadedId}
                downloadProgress={downloadProgress}
              />
            ) : (
              <NewsGrid
                items={filters.paginatedNews}
                onSelectNews={onSelectNews}
                getTypeSimpleText={getTypeSimpleText}
                onResetFilters={filters.resetFilters}
              />
            )}
          </div>

          {/* PAGINATION CONTROLS */}
          <NewsPagination
            currentPage={filters.currentPage}
            totalPages={filters.totalPages}
            onPageChange={filters.setCurrentPage}
          />

          {/* BOTTOM CTA BANNER */}
          <NewsCtaSection onOpenConsultation={onOpenConsultation} />
        </div>
      </div>
    </div>
  );
}
