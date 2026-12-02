'use client';

import React, { useMemo } from 'react';
import {
  DOWNLOAD_VARIABLES,
  EmailAudience,
  EmailEvent,
  INTERNAL_VARIABLES,
  VARIABLE_GROUPS,
  VARIABLE_LABELS,
} from './types';

interface VariableGroupSection {
  label: string;
  tokens: string[];
}

interface EmailVariablePaletteProps {
  audience: EmailAudience;
  event: EmailEvent | string;
  onInsertToken: (token: string) => void;
}

export const EmailVariablePalette: React.FC<EmailVariablePaletteProps> = ({
  audience,
  event,
  onInsertToken,
}) => {
  const groups = useMemo<VariableGroupSection[]>(() => {
    const sections: VariableGroupSection[] = VARIABLE_GROUPS.map((group) => ({
      label: group.label,
      tokens: [...group.tokens],
    }));

    if (audience === 'internal') {
      sections.push({
        label: 'Thông tin nội bộ',
        tokens: [...INTERNAL_VARIABLES],
      });
    }

    if (event === 'product_download' && audience === 'customer') {
      sections.push({
        label: 'Tải tài liệu',
        tokens: [...DOWNLOAD_VARIABLES],
      });
    }

    return sections;
  }, [audience, event]);

  return (
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:sticky xl:top-[calc(var(--cms-header-height,3.75rem)+5.25rem)] xl:z-10">
      <div className="border-b border-slate-100 pb-2.5 dark:border-slate-800">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Danh sách biến nội dung
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Bấm vào nhãn bên dưới để tự động chèn mã biến vào nội dung email.
        </p>
      </div>

      <div className="mt-3 max-h-[calc(100vh-23.5rem)] min-h-[200px] space-y-3.5 overflow-y-auto pr-1">
        {groups.map((group) => (
          <div key={group.label} className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.label}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {group.tokens.map((token) => {
                const label = VARIABLE_LABELS[token] ?? token;
                return (
                  <button
                    key={token}
                    type="button"
                    onClick={() => onInsertToken(token)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-orange-400 hover:bg-orange-50 hover:text-orange-700 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-orange-500 dark:hover:bg-orange-950/30 dark:hover:text-orange-300"
                    title={`Chèn mã biến ${token}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};
