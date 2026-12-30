import { Suspense } from 'react';
import { ProductsCatalogSkeleton } from '@/shared/components/skeletons/ProductsCatalogSkeleton';
import type { Metadata } from 'next';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { ProductsView } from '@/web/components/ProductsView';
import { listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProductApplications } from '@/features/product-applications/server/queries';
import { listPublishedProductCategories } from '@/features/product-categories/server/queries';
import { listPublishedProductTypes } from '@/features/product-types/server/queries';
import { listPublicProductContacts } from '@/features/sales-owners/server/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'products',
    viewKey: 'home',
    locale: 'en',
    fallbackTitle: 'Engineering Software & Technology Solutions',
    fallbackDescription: 'Explore our comprehensive portfolio of licensed structural analysis, BIM, geotechnical software, and specialized engineering technologies.',
    path: BILINGUAL_ROUTE_PAIRS.products.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.products,
  });
}

export default async function EnProductsPage() {
  const [products, categories, applications, productTypes, contactsByProductId] = await Promise.all([
    listPublishedProductsForReference('en'),
    listPublishedProductCategories('en').catch(() => []),
    listPublishedProductApplications('en').catch(() => []),
    listPublishedProductTypes('en').catch(() => []),
    listPublicProductContacts('en').catch(() => ({})),
  ]);

  const categoryAliasMap = Object.fromEntries(
    categories.filter((item) => item.alias).map((item) => [item.alias.toLowerCase(), item.name]),
  );

  return (
    <Suspense fallback={<ProductsCatalogSkeleton locale="en" />}>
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
