'use client';

import React from 'react';
import { FileText, X } from 'lucide-react';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import type { EmailTemplate } from './types';
import type { EmailUsageItem } from '@/features/email-templates/types';

interface EmailTemplateUsageModalProps {
  template: EmailTemplate | null;
  usages: EmailUsageItem[];
  loading: boolean;
  onClose: () => void;
}

export const EmailTemplateUsageModal: React.FC<EmailTemplateUsageModalProps> = ({
  template,
  usages,
  loading,
  onClose,
}) => {
  if (!template) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-usage-title"
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold text-orange-600">Nơi sử dụng</p>
            <h2 id="email-usage-title" className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              {template.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Biểu mẫu / Nút CTA đang cấu hình liên kết với mẫu email này
            </p>
          </div>
          <CmsIconButton
            aria-label="Đóng nơi sử dụng"
            icon={<X />}
            onClick={onClose}
          />
        </header>

        <div className="space-y-3 p-5">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Đang tra cứu nơi sử dụng...</div>
          ) : usages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Mẫu email này chưa được liên kết trực tiếp trong Biểu mẫu hoặc CTA nào.
            </div>
          ) : (
            usages.map((u) => (
              <article
                key={`${u.type}-${u.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-950/40">
                    <FileText className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{u.name}</h3>
                    <p className="text-xs text-slate-500">
                      {u.type === 'form' ? 'Biểu mẫu tương tác' : 'Nút kêu gọi hành động (CTA)'}
                    </p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <footer className="flex justify-end border-t border-slate-100 p-4 dark:border-slate-800">
          <CmsButton size="sm" variant="secondary" onClick={onClose}>
            Đóng
          </CmsButton>
        </footer>
      </div>
    </div>
  );
};
