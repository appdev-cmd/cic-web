'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Reveal } from '@shared/motion';
import { SlidersHorizontal } from 'lucide-react';
import { Product } from '@shared/types';
import { useI18n } from '@/shared/i18n';
import { resolveProductPublicLink } from '@/shared/lib/productExternalLink';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProductDetailView } from './ProductDetailView';
import type { PublicProductContactMap } from '@/features/sales-owners/types';
import { ProductFilterSidebar } from '../features/products/components/list/ProductFilterSidebar';
import { ProductGridSection } from '../features/products/components/list/ProductGridSection';
import { ProductActionModal, ProductModalType } from '../features/products/components/modals/ProductActionModal';

interface ProductsViewProps {
  key?: string | number;
  previewProduct?: Product;
  initialDownloadUnlocked?: boolean;
  products?: Product[];
  categoryOptions?: string[];
  categoryAliasMap?: Record<string, string>;
  applicationOptions?: string[];
  productTypeOptions?: string[];
  contactsByProductId?: PublicProductContactMap;
}

const getProductType = (product: Product): string => {
  return product.productType ?? '';
};

export function ProductsView({
  previewProduct,
  initialDownloadUnlocked = false,
  products,
  categoryOptions,
  categoryAliasMap,
  applicationOptions,
  productTypeOptions,
  contactsByProductId = {},
}: ProductsViewProps = {}) {
  const productsData = useMemo(() => {
    const raw = products ?? [];
    const source = raw.filter((item) => !item.name?.includes('[Du lieu da bi xoa'));
    return previewProduct ? [previewProduct, ...source.filter((item) => item.id !== previewProduct.id)] : source;
  }, [previewProduct, products]);

  const { t, locale } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mobile filter menu state
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Interactive modal states
  const [modalType, setModalType] = useState<ProductModalType | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedDownloadDoc, setSelectedDownloadDoc] = useState<string | undefined>(undefined);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(previewProduct || null);

  // Dynamic filter values generated from data
  const fields = useMemo(() => {
    const relatedCategories = productsData.flatMap((product) =>
      product.categories?.length ? product.categories : product.field ? [product.field] : [],
    );
    return Array.from(new Set(categoryOptions ?? relatedCategories))
      .filter(Boolean)
      .filter((cat) => !cat.includes('[Du lieu da bi xoa'));
  }, [categoryOptions, productsData]);

  const brands = useMemo(() => {
    return Array.from(new Set(productsData.map((p) => p.brand)))
      .filter(Boolean)
      .filter((b) => !b.includes('[Du lieu da bi xoa'));
  }, [productsData]);

  const categoryNameToAlias = useMemo(() => {
    const reverse = new Map<string, string>();
    if (!categoryAliasMap) return reverse;
    for (const [alias, name] of Object.entries(categoryAliasMap)) {
      if (name && alias) reverse.set(name.toLowerCase().trim(), alias);
    }
    return reverse;
  }, [categoryAliasMap]);

  const apps = useMemo(() => {
    const relatedApplications = productsData.flatMap((product) =>
      product.applications?.length ? product.applications : product.app ? [product.app] : [],
    );
    return Array.from(new Set(applicationOptions ?? relatedApplications))
      .filter(Boolean)
      .filter((app) => !app.includes('[Du lieu da bi xoa'));
  }, [applicationOptions, productsData]);

  // Helper to parse query parameters with smart case/accent matching
  const parseUrlParams = useCallback(
    (sp: URLSearchParams | { get: (k: string) => string | null; getAll: (k: string) => string[] } | null) => {
      if (!sp) {
        return {
          search: '',
          productTypes: [] as string[],
          fields: [] as string[],
          brands: [] as string[],
          apps: [] as string[],
          sort: 'default' as 'default' | 'name-asc',
          page: 1,
        };
      }

      const q = sp.get('q') || sp.get('search') || '';

      const getList = (k1: string, k2?: string, exactCandidates: string[] = []) => {
        const vals = sp.getAll(k1);
        if (k2) vals.push(...sp.getAll(k2));
        const res: string[] = [];
        vals.forEach((v) => {
          const trimmed = v.trim();
          if (!trimmed) return;
          const exactMatch = exactCandidates.find((c) => c.toLowerCase().trim() === trimmed.toLowerCase());
          if (exactMatch) {
            if (!res.includes(exactMatch)) res.push(exactMatch);
            return;
          }
          trimmed.split(',').map((s) => s.trim()).filter(Boolean).forEach((item) => {
            if (!res.includes(item)) res.push(item);
          });
        });
        return res;
      };

      const rawTypes = getList('type', 'productType', productTypeOptions ?? []);
      const rawFields = getList('category', 'field', fields);
      const rawBrands = getList('brand', undefined, brands);
      const rawApps = getList('app', 'application', apps);
      const sort: 'default' | 'name-asc' = sp.get('sort') === 'name-asc' ? 'name-asc' : 'default';
      const pageNum = parseInt(sp.get('page') || '1', 10);
      const page = !isNaN(pageNum) && pageNum > 0 ? pageNum : 1;

      // Smart match against available options (alias map -> case-insensitive exact match)
      const matchItems = (rawItems: string[], available: string[], aliasMap?: Record<string, string>) => {
        const resolved: string[] = [];
        rawItems.forEach((raw) => {
          const key = raw.toLowerCase().trim();
          const byAlias = aliasMap?.[key];
          const matched = byAlias || available.find((a) => a.toLowerCase().trim() === key) || raw;
          if (!resolved.includes(matched)) resolved.push(matched);
        });
        return resolved;
      };

      return {
        search: q,
        productTypes: matchItems(rawTypes, productTypeOptions ?? []),
        fields: matchItems(rawFields, fields, categoryAliasMap),
        brands: matchItems(rawBrands, brands),
        apps: matchItems(rawApps, apps),
        sort,
        page,
      };
    },
    [productTypeOptions, fields, brands, apps, categoryAliasMap],
  );

  // Initialize filter states from URL search parameters
  const [search, setSearch] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).search;
    }
    return parseUrlParams(searchParams).search;
  });

  const [selectedProductTypes, setSelectedProductTypes] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).productTypes;
    }
    return parseUrlParams(searchParams).productTypes;
  });

  const [selectedFields, setSelectedFields] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).fields;
    }
    return parseUrlParams(searchParams).fields;
  });

  const [selectedBrands, setSelectedBrands] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).brands;
    }
    return parseUrlParams(searchParams).brands;
  });

  const [selectedApps, setSelectedApps] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).apps;
    }
    return parseUrlParams(searchParams).apps;
  });

  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).page;
    }
    return parseUrlParams(searchParams).page;
  });

  const [pageSize] = useState(15);
  const [sortBy, setSortBy] = useState<'default' | 'name-asc'>(() => {
    if (typeof window !== 'undefined') {
      return parseUrlParams(new URLSearchParams(window.location.search)).sort;
    }
    return parseUrlParams(searchParams).sort;
  });

  // Debounced search query for URL synchronization
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(handler);
  }, [search]);

  const isMountedRef = useRef(false);
  const isPopStateRef = useRef(false);

  // Synchronize state to URL query parameters
  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }
    if (selectedProduct || previewProduct) return;

    const sp = new URLSearchParams();
    if (debouncedSearch.trim()) sp.set('q', debouncedSearch.trim());
    if (selectedProductTypes.length) sp.set('type', selectedProductTypes.join(','));
    if (selectedFields.length) {
      const serializedCategories = selectedFields.map(
        (field) => categoryNameToAlias.get(field.toLowerCase().trim()) ?? field,
      );
      sp.set('category', serializedCategories.join(','));
    }
    if (selectedBrands.length) sp.set('brand', selectedBrands.join(','));
    if (selectedApps.length) sp.set('app', selectedApps.join(','));
    if (sortBy !== 'default') sp.set('sort', sortBy);
    if (currentPage > 1) sp.set('page', String(currentPage));

    const qs = sp.toString();
    const pathname = window.location.pathname;
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (targetUrl !== currentUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, [
    debouncedSearch,
    selectedProductTypes,
    selectedFields,
    selectedBrands,
    selectedApps,
    sortBy,
    currentPage,
    selectedProduct,
    previewProduct,
    categoryNameToAlias,
  ]);

  // Support browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const sp = new URLSearchParams(window.location.search);
      const parsed = parseUrlParams(sp);
      isPopStateRef.current = true;
      setSearch(parsed.search);
      setSelectedProductTypes(parsed.productTypes);
      setSelectedFields(parsed.fields);
      setSelectedBrands(parsed.brands);
      setSelectedApps(parsed.apps);
      setSortBy(parsed.sort);
      setCurrentPage(parsed.page);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [parseUrlParams]);

  // Sync if router navigates with searchParams
  useEffect(() => {
    if (!searchParams) return;
    const parsed = parseUrlParams(searchParams);
    const hasFilterDiff =
      search !== parsed.search ||
      JSON.stringify(selectedProductTypes) !== JSON.stringify(parsed.productTypes) ||
      JSON.stringify(selectedFields) !== JSON.stringify(parsed.fields) ||
      JSON.stringify(selectedBrands) !== JSON.stringify(parsed.brands) ||
      JSON.stringify(selectedApps) !== JSON.stringify(parsed.apps) ||
      sortBy !== parsed.sort ||
      currentPage !== parsed.page;
    if (!hasFilterDiff) return;
    isPopStateRef.current = true;
    setSearch(parsed.search);
    setSelectedProductTypes(parsed.productTypes);
    setSelectedFields(parsed.fields);
    setSelectedBrands(parsed.brands);
    setSelectedApps(parsed.apps);
    setSortBy(parsed.sort);
    setCurrentPage(parsed.page);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only sync when router searchParams or alias map updates
  }, [searchParams, parseUrlParams]);

  // Filter items toggler
  const toggleFilterItem = (currentList: string[], setList: (val: string[]) => void, item: string) => {
    if (currentList.includes(item)) {
      setList(currentList.filter((i) => i !== item));
    } else {
      setList([...currentList, item]);
    }
    setCurrentPage(1);
  };

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    return selectedProductTypes.length + selectedFields.length + selectedBrands.length + selectedApps.length + (search.trim() ? 1 : 0);
  }, [selectedProductTypes, selectedFields, selectedBrands, selectedApps, search]);

  // Filter and Sort logic
  const filteredProducts = useMemo(() => {
    let result = productsData.filter((p) => {
      const matchesSearch =
        !search.trim() ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      const pType = getProductType(p);
      const matchesProductType = selectedProductTypes.length === 0 || selectedProductTypes.includes(pType);
      const productApplications = p.applications?.length ? p.applications : p.app ? [p.app] : [];
      const productCategories = p.categories?.length ? p.categories : p.field ? [p.field] : [];
      const matchesField = selectedFields.length === 0 || selectedFields.some((field) => productCategories.includes(field));
      const matchesBrand = selectedBrands.length === 0 || selectedBrands.includes(p.brand);
      const matchesApp = selectedApps.length === 0 || selectedApps.some((app) => productApplications.includes(app));

      return matchesSearch && matchesProductType && matchesField && matchesBrand && matchesApp;
    });

    if (sortBy === 'name-asc') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    }

    return result;
  }, [productsData, search, selectedProductTypes, selectedFields, selectedBrands, selectedApps, sortBy]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedProductTypes([]);
    setSelectedFields([]);
    setSelectedBrands([]);
    setSelectedApps([]);
    setSortBy('default');
    setCurrentPage(1);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(filteredProducts.length / pageSize);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  const paginationItems = useMemo<(number | 'ellipsis')[]>(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, 'ellipsis', totalPages];
    if (currentPage >= totalPages - 3) return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
  }, [currentPage, totalPages]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 300, behavior: 'smooth' });
    }
  };

  // Action trigger helpers
  const closeActionModal = () => {
    setModalType(null);
    setSelectedDownloadDoc(undefined);
  };

  const triggerDownload = (product: Product, documentName?: string) => {
    setActiveProduct(product);
    setSelectedDownloadDoc(documentName);
    setModalType('download');
  };

  const triggerContact = (product: Product) => {
    setActiveProduct(product);
    setSelectedDownloadDoc(undefined);
    setModalType('contact');
  };

  const triggerBuy = (product: Product) => {
    setActiveProduct(product);
    setSelectedDownloadDoc(undefined);
    setModalType('buy');
  };

  if (selectedProduct) {
    return (
      <>
        <ProductDetailView
          product={selectedProduct}
          products={productsData}
          contacts={contactsByProductId[String(selectedProduct.id)]}
          initialDownloadUnlocked={
            Boolean(initialDownloadUnlocked && previewProduct && selectedProduct.id === previewProduct.id)
          }
          onBack={() => {
            if (previewProduct) {
              router.push(locale === 'en' ? '/en/products' : '/products');
            } else {
              setSelectedProduct(null);
            }
          }}
          onSelectProduct={(p) => {
            const slug = (p as Product & { slug?: string }).slug || p.id;
            const target = resolveProductPublicLink({ ...p, slug: String(slug) }, locale);
            if (target.isExternal) {
              window.open(target.href, '_blank', 'noopener,noreferrer');
            } else {
              router.push(target.href);
            }
          }}
          onContact={triggerContact}
          onDownload={triggerDownload}
          onBuy={triggerBuy}
        />

        <ProductActionModal
          modalType={modalType}
          activeProduct={activeProduct}
          initialDocumentName={selectedDownloadDoc}
          onClose={closeActionModal}
          onTabChange={(type) => setModalType(type)}
        />
      </>
    );
  }

  return (
    <div className="bg-slate-50/50 min-h-screen pt-8 pb-20 relative overflow-hidden">
      {/* Visual background accents */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-10 w-[600px] h-[600px] bg-orange-600/5 blur-[120px] rounded-none" />
        <div className="absolute bottom-1/4 right-10 w-[500px] h-[500px] bg-slate-900/5 blur-[100px] rounded-none" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {/* Banner Section */}
        <Reveal trigger="mount" variant="up" distance="sm" className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-4">
            <span className="text-slate-900">{locale === 'en' ? 'PORTFOLIO OF ' : 'HỆ THỐNG '}</span>
            <span className="text-orange-600">{t.products.catalogTitle}</span>
          </h1>
          <div className="w-16 sm:w-20 h-1 bg-orange-600 mx-auto mb-6" />
          <p className="text-slate-600 max-w-2xl mx-auto font-medium text-sm md:text-base leading-relaxed">
            {t.products.catalogSubtitle}
          </p>
        </Reveal>

        {/* Filters and Catalog Grid Layout */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 items-start">
          {/* Mobile Filter Toggle Button */}
          <div className="lg:hidden flex gap-2 w-full mb-2">
            <button
              onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs font-bold uppercase tracking-wider transition-all hover:border-orange-600 hover:text-orange-600 rounded-[8px]"
            >
              <SlidersHorizontal size={14} className="text-orange-600" />
              {isMobileFilterOpen ? t.products.filterMobileClose : t.products.filterMobileOpen}
              {activeFiltersCount > 0 && (
                <span className="px-2 py-0.5 bg-orange-600 text-white text-[10px] font-bold rounded-[8px]">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>

          {/* Filters Sidebar */}
          <ProductFilterSidebar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            selectedFields={selectedFields}
            onToggleField={(field) => toggleFilterItem(selectedFields, setSelectedFields, field)}
            onClearFields={() => setSelectedFields([])}
            selectedBrands={selectedBrands}
            onToggleBrand={(brand) => toggleFilterItem(selectedBrands, setSelectedBrands, brand)}
            onClearBrands={() => setSelectedBrands([])}
            selectedApps={selectedApps}
            onToggleApp={(app) => toggleFilterItem(selectedApps, setSelectedApps, app)}
            onClearApps={() => setSelectedApps([])}
            selectedProductTypes={selectedProductTypes}
            onToggleProductType={(type) => toggleFilterItem(selectedProductTypes, setSelectedProductTypes, type)}
            onClearProductTypes={() => setSelectedProductTypes([])}
            fields={fields}
            brands={brands}
            apps={apps}
            productTypeOptions={productTypeOptions}
            productsData={productsData}
            activeFiltersCount={activeFiltersCount}
            isMobileFilterOpen={isMobileFilterOpen}
            getProductType={getProductType}
          />

          {/* Catalog Listing Area */}
          <ProductGridSection
            products={filteredProducts}
            paginatedProducts={paginatedProducts}
            totalProductsCount={filteredProducts.length}
            activeFiltersCount={activeFiltersCount}
            search={search}
            onClearSearch={() => {
              setSearch('');
              setCurrentPage(1);
            }}
            selectedFields={selectedFields}
            onToggleField={(f) => toggleFilterItem(selectedFields, setSelectedFields, f)}
            selectedBrands={selectedBrands}
            onToggleBrand={(b) => toggleFilterItem(selectedBrands, setSelectedBrands, b)}
            selectedApps={selectedApps}
            onToggleApp={(a) => toggleFilterItem(selectedApps, setSelectedApps, a)}
            selectedProductTypes={selectedProductTypes}
            onToggleProductType={(pt) => toggleFilterItem(selectedProductTypes, setSelectedProductTypes, pt)}
            onResetFilters={handleResetFilters}
            sortBy={sortBy}
            onToggleSort={() => {
              setSortBy(sortBy === 'name-asc' ? 'default' : 'name-asc');
              setCurrentPage(1);
            }}
            currentPage={currentPage}
            totalPages={totalPages}
            paginationItems={paginationItems}
            onPageChange={handlePageChange}
            onSelectProduct={(p) => {
              const slug = (p as Product & { slug?: string }).slug || p.id;
              const target = resolveProductPublicLink({ ...p, slug: String(slug) }, locale);
              if (target.isExternal) {
                window.open(target.href, '_blank', 'noopener,noreferrer');
              } else {
                router.push(target.href);
              }
            }}
            onContact={triggerContact}
            onDownload={triggerDownload}
            onBuy={triggerBuy}
          />
        </div>
      </div>

      {/* Interactive Action Modals */}
      <ProductActionModal
        modalType={modalType}
        activeProduct={activeProduct}
        initialDocumentName={selectedDownloadDoc}
        onClose={closeActionModal}
        onTabChange={(type) => setModalType(type)}
      />
    </div>
  );
}
