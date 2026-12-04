'use client';

import { useEffect, useState } from 'react';
import { CmsLocaleDataTabs } from '@/cms/components/BilingualTranslationPanel';
import type { NewsCategoryItem, NewsCategoryLocale, NewsCategoryModuleData } from '@/features/news-categories/types';
import { NewsCategoriesManager } from './NewsCategoriesManager';

export type NewsCategoryCapabilities = { create: boolean; edit: boolean; delete: boolean };

export function NewsCategoriesScreen({ data, capabilities }: Readonly<{ data: NewsCategoryModuleData; capabilities: NewsCategoryCapabilities }>) {
  const [locale, setLocale] = useState<NewsCategoryLocale>('vi');
  const [moduleData, setModuleData] = useState<NewsCategoryModuleData>(data);

  useEffect(() => {
    setModuleData(data);
  }, [data]);

  const handleItemsSynced = (targetLocale: NewsCategoryLocale, nextItems: NewsCategoryItem[]) => {
    setModuleData((prev) => ({
      ...prev,
      [targetLocale]: nextItems,
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Ngôn ngữ dữ liệu danh mục tin tức:
        </span>
        <CmsLocaleDataTabs value={locale} onChange={setLocale} />
      </div>
      <NewsCategoriesManager
        key={locale}
        items={moduleData[locale]}
        locale={locale}
        capabilities={capabilities}
        onItemsSynced={handleItemsSynced}
      />
    </div>
  );
}
