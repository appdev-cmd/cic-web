'use client';

import { useState } from 'react';
import { CmsLocaleDataTabs } from '@/cms/components/BilingualTranslationPanel';
import type { ProductCategoryModuleData } from '@/features/product-categories/types';
import { ProductCategoriesManager } from './ProductCategoriesManager';

type Capabilities = { create: boolean; edit: boolean; delete: boolean };

export function ProductCategoriesScreen({ data, capabilities }: Readonly<{ data: ProductCategoryModuleData; capabilities: Capabilities }>) {
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Ngôn ngữ dữ liệu danh mục sản phẩm:
        </span>
        <CmsLocaleDataTabs value={locale} onChange={setLocale} />
      </div>
      <ProductCategoriesManager key={locale} data={data} locale={locale} capabilities={capabilities} />
    </div>
  );
}
