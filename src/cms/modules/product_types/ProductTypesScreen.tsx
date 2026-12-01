'use client';

import { useState } from 'react';
import { CmsLocaleDataTabs } from '@/cms/components/BilingualTranslationPanel';
import type { ProductTypeModuleData } from '@/features/product-types/types';
import { ProductTypesManager } from './ProductTypesManager';

export function ProductTypesScreen({ data, capabilities }: Readonly<{ data: ProductTypeModuleData; capabilities: {create:boolean;edit:boolean;delete:boolean} }>) {
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Ngôn ngữ dữ liệu loại hình sản phẩm:
        </span>
        <CmsLocaleDataTabs value={locale} onChange={setLocale} />
      </div>
      <ProductTypesManager key={locale} data={data} locale={locale} capabilities={capabilities} />
    </div>
  );
}
