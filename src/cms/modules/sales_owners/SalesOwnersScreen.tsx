'use client';

import { useState } from 'react';
import { CmsLocaleDataTabs } from '@/cms/components/BilingualTranslationPanel';
import type { SalesOwnerModuleData } from '@/features/sales-owners/types';
import { SalesOwnersManager } from './SalesOwnersManager';

export function SalesOwnersScreen({ data, capabilities }: { data: SalesOwnerModuleData; capabilities: { create: boolean; edit: boolean; delete: boolean } }) {
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Ngôn ngữ dữ liệu phụ trách kinh doanh:
        </span>
        <CmsLocaleDataTabs value={locale} onChange={setLocale} />
      </div>
      <SalesOwnersManager key={locale} data={data} locale={locale} capabilities={capabilities} />
    </div>
  );
}
