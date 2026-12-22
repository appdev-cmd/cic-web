'use client';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';

import { FolderTree, Plus } from 'lucide-react';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import {
  bulkSetProductCategoriesPublishedAction,
  saveProductCategoryAction,
  trashProductCategoryAction,
} from '@/features/product-categories/server/actions';
import type {
  ProductCategoryItem,
  ProductCategoryLocale,
  ProductCategoryModuleData,
} from '@/features/product-categories/types';
import { CmsButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import { CategoryDeleteDialog } from './CategoryDeleteDialog';
import { CategoryFormDrawer, type CategoryFormValues } from './CategoryFormDrawer';
import { CategoryTable } from './CategoryTable';
import { CategoryToolbar } from './CategoryToolbar';
import { useCategoryListState } from './useCategoryListState';

export type ProductCategoryCapabilities = {
  create: boolean;
  edit: boolean;
  delete: boolean;
};

type ProductCategoriesManagerProps = {
  data: ProductCategoryModuleData;
  locale: ProductCategoryLocale;
  capabilities: ProductCategoryCapabilities;
};

export function ProductCategoriesManager({
  data,
  locale,
  capabilities,
}: ProductCategoriesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editingCategory, setEditingCategory] = useState<ProductCategoryItem | null | undefined>();
  const [deletingCategory, setDeletingCategory] = useState<ProductCategoryItem | null>(null);
  const { showToast } = useCmsToast();
  const dict = getCmsDictionary(locale);
  const categories = data[locale];
  const list = useCategoryListState(categories);

  const runMutation = (mutation: () => Promise<unknown>, successMessage: string) => {
    startTransition(async () => {
      try {
        await mutation();
        showToast(successMessage, 'success');
        list.clearSelection();
        setEditingCategory(undefined);
        setDeletingCategory(null);
        router.refresh();
      } catch (error) {
        showToast(sanitizeCmsErrorMessage(error, 'Không thể hoàn tất thao tác.'), 'error');
      }
    });
  };

  const handleBulkDeactivate = () => runMutation(
    () => bulkSetProductCategoriesPublishedAction(locale, list.selectedIds, false),
    `Đã ngừng sử dụng ${list.selectedIds.length} danh mục.`,
  );

  const handleSave = (values: CategoryFormValues) => runMutation(
    () => saveProductCategoryAction(locale, editingCategory?.id ?? null, values),
    editingCategory ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục.',
  );

  const handleDeactivate = (category: ProductCategoryItem) => runMutation(
    () => bulkSetProductCategoriesPublishedAction(locale, [category.id], false),
    `Đã ngừng sử dụng “${category.name}”.`,
  );

  const handleTrash = (category: ProductCategoryItem) => runMutation(
    () => trashProductCategoryAction(locale, category.id),
    `Đã chuyển “${category.name}” vào Thùng rác.`,
  );

  const categoryDependency = useCmsDeleteWithDependencies({
    entityType: 'product_category',
    locale,
    onProceedDelete: async (target) => {
      const found = categories.find((c) => c.id === target.id);
      if (found) setDeletingCategory(found);
    },
    onDependenciesMutated: () => {
      router.refresh();
    },
  });

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      <CmsPageHeader
        icon={<FolderTree />}
        title="Danh mục sản phẩm"
        description="Quản lý cấu trúc danh mục sản phẩm."
        actions={capabilities.create ? (
          <CmsButton
            variant="primary"
            size="sm"
            leadingIcon={<Plus />}
            onClick={() => setEditingCategory(null)}
          >
            Thêm danh mục sản phẩm
          </CmsButton>
        ) : undefined}
      />
      <CategoryToolbar
        query={list.query}
        status={list.status}
        selectedCount={list.selectedIds.length}
        canEdit={capabilities.edit}
        onQueryChange={list.changeQuery}
        onStatusChange={list.changeStatus}
        onReset={list.resetFilters}
        onClearSelection={list.clearSelection}
        onBulkDeactivate={handleBulkDeactivate}
      />
      <CategoryTable
        categories={list.visibleCategories}
        selectedIds={list.selectedIds}
        allVisibleSelected={list.allVisibleSelected}
        hasVisibleSelection={list.hasVisibleSelection}
        canEdit={capabilities.edit}
        canDelete={capabilities.delete}
        page={list.page}
        pageSize={list.pageSize}
        totalCount={list.filteredCategories.length}
        onToggleVisible={list.toggleVisibleSelection}
        onToggleCategory={list.toggleCategorySelection}
        onEdit={setEditingCategory}
        onDelete={(cat) => {
          void categoryDependency.checkAndRequestDelete({ id: cat.id, label: cat.name });
        }}
        onPageChange={list.setPage}
        onPageSizeChange={list.changePageSize}
      />
      {editingCategory !== undefined && (
        <CategoryFormDrawer
          item={editingCategory}
          items={categories}
          locale={locale}
          pending={isPending}
          onClose={() => setEditingCategory(undefined)}
          onSave={handleSave}
        />
      )}
      {deletingCategory && (
        <CategoryDeleteDialog
          item={deletingCategory}
          pending={isPending}
          onClose={() => setDeletingCategory(null)}
          onDeactivate={() => handleDeactivate(deletingCategory)}
          onTrash={() => handleTrash(deletingCategory)}
        />
      )}
      <CmsDependencyModal {...categoryDependency.modalProps} />
    </div>
  );
}
