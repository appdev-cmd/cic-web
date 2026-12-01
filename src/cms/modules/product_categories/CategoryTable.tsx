import { Trash2 } from 'lucide-react';

import type { ProductCategoryItem } from '@/features/product-categories/types';
import { CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';

type CategoryTableProps = {
  locale?: 'vi' | 'en';
  categories: readonly ProductCategoryItem[];
  selectedIds: readonly string[];
  allVisibleSelected: boolean;
  hasVisibleSelection: boolean;
  canEdit: boolean;
  canDelete: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  onToggleVisible: () => void;
  onToggleCategory: (categoryId: string) => void;
  onEdit: (category: ProductCategoryItem) => void;
  onDelete: (category: ProductCategoryItem) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export function CategoryTable({
  locale = 'vi',
  categories,
  selectedIds,
  allVisibleSelected,
  hasVisibleSelection,
  canEdit,
  canDelete,
  page,
  pageSize,
  totalCount,
  onToggleVisible,
  onToggleCategory,
  onEdit,
  onDelete,
  onPageChange,
  onPageSizeChange,
}: CategoryTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="cms-data-table w-full text-left">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800">
            <tr>
              <th className="w-10 p-3 text-center">
                <CmsSelectionCheckbox
                  checked={allVisibleSelected}
                  indeterminate={!allVisibleSelected && hasVisibleSelection}
                  onChange={onToggleVisible}
                  label="Chọn trang này"
                />
              </th>
              <th className="p-3">Tên danh mục & Đường dẫn</th>
              <th className="w-24 p-3 text-center hidden md:table-cell">Thứ tự</th>
              <th className="w-32 p-3 text-center hidden sm:table-cell">Trạng thái</th>
              <th className="w-28 p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((category) => (
              <tr key={category.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                <td className="p-3 text-center">
                  <CmsSelectionCheckbox
                    checked={selectedIds.includes(category.id)}
                    onChange={() => onToggleCategory(category.id)}
                    label={`Chọn ${category.name}`}
                  />
                </td>
                <td className="p-3">
                  <button disabled={!canEdit} onClick={() => onEdit(category)} className="max-w-full text-left space-y-0.5">
                    <b className="block font-bold text-slate-900 dark:text-white hover:text-orange-600 line-clamp-1">
                      {category.name}
                    </b>
                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                      <span className="font-mono text-slate-400">/{category.code || category.alias}</span>
                      {category.parentName && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span>
                            Thuộc: <strong className="text-slate-700 dark:text-slate-300">{category.parentName}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                </td>
                <td className="p-3 text-center font-mono text-xs font-bold text-slate-600 dark:text-slate-300 hidden md:table-cell">
                  #{category.ordering}
                </td>
                <td className="p-3 text-center hidden sm:table-cell">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      category.published
                        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {category.published ? 'Đang dùng' : 'Tạm ẩn'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-1">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(category)}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        Sửa
                      </button>
                    )}
                    {canDelete && (
                      <CmsIconButton
                        onClick={() => onDelete(category)}
                        icon={<Trash2 />}
                        size="sm"
                        variant="danger"
                        aria-label={`Xóa ${category.name}`}
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!categories.length && (
              <tr>
                <td colSpan={5} className="p-12 text-center text-xs italic text-slate-400">
                  {locale === 'en' ? 'Không tìm thấy danh mục Tiếng Anh phù hợp.' : 'Không tìm thấy danh mục phù hợp.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <CmsPagination
        currentPage={page}
        pageSize={pageSize}
        totalCount={totalCount}
        itemLabel="danh mục"
        pageSizeOptions={[10, 20, 50, 100]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  );
}
