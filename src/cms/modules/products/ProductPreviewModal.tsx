'use client';

import React, { useMemo } from 'react';
import { ProductsView } from '@/web/components/ProductsView';
import { CmsWebsitePreviewDialog } from '../../components/CmsWebsitePreviewDialog';
import type { MasterApplicationItem, MasterProductTypeItem } from '../product_settings/types';
import { buildProductPreviewContext } from './productPreviewMapper';
import type { CmsProductListItem, ProductCategory, ProductItem } from './types';

interface Props {
  isOpen: boolean;
  product: ProductItem | null;
  allProducts?: CmsProductListItem[];
  categories: ProductCategory[];
  brands?: { id: string; name: string }[];
  applications?: MasterApplicationItem[];
  productTypes?: MasterProductTypeItem[];
  onClose: () => void;
}

export const ProductPreviewModal: React.FC<Props> = ({
  isOpen,
  product,
  allProducts = [],
  categories,
  brands = [],
  applications = [],
  productTypes = [],
  onClose,
}) => {
  const ctx = useMemo(
    () =>
      product
        ? buildProductPreviewContext(product, allProducts, {
            categories,
            brands,
            applications,
            productTypes,
          })
        : null,
    [product, allProducts, categories, brands, applications, productTypes],
  );

  return (
    <CmsWebsitePreviewDialog
      isOpen={isOpen && Boolean(ctx)}
      title="Xem trước giao diện Website (Dữ liệu trực tiếp từ Form)"
      subtitle={product ? `/products/${product.alias || 'preview'}` : undefined}
      ariaLabel="Xem trước sản phẩm"
      view="products"
      onClose={onClose}
    >
      {ctx && (
        <ProductsView
          key={ctx.previewProduct.id}
          previewProduct={ctx.previewProduct}
          products={ctx.products}
        />
      )}
    </CmsWebsitePreviewDialog>
  );
};
