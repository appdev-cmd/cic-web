'use client';

import React from 'react';
import type { IntegrationSource } from '@/features/system-settings/domain/integrations';

interface IntegrationStatusBadgeProps {
  source: IntegrationSource;
  hasDbOverride?: boolean;
}

export const IntegrationStatusBadge: React.FC<IntegrationStatusBadgeProps> = ({ source }) => {
  if (source === 'cms') {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
        Đang dùng CMS
      </span>
    );
  }

  if (source === 'env') {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
        Đang dùng ENV
      </span>
    );
  }

  if (source === 'default') {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        Mặc định
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
      Chưa cấu hình
    </span>
  );
};
