import { Suspense } from 'react';
import { ProductsCatalogSkeleton } from '@/shared/components/skeletons/ProductsCatalogSkeleton';
import { ProductsView } from '@/web/components/ProductsView';
import { listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProductApplications } from '@/features/product-applications/server/queries';
import { listPublishedProductCategories } from '@/features/product-categories/server/queries';
import { listPublishedProductTypes } from '@/features/product-types/server/queries';
import { listPublicProductContacts } from '@/features/sales-owners/server/queries';
import type { Metadata } from 'next';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'products',
    viewKey: 'home',
    locale: 'vi',
    fallbackTitle: 'Sản phẩm & Giải pháp Công nghệ',
    fallbackDescription:
      'Danh mục phần mềm chuyên ngành xây dựng, giải pháp công nghệ kỹ thuật và thiết bị chuyên dụng hàng đầu từ CIC Technology.',
    path: BILINGUAL_ROUTE_PAIRS.products.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.products,
  });
}

export default async function ProductsPage(){
  const [products, categories, applications, productTypes, contactsByProductId] = await Promise.all([
    listPublishedProductsForReference(),
    listPublishedProductCategories('vi'),
    listPublishedProductApplications('vi'),
    listPublishedProductTypes('vi'),
    listPublicProductContacts('vi'),
  ]);
  const categoryAliasMap = Object.fromEntries(
    categories.filter((item) => item.alias).map((item) => [item.alias.toLowerCase(), item.name]),
  );
  return (
    <Suspense fallback={<ProductsCatalogSkeleton locale="vi" />}>
      <ProductsView
        products={products}
        contactsByProductId={contactsByProductId}
        categoryOptions={categories.map((item) => item.name)}
        categoryAliasMap={categoryAliasMap}
        applicationOptions={applications.map((item) => item.name)}
        productTypeOptions={productTypes.map((item) => item.name)}
      />
    </Suspense>
  );
}
