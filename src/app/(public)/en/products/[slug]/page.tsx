import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ProductDetailSkeleton } from '@/shared/components/skeletons/ProductDetailSkeleton';
import { getPublishedProductBySlugForReference, listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProductApplications } from '@/features/product-applications/server/queries';
import { listPublishedProductCategories } from '@/features/product-categories/server/queries';
import { listPublishedProductTypes } from '@/features/product-types/server/queries';
import { listPublicProductContacts } from '@/features/sales-owners/server/queries';
import { BreadcrumbJsonLd, ProductJsonLd } from '@/features/seo/components';
import { isProductDownloadAuthorized } from '@/server/forms/thankYouGate';
import { normalizeExternalProductUrl } from '@/shared/lib/productExternalLink';
import { ProductsView } from '@/web/components/ProductsView';

export const dynamic = 'force-dynamic';

import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { detailMetadata } from '@/lib/seo/detailMetadata';
import { resolveDetailTemplateSeo } from '@/lib/seo/functionSeoMetadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const product = await getPublishedProductBySlugForReference(slug, 'en');
  if (!product) notFound();
  const canonicalSlug = product.slug || slug;
  const resolved = await resolveDetailTemplateSeo({
    moduleKey: 'products',
    viewKey: 'product',
    templateKey: 'detail',
    locale: 'en',
    itemSeoTitle: product.seoTitle && product.seoTitle.trim() !== product.name.trim() ? product.seoTitle : undefined,
    itemSeoDescription: product.seoDescription,
    fallbackTitle: product.name,
    fallbackDescription: product.description,
    tokens: {
      itemName: product.name,
      categoryName: product.categories?.[0],
      brandName: product.brand,
      applicationName: product.applications?.[0],
      productTypeName: product.productType,
    },
  });
  return {
    ...detailMetadata(
      cleanSeoTitle(resolved.title),
      resolved.description,
      `/en/products/${canonicalSlug}`,
      {
        locale: 'en',
        image: product.img,
        imageAlt: product.name,
        noIndex: resolved.noIndex,
        alternatePaths: {
          vi: `/products/${canonicalSlug}`,
          en: `/en/products/${canonicalSlug}`,
        },
      },
    ),
    ...(resolved.keywords ? { keywords: resolved.keywords } : {}),
  };
}

export default async function EnProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const product = await getPublishedProductBySlugForReference(slug, 'en');

  if (!product) notFound();
  const externalUrl = normalizeExternalProductUrl(product.landingPage);
  if (externalUrl) {
    permanentRedirect(externalUrl);
  }
  const canonicalSlug = product.slug || slug;

  return (
    <Suspense fallback={<ProductDetailSkeleton locale="en" />}>
      <EnProductDetailContent product={product} canonicalSlug={canonicalSlug} />
    </Suspense>
  );
}

async function EnProductDetailContent({
  product,
  canonicalSlug,
}: {
  product: NonNullable<Awaited<ReturnType<typeof getPublishedProductBySlugForReference>>>;
  canonicalSlug: string;
}) {
  const [products, categories, applications, productTypes, contactsByProductId, downloadAuthorized] = await Promise.all([
    listPublishedProductsForReference('en'),
    listPublishedProductCategories('en').catch(() => []),
    listPublishedProductApplications('en').catch(() => []),
    listPublishedProductTypes('en').catch(() => []),
    listPublicProductContacts('en').catch(() => ({})),
    isProductDownloadAuthorized(product.id),
  ]);

  return (
    <>
      <ProductJsonLd
        name={product.name}
        description={product.description}
        image={product.img}
        brand={product.brand}
        price={product.price}
        url={`/en/products/${canonicalSlug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Products', url: '/en/products' },
          { name: product.name },
        ]}
      />
      <ProductsView
        products={products}
        previewProduct={product}
        initialDownloadUnlocked={downloadAuthorized}
        contactsByProductId={contactsByProductId}
        categoryOptions={categories.map((item) => item.name)}
        applicationOptions={applications.map((item) => item.name)}
        productTypeOptions={productTypes.map((item) => item.name)}
      />
    </>
  );
}
