import React, { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileCheck,
  ListOrdered,
  Package,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  CmsProductListItem,
  EditorialStatus,
  ProductBrand,
  ProductCategory,
  ProductItem,
} from './types';
import type { MasterApplicationItem, MasterProductTypeItem } from '../product_settings/types';
import type { CmsLocale } from '../../data/CmsDataSource';
import type { ProductsModuleData } from '../../data/CatalogDataSource';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { FEATURED_CONTENT_LIMITS, PRODUCT_SPOTLIGHT_SLOT_LABELS } from '../featuredContentPolicy';
import {
  CmsFeaturedOrderModal,
  type CmsUnifiedOrderSavePayload,
} from '../../components/ui/CmsFeaturedOrderModal';
import { toggleQuickPinInLists } from '../../components/ui/cmsFeaturedReorderHelpers';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import { ProductsToolbar } from './ProductsToolbar';
import { ProductsDataTable } from './ProductsDataTable';
import { ProductPreviewModal } from './ProductPreviewModal';
import { ProductDuplicateModal, type DuplicateConfig } from './ProductDuplicateModal';
import { AiProductSmartDraftModal } from './components/AiProductSmartDraftModal';
import type { AiProductDraftResult } from '@/features/ai-operator/types';
import { CmsButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsTabs } from '../../components/ui/CmsTabs';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import {
  getCmsProductDetailAction,
  saveProductAction,
  saveProductsUnifiedOrderAction,
  setProductsPublishedAction,
  trashProductAction,
} from '@/features/products/server/actions';
import { useProductFilters, type SystemViewTab } from './useProductFilters';
import { useProductsUrlSync } from './useProductsUrlSync';
import {
  buildCreatedProductItem,
  buildDuplicatedProductItem,
  buildUpdatedListProduct,
  normalizeInitialProductsList,
  toProductInput,
} from './productPayloadMapper';

const ProductsFormView = React.lazy(() =>
  import('./ProductsFormView').then((m) => ({ default: m.ProductsFormView }))
);

interface ProductsManagerProps {
  workspaceLocale: CmsLocale;
  data?: ProductsModuleData;
  capabilities?: { create: boolean; edit: boolean; delete: boolean };
}

export const ProductsManager: React.FC<ProductsManagerProps> = ({
  data,
  workspaceLocale,
  capabilities = { create: false, edit: false, delete: false },
}) => {
  const router = useRouter();
  const dict = getCmsDictionary(workspaceLocale);

  const [products, setProducts] = useState<CmsProductListItem[]>(() =>
    normalizeInitialProductsList(data?.products)
  );
  React.useEffect(() => {
    if (data?.products) {
      setProducts(normalizeInitialProductsList(data.products));
    }
  }, [data?.products]);
  const [categories] = useState<ProductCategory[]>(data?.categories ?? []);
  const [brands] = useState<ProductBrand[]>(data?.brands ?? []);
  const [applications] = useState<MasterApplicationItem[]>(data?.applications ?? []);
  const [productTypes] = useState<MasterProductTypeItem[]>(data?.productTypes ?? []);
  const [owners] = useState(data?.owners ?? []);

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [selectedProductForForm, setSelectedProductForForm] = useState<ProductItem | null>(null);
  const [activeTab, setActiveTab] = useState<SystemViewTab>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [trashTargets, setTrashTargets] = useState<CmsProductListItem[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [productToPreview, setProductToPreview] = useState<ProductItem | null>(null);
  const [productToDuplicate, setProductToDuplicate] = useState<ProductItem | null>(null);
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiDraftResult, setAiDraftResult] = useState<AiProductDraftResult | null>(null);
  const [isFeaturedModalOpen, setIsFeaturedModalOpen] = useState(false);
  const [quickPinProductId, setQuickPinProductId] = useState<string | null>(null);
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);

  const [isPending, startTransition] = useTransition();
  const { showToast } = useCmsToast();

  const persist = async (
    operation: Promise<unknown>,
    fallbackMsg = 'Không thể cập nhật dữ liệu sản phẩm.'
  ) => {
    try {
      await operation;
      return true;
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, fallbackMsg);
      showToast(sanitized);
      throw new Error(sanitized);
    }
  };

  const loadProductDetail = async (
    product: CmsProductListItem,
    target: 'edit' | 'preview' | 'duplicate'
  ) => {
    setLoadingProductId(product.id);
    try {
      const detail = await getCmsProductDetailAction(workspaceLocale, product.id);
      if (!detail) {
        showToast('Không tìm thấy dữ liệu chi tiết sản phẩm.');
        return;
      }
      if (target === 'edit') {
        setSelectedProductForForm(detail);
        setViewMode('form');
      } else if (target === 'preview') {
        setProductToPreview(detail);
      } else {
        setProductToDuplicate(detail);
      }
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể tải chi tiết sản phẩm.'));
    } finally {
      setLoadingProductId(null);
    }
  };

  const {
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
    handleSearchChange,
    handleCategoryChange,
    handleBrandChange,
    handleProductTypeChange,
    handleApplicationChange,
    handleResetFilters,
    isFilterActive,
    baseFilteredProducts,
    filteredProducts,
    getCategoryNames,
    getBrandName,
    getProductTypeName,
  } = useProductFilters({
    products,
    categories,
    brands,
    productTypes,
    applications,
    activeTab,
    onFilterChange: () => setCurrentPage(1),
  });

  useProductsUrlSync({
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
  });

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredProducts.slice(startIndex, startIndex + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  const orderedFeaturedIds = useMemo(
    () =>
      products
        .filter((p) => p.editorial_status === 'published' && p.is_hot)
        .sort((a, b) => (a.ordering || 50) - (b.ordering || 50))
        .slice(0, FEATURED_CONTENT_LIMITS.product)
        .map((p) => p.id),
    [products]
  );

  const featuredRankById = useMemo(
    () => new Map(orderedFeaturedIds.map((id, idx) => [id, idx + 1])),
    [orderedFeaturedIds]
  );

  const orderedNonFeaturedIds = useMemo(() => {
    const pinnedSet = new Set(orderedFeaturedIds);
    return products
      .filter((p) => p.editorial_status === 'published' && !pinnedSet.has(p.id))
      .sort((a, b) => {
        const aOrd = (a.ordering ?? 50) >= 100 ? (a.ordering ?? 50) : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? (b.ordering ?? 50) : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        const bTime = String(b.updated_time || b.created_time || '');
        const aTime = String(a.updated_time || a.created_time || '');
        return bTime > aTime ? 1 : bTime < aTime ? -1 : 0;
      })
      .map((p) => p.id);
  }, [products, orderedFeaturedIds]);

  const handleSelectAllOnPage = () => {
    const pageIds = paginatedProducts.map((p) => p.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    setSelectedIds((prev) =>
      allSelected
        ? prev.filter((id) => !pageIds.includes(id))
        : Array.from(new Set([...prev, ...pageIds]))
    );
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleBatchChangeEditorialStatus = async (status: EditorialStatus) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền cập nhật sản phẩm.');
    if (!(await persist(setProductsPublishedAction(workspaceLocale, selectedIds, status === 'published'))))
      return;
    setProducts((prev) =>
      prev.map((p) =>
        selectedIds.includes(p.id)
          ? { ...p, editorial_status: status, published: status === 'published' }
          : p
      )
    );
    showToast(
      `Đã chuyển trạng thái sang "${status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}" cho ${selectedIds.length} sản phẩm!`
    );
    setSelectedIds([]);
  };

  const applyLocalProductOrder = (
    nextPinnedIds: string[],
    nextNonFeaturedIds: string[],
    nonFeaturedChanged: boolean
  ) => {
    const pinnedRank = new Map(nextPinnedIds.map((id, idx) => [id, idx + 1]));
    const normalRank = new Map(nextNonFeaturedIds.map((id, idx) => [id, 100 + idx]));
    setProducts((prev) =>
      prev.map((p) => {
        const pRank = pinnedRank.get(p.id);
        if (pRank !== undefined) return { ...p, is_hot: true, ordering: pRank };
        const nRank = normalRank.get(p.id);
        if (nonFeaturedChanged && nRank !== undefined) {
          return { ...p, is_hot: false, ordering: nRank };
        }
        if (p.is_hot) {
          return { ...p, is_hot: false, ordering: (p.ordering ?? 50) < 50 ? 50 : p.ordering };
        }
        return p;
      })
    );
  };

  const handleSaveAllOrder = async ({
    pinnedIds,
    nonFeaturedIds,
    nonFeaturedChanged,
  }: CmsUnifiedOrderSavePayload) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền cập nhật sản phẩm.');
    setIsSavingFeatured(true);
    try {
      await saveProductsUnifiedOrderAction({ pinnedIds, nonFeaturedIds, nonFeaturedChanged });
      applyLocalProductOrder(pinnedIds, nonFeaturedIds, nonFeaturedChanged);
      setIsFeaturedModalOpen(false);
      setQuickPinProductId(null);
      showToast('Đã lưu danh sách và thứ tự Sản phẩm Nổi bật & Nhóm Thường thành công!');
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể lưu thứ tự sản phẩm.'));
    } finally {
      setIsSavingFeatured(false);
    }
  };

  const handleToggleFeatured = async (id: string) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền cập nhật sản phẩm.');
    const target = products.find((product) => product.id === id);
    if (!target) return;
    if (target.editorial_status !== 'published') {
      showToast('Chỉ ghim được sản phẩm Đã xuất bản.');
      return;
    }
    const next = toggleQuickPinInLists({
      pinnedIds: orderedFeaturedIds,
      nonFeaturedIds: orderedNonFeaturedIds,
      targetId: id,
      maxSlots: FEATURED_CONTENT_LIMITS.product,
    });
    try {
      await saveProductsUnifiedOrderAction({
        pinnedIds: next.pinnedIds,
        nonFeaturedIds: [],
        nonFeaturedChanged: false,
      });
      applyLocalProductOrder(next.pinnedIds, next.nonFeaturedIds, false);
      showToast(
        next.wasPinned
          ? `Đã gỡ "${target.name || target.title}" khỏi Sản phẩm Nổi bật.`
          : `Đã ghim "${target.name || target.title}" lên vị trí #1 Sản phẩm Nổi bật!`
      );
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể cập nhật Sản phẩm Nổi bật.'));
    }
  };

  const handleBatchDelete = () => {
    if (!capabilities.delete) return showToast('Bạn không có quyền xóa sản phẩm.');
    const targets = products.filter((p) => selectedIds.includes(p.id));
    if (targets.length > 0) setTrashTargets(targets);
  };

  const productDependency = useCmsDeleteWithDependencies({
    entityType: 'product',
    locale: workspaceLocale,
    onProceedDelete: async (target) => {
      const found = products.find((p) => p.id === target.id);
      if (found) setTrashTargets([found]);
    },
    onDependenciesMutated: () => {
      router.refresh();
    },
  });

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSearch = new URLSearchParams(window.location.search).get('search');
    if (initialSearch) {
      setSearchQuery(initialSearch);
      setCurrentPage(1);
    }
  }, [setSearchQuery]);

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    if (!capabilities.delete) return showToast('Bạn không có quyền xóa sản phẩm.');
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((item) => item.id);
      for (const id of ids) {
        await persist(
          trashProductAction(workspaceLocale, id),
          'Không thể chuyển sản phẩm vào Thùng rác.'
        );
      }
      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast(
        ids.length === 1
          ? `Đã đưa sản phẩm "${trashTargets[0].name || trashTargets[0].title}" vào Thùng rác.`
          : `Đã đưa ${ids.length} sản phẩm vào Thùng rác.`
      );
      setTrashTargets(null);
      startTransition(() => {
        router.refresh();
      });
    } catch {
      // Handled and toasted in persist
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveProductFromForm = async (
    productData: Partial<ProductItem>,
    actionType: 'draft' | 'publish'
  ) => {
    if (selectedProductForForm ? !capabilities.edit : !capabilities.create) {
      return showToast('Bạn không có quyền lưu sản phẩm.');
    }
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const editorialStatus: EditorialStatus = actionType === 'publish' ? 'published' : 'draft';
    let savedResult: { id: string } | undefined;
    try {
      savedResult = await saveProductAction(
        workspaceLocale,
        selectedProductForForm?.id || null,
        toProductInput(productData, editorialStatus === 'published')
      );
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, 'Không thể cập nhật dữ liệu sản phẩm.');
      showToast(sanitized);
      throw new Error(sanitized);
    }
    const prodName = productData.name || productData.title || 'Sản phẩm mới';

    if (selectedProductForForm) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === selectedProductForForm.id
            ? buildUpdatedListProduct(p, productData, editorialStatus, now)
            : p
        )
      );
      setSelectedProductForForm({
        ...selectedProductForForm,
        ...productData,
        editorial_status: editorialStatus,
        published: editorialStatus === 'published',
        updated_time: now,
      });
      showToast(
        actionType === 'publish'
          ? `Đã lưu và xuất bản sản phẩm "${prodName}"!`
          : `Đã lưu bản nháp sản phẩm "${prodName}"!`
      );
    } else {
      const newProd = {
        ...buildCreatedProductItem(productData, brands, editorialStatus, now),
        ...(savedResult?.id ? { id: String(savedResult.id) } : {}),
      };
      setProducts((prev) => [newProd, ...prev]);
      setSelectedProductForForm({
        ...(newProd as unknown as ProductItem),
        ...productData,
        id: newProd.id,
        editorial_status: editorialStatus,
        published: editorialStatus === 'published',
      });
      showToast(
        actionType === 'publish'
          ? `Đã tạo và xuất bản sản phẩm "${prodName}"!`
          : `Đã tạo bản nháp sản phẩm "${prodName}"!`
      );
    }
    router.refresh();
  };

  const handleConfirmDuplicate = async (config: DuplicateConfig) => {
    if (!productToDuplicate) return;
    if (!capabilities.create) return showToast('Bạn không có quyền tạo sản phẩm.');
    const newProd = buildDuplicatedProductItem(productToDuplicate, config);
    if (!(await persist(saveProductAction(workspaceLocale, null, toProductInput(newProd, false))))) {
      return;
    }
    setProducts((prev) => [newProd, ...prev]);
    showToast('Đã nhân bản sản phẩm mới thành công!');
    setProductToDuplicate(null);
    router.refresh();
  };

  const handleDraftGenerated = (result: AiProductDraftResult) => {
    setSelectedProductForForm(result.productData as unknown as ProductItem);
    setAiDraftResult(result);
    setViewMode('form');
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {viewMode === 'form' ? (
        <React.Suspense
          fallback={
            <div
              className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900"
              aria-busy="true"
            >
              <div className="h-5 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              <div className="mt-4 h-32 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
          }
        >
          <ProductsFormView
            locale={workspaceLocale}
            product={selectedProductForForm}
            aiDraftResult={aiDraftResult}
            categories={categories}
            brands={brands}
            applications={applications}
            productTypes={productTypes}
            relatedProducts={products}
            owners={owners}
            featuredCount={
              orderedFeaturedIds.filter((id) => id !== selectedProductForForm?.id).length
            }
            onSave={handleSaveProductFromForm}
            onCancel={() => {
              setViewMode('list');
              setSelectedProductForForm(null);
              setAiDraftResult(null);
            }}
            onOpenPreview={(prod) => setProductToPreview(prod)}
            onOpenFeaturedModal={() => {
              setQuickPinProductId(selectedProductForForm?.id ?? null);
              setIsFeaturedModalOpen(true);
            }}
          />
        </React.Suspense>
      ) : (
        <>
          <CmsPageHeader
            icon={<Package />}
            title={dict.modules.products.title}
            description={dict.modules.products.description}
            meta={
              <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
                {isFilterActive
                  ? `${filteredProducts.length} / ${products.length}`
                  : products.length}{' '}
                {dict.modules.products.itemUnit}
              </span>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuickPinProductId(null);
                    setIsFeaturedModalOpen(true);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ListOrdered className="h-4 w-4 text-orange-600" />
                  <span>
                    Quản lý Thứ tự &amp; Nổi bật ({orderedFeaturedIds.length}/
                    {FEATURED_CONTENT_LIMITS.product})
                  </span>
                </button>
                <CmsButton
                  onClick={() => {
                    setSelectedProductForForm(null);
                    setViewMode('form');
                  }}
                  variant="primary"
                  size="sm"
                  leadingIcon={<Plus />}
                >
                  {dict.modules.products.createButton}
                </CmsButton>
              </div>
            }
          />

          <CmsTabs
            ariaLabel="Trạng thái sản phẩm"
            value={activeTab}
            onChange={(tab) => {
              setActiveTab(tab as SystemViewTab);
              setCurrentPage(1);
            }}
            items={[
              { id: 'all', label: dict.modules.products.tabs.all, count: baseFilteredProducts.length },
              {
                id: 'published',
                label: dict.modules.products.tabs.published,
                count: baseFilteredProducts.filter((p) => p.editorial_status === 'published').length,
              },
              {
                id: 'draft',
                label: dict.modules.products.tabs.draft,
                count: baseFilteredProducts.filter((p) => p.editorial_status === 'draft').length,
              },
              {
                id: 'is_hot',
                label: dict.modules.products.tabs.featured,
                count: baseFilteredProducts.filter((p) => p.is_hot).length,
              },
            ]}
          />

          <ProductsToolbar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            selectedBrand={selectedBrand}
            onBrandChange={handleBrandChange}
            selectedProductType={selectedProductType}
            onProductTypeChange={handleProductTypeChange}
            selectedApplication={selectedApplication}
            onApplicationChange={handleApplicationChange}
            categories={categories}
            brands={brands}
            productTypes={productTypes}
            applications={applications}
            isFilterActive={isFilterActive}
            onResetFilters={handleResetFilters}
            onOpenAiCreate={() => setIsAiModalOpen(true)}
          />

          <CmsBulkActionBar
            selectedCount={selectedIds.length}
            itemLabel={dict.modules.products.itemUnit}
            onClear={() => setSelectedIds([])}
            actions={[
              {
                label: 'Xuất bản',
                onClick: () => handleBatchChangeEditorialStatus('published'),
                icon: FileCheck,
                variant: 'primary',
              },
              {
                label: 'Chuyển về nháp',
                onClick: () => handleBatchChangeEditorialStatus('draft'),
                icon: RotateCcw,
              },
              {
                label: 'Xóa',
                onClick: handleBatchDelete,
                icon: Trash2,
                variant: 'danger',
              },
            ]}
          />

          <ProductsDataTable
            productsCount={products.length}
            filteredCount={filteredProducts.length}
            paginatedProducts={paginatedProducts}
            selectedIds={selectedIds}
            featuredRankById={featuredRankById}
            isPending={isPending}
            loadingProductId={loadingProductId}
            currentPage={currentPage}
            pageSize={pageSize}
            emptyText={dict.modules.products.emptyText}
            getCategoryNames={getCategoryNames}
            getBrandName={getBrandName}
            getProductTypeName={getProductTypeName}
            onSelectAllOnPage={handleSelectAllOnPage}
            onToggleSelect={handleToggleSelect}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            onOpenFeaturedForProduct={(id) => {
              setQuickPinProductId(id);
              setIsFeaturedModalOpen(true);
            }}
            onToggleFeatured={(id) => {
              void handleToggleFeatured(id);
            }}
            onLoadProductDetail={(p, target) => {
              void loadProductDetail(p, target);
            }}
            onRequestTrash={(p) => {
              void productDependency.checkAndRequestDelete({
                id: p.id,
                label: p.name || p.title || `Sản phẩm #${p.id}`,
              });
            }}
          />

          <ProductDuplicateModal
            isOpen={!!productToDuplicate}
            product={productToDuplicate}
            onConfirmDuplicate={handleConfirmDuplicate}
            onClose={() => setProductToDuplicate(null)}
          />

          <AiProductSmartDraftModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            workspaceLocale={workspaceLocale}
            onDraftGenerated={handleDraftGenerated}
          />
        </>
      )}

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="sản phẩm"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.name || item.title || `Sản phẩm #${item.id}`,
          sublabel: item.code || item.sku || (item.alias ? `/${item.alias}` : undefined),
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsDependencyModal {...productDependency.modalProps} />

      <CmsFeaturedOrderModal
        open={isFeaturedModalOpen}
        title="Quản lý & Sắp xếp thứ tự Sản phẩm"
        description="Ghim và sắp xếp 6 sản phẩm Nổi bật (#1 → #6) phía trên và thứ tự nhóm Thường ngay bên dưới trong cùng 1 bảng."
        maxSlots={FEATURED_CONTENT_LIMITS.product}
        slotLabels={PRODUCT_SPOTLIGHT_SLOT_LABELS}
        items={
          isFeaturedModalOpen
            ? products.map((p) => ({
                id: p.id,
                title: p.name || p.title || 'Chưa đặt tên',
                subtitle: getCategoryNames(p).join(', ') || null,
                badge: p.code || p.sku || null,
                published: p.editorial_status === 'published',
              }))
            : []
        }
        initialPinnedIds={orderedFeaturedIds}
        initialNonFeaturedIds={orderedNonFeaturedIds}
        nonFeaturedDescription="Kéo thả hoặc bấm Đầu / ↑ ↓ để sắp xếp nhóm Thường (hiển thị ngay sau nhóm Nổi bật trên /products)."
        quickPinItemId={quickPinProductId}
        isSaving={isSavingFeatured}
        onClose={() => {
          setIsFeaturedModalOpen(false);
          setQuickPinProductId(null);
        }}
        onSaveAll={handleSaveAllOrder}
      />

      <ProductPreviewModal
        isOpen={!!productToPreview}
        product={productToPreview}
        allProducts={products}
        categories={categories}
        brands={brands}
        applications={applications}
        productTypes={productTypes}
        onClose={() => setProductToPreview(null)}
      />
    </div>
  );
};
