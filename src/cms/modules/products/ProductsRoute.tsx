import { cookies } from 'next/headers';
import { can } from '@/server/auth/guards';
import { requireCmsPageAccess } from '@/server/auth/page-guards';
import { getCmsProducts } from '@/features/products/server/cms-queries';
import { ProductsScreen } from './ProductsScreen';
import type { ProductLocale } from '@/features/products/types';

export async function ProductsRoute() {
  const principal = await requireCmsPageAccess();
  if (!can(principal, 'products', 'view')) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-sm font-semibold text-amber-800">Bạn không có quyền xem Sản phẩm.</div>;
  }
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('cms_workspace_locale')?.value;
  const activeLocale: ProductLocale = rawLocale === 'en' ? 'en' : 'vi';

  const activeData = await getCmsProducts(activeLocale);
  return <ProductsScreen data={{ vi: activeData, en: activeData }} capabilities={{
    create: can(principal, 'products', 'create'),
    edit: can(principal, 'products', 'edit'),
    delete: can(principal, 'products', 'delete'),
  }} />;
}
