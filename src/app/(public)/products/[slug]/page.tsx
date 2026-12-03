import { notFound, permanentRedirect } from 'next/navigation';

import { getPublishedProductBySlugForReference, listPublishedProductsForReference } from '@/features/products/server/queries';
import { listPublishedProductApplications } from '@/features/product-applications/server/queries';
import { listPublishedProductCategories } from '@/features/product-categories/server/queries';
import { listPublishedProductTypes } from '@/features/product-types/server/queries';
import { listPublicProductContacts } from '@/features/sales-owners/server/queries';
import { BreadcrumbJsonLd, ProductJsonLd } from '@/features/seo/components';
import { ProductsView } from '@/web/components/ProductsView';

export const dynamic = 'force-dynamic';

import { cleanSeoTitle } from '@/lib/seo/siteUrl';
import { detailMetadata } from '@/lib/seo/detailMetadata';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  let product = await getPublishedProductBySlugForReference(slug);
  if (!product && /-p\d+$/i.test(slug)) {
    product = await getPublishedProductBySlugForReference(slug.replace(/-p\d+$/i, ''));
  }
  if (!product) return {};
  const canonicalSlug = product.slug || slug;
  return detailMetadata(
    cleanSeoTitle(product.seoTitle || product.name),
    product.seoDescription || product.description,
    `/products/${canonicalSlug}`,
    {
      locale: 'vi',
      image: product.img,
      imageAlt: product.name,
      alternatePaths: {
        vi: `/products/${canonicalSlug}`,
        en: `/en/products/${canonicalSlug}`,
      },
    },
  );
}

export default async function ProductPage({ params }: ProductPageProps) {
  const rawSlug = (await params).slug;
  const slug = decodeURIComponent(rawSlug);
  const [initialProduct, products, categories, applications, productTypes, contactsByProductId] = await Promise.all([
    getPublishedProductBySlugForReference(slug),
    listPublishedProductsForReference(),
    listPublishedProductCategories('vi'),
    listPublishedProductApplications('vi'),
    listPublishedProductTypes('vi'),
    listPublicProductContacts('vi'),
  ]);
  let product = initialProduct;

  if (!product && /-p\d+$/i.test(slug)) {
    const cleanSlug = slug.replace(/-p\d+$/i, '');
    product = await getPublishedProductBySlugForReference(cleanSlug);
    if (product) {
      permanentRedirect(`/products/${product.slug || cleanSlug}`);
    }
  }

  if (!product) notFound();
  const canonicalSlug = product.slug || slug;
  return (
    <>
      <ProductJsonLd
        name={product.name}
        description={product.description}
        image={product.img}
        brand={product.brand}
        price={product.price}
        url={`/products/${canonicalSlug}`}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Trang chủ', url: '/' },
          { name: 'Sản phẩm', url: '/products' },
          { name: product.name },
        ]}
      />
      <ProductsView products={products} previewProduct={product} contactsByProductId={contactsByProductId} categoryOptions={categories.map((item) => item.name)} applicationOptions={applications.map((item) => item.name)} productTypeOptions={productTypes.map((item) => item.name)} />
    </>
  );
}
