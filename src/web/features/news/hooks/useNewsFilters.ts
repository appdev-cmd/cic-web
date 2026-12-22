'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PublicNewsCategoryItem, PublicNewsItem } from '../types';
import {
  compareNewsByRecency,
  comparePinnedHotNews,
  isShareholderCategory,
  matchesNewsCategory,
  resolveNewsHeroSelection,
} from '@/features/news/domain/newsSpotlight';
import {
  DEFAULT_SHAREHOLDER_DOC_TYPE,
  parseNewsUrlFilters,
  serializeNewsUrlFilters,
  type NewsUrlFilters,
} from '@/web/utils/catalogFilterUrl';
import { useDebouncedValue, useUrlFilterSync } from '@/web/utils/useUrlFilterSync';

interface UseNewsFiltersOptions {
  items: PublicNewsItem[];
  categories?: PublicNewsCategoryItem[];
  initialCategory?: string;
  initialFilters?: NewsUrlFilters;
  syncUrl?: boolean;
}

export function useNewsFilters({
  items,
  categories = [],
  initialCategory = 'all',
  initialFilters,
  syncUrl = false,
}: UseNewsFiltersOptions) {
  const effectiveInitialCategory = initialFilters?.category || initialCategory || 'all';
  const [activeCategory, setActiveCategory] = useState<string>(effectiveInitialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(() => initialFilters?.q ?? '');
  const debouncedSearch = useDebouncedValue(searchQuery, 250);

  // Category-specific sub-filters
  const [companySubType, setCompanySubType] = useState<string>('Tất cả');
  const [specialtySubType, setSpecialtySubType] = useState<'Tất cả' | 'Kiến thức' | 'Cập nhật công nghệ' | 'Chính sách' | 'Giải pháp'>('Tất cả');
  const [internationalSubType, setInternationalSubType] = useState<string>('Tất cả');
  const [recruitmentDept, setRecruitmentDept] = useState<'Tất cả' | 'Khối Kỹ thuật' | 'Khối Kinh doanh' | 'Khối Hỗ trợ' | 'Khối Nghiên cứu & Phát triển'>('Tất cả');
  const [recruitmentLoc, setRecruitmentLoc] = useState<'Tất cả' | 'Hà Nội' | 'TP. Hồ Chí Minh' | 'Đà Nẵng'>('Tất cả');
  const [recruitmentStatus, setRecruitmentStatus] = useState<'Tất cả' | 'Đang tuyển' | 'Đã hết hạn'>('Tất cả');
  const [promotionStatus, setPromotionStatus] = useState<'Tất cả' | 'Đang diễn ra' | 'Đã kết thúc'>('Tất cả');
  const [shareholderYear, setShareholderYear] = useState<number>(() => initialFilters?.year ?? 0);
  const [shareholderDocType, setShareholderDocType] = useState<string>(
    () => initialFilters?.docType || DEFAULT_SHAREHOLDER_DOC_TYPE,
  );

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(() => initialFilters?.page ?? 1);

  const lastInitialKeyRef = useRef<string>(
    initialFilters
      ? serializeNewsUrlFilters(initialFilters, {
          includeShareholderParams: isShareholderCategory(initialFilters.category),
        })
      : `category=${effectiveInitialCategory}`,
  );

  // Sync active tab/filters when navigating via Next.js links (e.g. Header dropdown -> /news?category=...)
  useEffect(() => {
    const nextKey = initialFilters
      ? serializeNewsUrlFilters(initialFilters, {
          includeShareholderParams: isShareholderCategory(initialFilters.category),
        })
      : `category=${initialCategory || 'all'}`;
    if (nextKey === lastInitialKeyRef.current) return;
    lastInitialKeyRef.current = nextKey;

    if (initialFilters) {
      setActiveCategory(initialFilters.category || 'all');
      setSearchQuery(initialFilters.q);
      setShareholderYear(initialFilters.year);
      setShareholderDocType(initialFilters.docType || DEFAULT_SHAREHOLDER_DOC_TYPE);
      setCurrentPage(initialFilters.page);
    } else {
      setActiveCategory(initialCategory || 'all');
      setShareholderDocType(DEFAULT_SHAREHOLDER_DOC_TYPE);
      setCurrentPage(1);
    }
  }, [initialCategory, initialFilters]);

  // Check if any filter is active
  const hasActiveFilters = useMemo(() => {
    return Boolean(
      searchQuery.trim() ||
      companySubType !== 'Tất cả' ||
      specialtySubType !== 'Tất cả' ||
      internationalSubType !== 'Tất cả' ||
      recruitmentDept !== 'Tất cả' ||
      recruitmentLoc !== 'Tất cả' ||
      recruitmentStatus !== 'Tất cả' ||
      promotionStatus !== 'Tất cả' ||
      shareholderYear !== 0 ||
      shareholderDocType !== 'Tất cả tài liệu'
    );
  }, [
    searchQuery,
    companySubType,
    specialtySubType,
    internationalSubType,
    recruitmentDept,
    recruitmentLoc,
    recruitmentStatus,
    promotionStatus,
    shareholderYear,
    shareholderDocType,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setCompanySubType('Tất cả');
    setSpecialtySubType('Tất cả');
    setInternationalSubType('Tất cả');
    setRecruitmentDept('Tất cả');
    setRecruitmentLoc('Tất cả');
    setRecruitmentStatus('Tất cả');
    setPromotionStatus('Tất cả');
    setShareholderYear(0);
    setShareholderDocType('Tất cả tài liệu');
    setCurrentPage(1);
  };

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setShareholderDocType('Tất cả tài liệu');
    setCurrentPage(1);
  };

  const isShareholderActive = useMemo(
    () => isShareholderCategory(activeCategory),
    [activeCategory]
  );

  // Persistent global Hero Spotlight (stays anchored above category tabs regardless of selected tab/search)
  const heroSelection = useMemo(
    () => resolveNewsHeroSelection(items),
    [items]
  );

  const shouldDeduplicateHero =
    activeCategory === 'all' && !hasActiveFilters && heroSelection.showHero;

  const heroIdSet = useMemo(
    () => new Set(heroSelection.heroIds),
    [heroSelection.heroIds]
  );

  // Match items against the active category tab (Single Source of Truth)
  const categoryMatchedItems = useMemo(() => {
    return items.filter((item) => matchesNewsCategory(item, activeCategory, categories));
  }, [items, activeCategory, categories]);

  // Filter grid items (deduplicate Hero IDs ONLY on the default unfiltered "All" tab)
  const filteredNews = useMemo(() => {
    return categoryMatchedItems
      .filter((item) => {
        if (shouldDeduplicateHero && heroIdSet.has(item.id)) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = (item.shortDesc || '').toLowerCase().includes(q);
          const matchTags = item.tags?.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchTags) return false;
        }

        // Company Sub-filter
        if ((activeCategory === 'company' || activeCategory === 'tin-cong-ty') && companySubType !== 'Tất cả') {
          if (item.subType !== companySubType) return false;
        }

        // Specialty Sub-filter
        if ((activeCategory === 'specialty' || activeCategory === 'tin-chuyen-nganh') && specialtySubType !== 'Tất cả') {
          if (item.subType !== specialtySubType) return false;
        }

        // International Sub-filter
        if (activeCategory === 'international' && internationalSubType !== 'Tất cả') {
          if (item.subType !== internationalSubType) return false;
        }

        // Recruitment Sub-filters
        if (activeCategory === 'recruitment' || activeCategory === 'tin-tuyen-dung') {
          if (recruitmentDept !== 'Tất cả' && item.department !== recruitmentDept) return false;
          if (recruitmentLoc !== 'Tất cả' && item.location !== recruitmentLoc) return false;
          if (recruitmentStatus !== 'Tất cả' && item.status !== recruitmentStatus) return false;
        }

        // Promotion Sub-filter
        if (activeCategory === 'promotion' || activeCategory === 'tin-khuyen-mai') {
          if (promotionStatus !== 'Tất cả' && item.status !== promotionStatus) return false;
        }

        // Shareholder Sub-filters
        if (isShareholderActive) {
          if (shareholderYear !== 0 && item.year !== shareholderYear) return false;
          if (shareholderDocType !== 'Tất cả tài liệu' && shareholderDocType !== 'all') {
            const docTypeLower = shareholderDocType.toLowerCase();
            const matchDocType =
              (item.docType && item.docType.toLowerCase().includes(docTypeLower)) ||
              (item.categoryName && item.categoryName.toLowerCase().includes(docTypeLower)) ||
              (item.category && item.category.toLowerCase() === docTypeLower);

            if (!matchDocType) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        // Pinned hot articles stay prioritized at the top in their CMS order
        const hotA = a.isHot ? 0 : 1;
        const hotB = b.isHot ? 0 : 1;
        if (hotA !== hotB) return hotA - hotB;
        if (a.isHot && b.isHot) {
          return comparePinnedHotNews(a, b);
        }
        // Custom normal ordering (>= 100) from CMS reorder modal
        const customA = (a.ordering ?? 0) >= 100 ? (a.ordering ?? 999999) : 999999;
        const customB = (b.ordering ?? 0) >= 100 ? (b.ordering ?? 999999) : 999999;
        if (customA !== customB) return customA - customB;

        return compareNewsByRecency(a, b);
      });
  }, [
    categoryMatchedItems,
    shouldDeduplicateHero,
    heroIdSet,
    activeCategory,
    isShareholderActive,
    searchQuery,
    companySubType,
    specialtySubType,
    internationalSubType,
    recruitmentDept,
    recruitmentLoc,
    recruitmentStatus,
    promotionStatus,
    shareholderYear,
    shareholderDocType,
  ]);

  const itemsPerPage = isShareholderActive ? 10 : 9;
  const totalGridItems = filteredNews.length;
  const totalCategoryItems = shouldDeduplicateHero
    ? totalGridItems + heroSelection.heroIds.length
    : totalGridItems;
  const totalPages = Math.max(1, Math.ceil(totalGridItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedNews = filteredNews.slice(startIndex, startIndex + itemsPerPage);

  const handlePopState = useCallback((params: URLSearchParams) => {
    const parsed = parseNewsUrlFilters(params);
    setActiveCategory(parsed.category || 'all');
    setSearchQuery(parsed.q);
    setShareholderYear(parsed.year);
    setShareholderDocType(parsed.docType || DEFAULT_SHAREHOLDER_DOC_TYPE);
    setCurrentPage(parsed.page);
  }, []);

  useUrlFilterSync({
    enabled: syncUrl,
    queryString: serializeNewsUrlFilters(
      {
        category: activeCategory,
        q: debouncedSearch,
        year: shareholderYear,
        docType: shareholderDocType,
        page: safeCurrentPage,
      },
      { includeShareholderParams: isShareholderActive },
    ),
    onPopState: handlePopState,
  });

  return {
    activeCategory,
    setActiveCategory: handleSelectCategory,
    isShareholderActive,
    heroSelection,
    shouldDeduplicateHero,
    searchQuery,
    setSearchQuery: (q: string) => { setSearchQuery(q); setCurrentPage(1); },
    companySubType,
    setCompanySubType: (v: string) => { setCompanySubType(v); setCurrentPage(1); },
    specialtySubType,
    setSpecialtySubType: (v: any) => { setSpecialtySubType(v); setCurrentPage(1); },
    internationalSubType,
    setInternationalSubType: (v: string) => { setInternationalSubType(v); setCurrentPage(1); },
    recruitmentDept,
    setRecruitmentDept: (v: any) => { setRecruitmentDept(v); setCurrentPage(1); },
    recruitmentLoc,
    setRecruitmentLoc: (v: any) => { setRecruitmentLoc(v); setCurrentPage(1); },
    recruitmentStatus,
    setRecruitmentStatus: (v: any) => { setRecruitmentStatus(v); setCurrentPage(1); },
    promotionStatus,
    setPromotionStatus: (v: any) => { setPromotionStatus(v); setCurrentPage(1); },
    shareholderYear,
    setShareholderYear: (v: number) => { setShareholderYear(v); setCurrentPage(1); },
    shareholderDocType,
    setShareholderDocType: (v: string) => { setShareholderDocType(v); setCurrentPage(1); },
    currentPage: safeCurrentPage,
    setCurrentPage,
    hasActiveFilters,
    resetFilters,
    filteredNews,
    paginatedNews,
    totalPages,
    totalGridItems,
    totalCategoryItems,
    totalItems: totalCategoryItems,
  };
}
