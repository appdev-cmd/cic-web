import React from 'react';
import { Copy, Eye, Star, Trash2 } from 'lucide-react';
import type { CmsProductListItem } from './types';
import { CmsDataGridFrame, CmsTableSkeletonRows } from '@/shared/ui/cms';
import { CmsIconButton } from '../../components/ui/CmsButton';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';

interface ProductsDataTableProps {
  productsCount: number;
  filteredCount: number;
  paginatedProducts: CmsProductListItem[];
  selectedIds: string[];
  featuredRankById: Map<string, number>;
  isPending: boolean;
  loadingProductId: string | null;
  currentPage: number;
  pageSize: number;
  emptyText: string;
  getCategoryNames: (p: CmsProductListItem) => string[];
  getBrandName: (p: CmsProductListItem) => string;
  getProductTypeName: (p: CmsProductListItem) => string;
  onSelectAllOnPage: () => void;
  onToggleSelect: (id: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onOpenFeaturedForProduct: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onLoadProductDetail: (product: CmsProductListItem, target: 'edit' | 'preview' | 'duplicate') => void;
  onRequestTrash: (product: CmsProductListItem) => void;
}

export const ProductsDataTable: React.FC<ProductsDataTableProps> = ({
  productsCount,
  filteredCount,
  paginatedProducts,
  selectedIds,
  featuredRankById,
  isPending,
  loadingProductId,
  currentPage,
  pageSize,
  emptyText,
  getCategoryNames,
  getBrandName,
  getProductTypeName,
  onSelectAllOnPage,
  onToggleSelect,
  onPageChange,
  onPageSizeChange,
  onOpenFeaturedForProduct,
  onToggleFeatured,
  onLoadProductDetail,
  onRequestTrash,
}) => (
  <CmsDataGridFrame
    ariaLabel="Danh sách sản phẩm"
    isLoading={isPending}
    loadingMode={productsCount === 0 ? 'skeleton' : 'overlay'}
    skeletonColumns={5}
    skeletonRows={5}
    loadingText="Đang cập nhật danh sách..."
    footer={
      <CmsPagination
        currentPage={currentPage}
        pageSize={pageSize}
        totalCount={filteredCount}
        itemLabel="sản phẩm"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    }
  >
    <table className="cms-data-table text-left w-full">
      <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
        <tr>
          <th className="py-2.5 px-3 w-10 text-center">
            <CmsSelectionCheckbox
              checked={
                paginatedProducts.length > 0 &&
                paginatedProducts.every((product) => selectedIds.includes(product.id))
              }
              indeterminate={
                selectedIds.some((id) => paginatedProducts.some((product) => product.id === id)) &&
                !paginatedProducts.every((product) => selectedIds.includes(product.id))
              }
              onChange={onSelectAllOnPage}
              label="Chọn tất cả sản phẩm trên trang"
            />
          </th>
          <th className="py-2.5 px-3">Sản phẩm &amp; Mã định danh</th>
          <th className="py-2.5 px-3 hidden md:table-cell">Phân loại &amp; Hãng sản xuất</th>
          <th className="py-2.5 px-3 w-36 hidden sm:table-cell">Trạng thái</th>
          <th className="py-2.5 px-3 w-36 text-right">Thao tác</th>
        </tr>
      </thead>

      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {isPending && productsCount === 0 ? (
          <CmsTableSkeletonRows columns={5} rows={5} />
        ) : paginatedProducts.length > 0 ? (
          paginatedProducts.map((p, rowIdx) => {
            const isSelected = selectedIds.includes(p.id);
            const prodName = p.name || p.title || 'Chưa đặt tên';
            const prodCode = p.code || p.sku || '';
            const prodPrice = p.price_old || p.price || 'Liên hệ';
            const catNames = getCategoryNames(p);
            const brandName = getBrandName(p);
            const typeName = getProductTypeName(p);
            const hasEn = Boolean(p.name_en && p.name_en.trim());

            return (
              <tr
                key={p.id || `product-row-${rowIdx}`}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
              >
                <td className="py-3 px-3 text-center align-middle">
                  <CmsSelectionCheckbox
                    checked={isSelected}
                    onChange={() => onToggleSelect(p.id)}
                    label={`Chọn sản phẩm ${prodName}`}
                  />
                </td>

                {/* Col 1: Stacked Identity */}
                <td className="py-3 px-3 align-middle">
                  <div className="min-w-0 max-w-[260px] xl:max-w-[340px] space-y-1">
                    <button
                      type="button"
                      onClick={() => onLoadProductDetail(p, 'edit')}
                      disabled={loadingProductId === p.id}
                      title={prodName}
                      className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer text-left line-clamp-1 block"
                    >
                      {prodName}
                    </button>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {prodCode && prodCode !== '—' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold shrink-0">
                          {prodCode}
                        </span>
                      )}
                      {featuredRankById.has(p.id) && (
                        <button
                          type="button"
                          onClick={() => onOpenFeaturedForProduct(p.id)}
                          title="Nhấn để quản lý thứ tự Sản phẩm Nổi bật"
                          className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-orange-400 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          ★ Nổi bật #{featuredRankById.get(p.id)}
                        </button>
                      )}
                      {p.alias && (
                        <span className="text-[11px] font-mono text-slate-400 truncate max-w-[140px] xl:max-w-[200px]">
                          /{p.alias}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                {/* Col 2: Stacked Classification & Brand / Type / Price */}
                <td className="py-3 px-3 align-middle hidden md:table-cell">
                  <div className="min-w-0 max-w-[220px] xl:max-w-[280px] space-y-0.5">
                    <div
                      className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate"
                      title={catNames.join(', ')}
                    >
                      {catNames.length > 0 ? catNames.join(', ') : 'Chưa phân loại'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 flex-wrap">
                      <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[110px]">
                        {brandName !== '—' ? brandName : 'CIC'}
                      </span>
                      {typeName && typeName !== '—' && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="truncate max-w-[90px]">{typeName}</span>
                        </>
                      )}
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-orange-600 dark:text-orange-400">
                        {prodPrice}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Col 3: Status & EN translation state */}
                <td className="py-3 px-3 align-middle whitespace-nowrap hidden sm:table-cell">
                  <div className="space-y-1">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                          p.editorial_status === 'published'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
                        }`}
                      >
                        {p.editorial_status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] pl-1">
                      <span className="text-slate-400">EN:</span>
                      {hasEn ? (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          Đã dịch
                        </span>
                      ) : (
                        <span className="text-slate-400">Chưa dịch</span>
                      )}
                    </div>
                  </div>
                </td>

                {/* Col 4: Compact Actions */}
                <td className="py-3 px-3 align-middle text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={p.editorial_status !== 'published'}
                      onClick={() => onToggleFeatured(p.id)}
                      aria-pressed={featuredRankById.has(p.id)}
                      title={
                        p.editorial_status !== 'published'
                          ? 'Chỉ ghim được sản phẩm Đã xuất bản'
                          : featuredRankById.has(p.id)
                          ? 'Đang ghim Nổi bật — Bấm để bỏ ghim ngay'
                          : 'Bấm để ghim sản phẩm lên vị trí Nổi bật'
                      }
                      className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        featuredRankById.has(p.id)
                          ? 'border-orange-300 bg-orange-50 text-orange-600 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-400'
                          : 'border-slate-200 bg-white text-slate-400 hover:text-orange-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:hover:text-orange-400'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${featuredRankById.has(p.id) ? 'fill-current' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onLoadProductDetail(p, 'edit')}
                      className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 dark:hover:border-orange-500 dark:hover:bg-slate-700 dark:hover:text-orange-400 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      Sửa
                    </button>

                    <CmsIconButton
                      onClick={() => onLoadProductDetail(p, 'preview')}
                      icon={<Eye />}
                      size="sm"
                      aria-label="Xem thử sản phẩm"
                      title="Xem thử giao diện công khai"
                    />

                    <CmsIconButton
                      onClick={() => onLoadProductDetail(p, 'duplicate')}
                      icon={<Copy />}
                      size="sm"
                      aria-label="Nhân bản sản phẩm"
                      title="Nhân bản sản phẩm"
                    />

                    <CmsIconButton
                      onClick={() => onRequestTrash(p)}
                      icon={<Trash2 />}
                      size="sm"
                      variant="danger"
                      aria-label="Xóa sản phẩm"
                      title="Xóa"
                    />
                  </div>
                </td>
              </tr>
            );
          })
        ) : (
          <tr>
            <td colSpan={5} className="py-12 text-center text-slate-400 text-xs italic">
              {emptyText}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </CmsDataGridFrame>
);
