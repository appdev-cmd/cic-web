'use client';

import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import type { getCmsProducts } from '@/features/products/server/cms-queries';
import { ProductsManager } from './ProductsManager';

type ProductData = Awaited<ReturnType<typeof getCmsProducts>>;

export function ProductsScreen({ data, capabilities }: Readonly<{
  data: Partial<Record<'vi' | 'en', ProductData>>;
  capabilities: { create: boolean; edit: boolean; delete: boolean };
}>) {
  const locale = useCmsWorkspaceLocale();
  const current = data[locale] ?? data.vi ?? data.en!;
  return <ProductsManager key={locale} workspaceLocale={locale} data={current} capabilities={capabilities} />;
}
