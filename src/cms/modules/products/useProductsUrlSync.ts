import { useEffect, useRef, useState } from 'react';
import type { SystemViewTab } from './useProductFilters';

interface UseProductsUrlSyncParams {
  viewMode: 'list' | 'form';
  activeTab: SystemViewTab;
  setActiveTab: (tab: SystemViewTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  selectedBrand: string;
  setSelectedBrand: (v: string) => void;
  selectedProductType: string;
  setSelectedProductType: (v: string) => void;
  selectedApplication: string;
  setSelectedApplication: (v: string) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
}

function parseUrlParams(search: string) {
  const sp = new URLSearchParams(search);
  const rawTab = sp.get('tab') as SystemViewTab;
  const tab: SystemViewTab =
    rawTab && ['all', 'published', 'draft', 'is_hot'].includes(rawTab) ? rawTab : 'all';
  const q = sp.get('q') || sp.get('search') || '';
  const category = sp.get('category') || 'all';
  const brand = sp.get('brand') || 'all';
  const type = sp.get('type') || 'all';
  const app = sp.get('app') || 'all';
  const pageNum = parseInt(sp.get('page') || '1', 10);
  const page = !isNaN(pageNum) && pageNum > 0 ? pageNum : 1;
  return { tab, q, category, brand, type, app, page };
}

export function useProductsUrlSync({
  viewMode,
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedBrand,
  setSelectedBrand,
  selectedProductType,
  setSelectedProductType,
  selectedApplication,
  setSelectedApplication,
  currentPage,
  setCurrentPage,
}: UseProductsUrlSyncParams): void {
  const [debouncedCmsSearch, setDebouncedCmsSearch] = useState('');
  const isCmsMounted = useRef(false);
  const isCmsPopState = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCmsSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Hydrate initial filter values from URL after mount to avoid SSR hydration mismatch
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { tab, q, category, brand, type, app, page } = parseUrlParams(window.location.search);
    if (tab !== 'all') setActiveTab(tab);
    if (q) {
      setSearchQuery(q);
      setDebouncedCmsSearch(q);
    }
    if (category !== 'all') setSelectedCategory(category);
    if (brand !== 'all') setSelectedBrand(brand);
    if (type !== 'all') setSelectedProductType(type);
    if (app !== 'all') setSelectedApplication(app);
    if (page !== 1) setCurrentPage(page);
    isCmsMounted.current = true;
  }, [
    setActiveTab,
    setCurrentPage,
    setSearchQuery,
    setSelectedCategory,
    setSelectedBrand,
    setSelectedProductType,
    setSelectedApplication,
  ]);

  // Sync filter & tab state to URL query parameters
  useEffect(() => {
    if (!isCmsMounted.current) return;
    if (isCmsPopState.current) {
      isCmsPopState.current = false;
      return;
    }
    if (viewMode !== 'list') return;

    const sp = new URLSearchParams();
    if (activeTab !== 'all') sp.set('tab', activeTab);
    if (debouncedCmsSearch.trim()) sp.set('q', debouncedCmsSearch.trim());
    if (selectedCategory !== 'all') sp.set('category', selectedCategory);
    if (selectedBrand !== 'all') sp.set('brand', selectedBrand);
    if (selectedProductType !== 'all') sp.set('type', selectedProductType);
    if (selectedApplication !== 'all') sp.set('app', selectedApplication);
    if (currentPage > 1) sp.set('page', String(currentPage));

    const qs = sp.toString();
    const pathname = window.location.pathname;
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (targetUrl !== currentUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, [
    activeTab,
    debouncedCmsSearch,
    selectedCategory,
    selectedBrand,
    selectedProductType,
    selectedApplication,
    currentPage,
    viewMode,
  ]);

  // Support browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const { tab, q, category, brand, type, app, page } = parseUrlParams(window.location.search);
      isCmsPopState.current = true;
      setActiveTab(tab);
      setSearchQuery(q);
      setSelectedCategory(category);
      setSelectedBrand(brand);
      setSelectedProductType(type);
      setSelectedApplication(app);
      setCurrentPage(page);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    setActiveTab,
    setCurrentPage,
    setSearchQuery,
    setSelectedCategory,
    setSelectedBrand,
    setSelectedProductType,
    setSelectedApplication,
  ]);
}
