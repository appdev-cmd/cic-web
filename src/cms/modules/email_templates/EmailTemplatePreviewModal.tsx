'use client';

import React from 'react';
import { X } from 'lucide-react';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { EmailWorkspace, renderEmailSample } from './types';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';

interface EmailTemplatePreviewModalProps {
  open: boolean;
  subject: string;
  content: string;
  workspace: EmailWorkspace;
  onClose: () => void;
}

export const EmailTemplatePreviewModal: React.FC<EmailTemplatePreviewModalProps> = ({
  open,
  subject,
  content,
  workspace,
  onClose,
}) => {
  if (!open) return null;

  const renderedSubject = renderEmailSample(subject, workspace) || 'Chưa có tiêu đề';
  const renderedContent = renderEmailSample(content, workspace);
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-preview-modal-title"
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
                Xem trước với dữ liệu mẫu
              </p>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  workspace === 'en'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                    : 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                }`}
              >
                {workspace === 'en' ? '🇬🇧 Tiếng Anh (EN)' : '🇻🇳 Tiếng Việt (VI)'}
              </span>
            </div>
            <h2
              id="email-preview-modal-title"
              className="mt-1 text-base font-bold text-slate-900 dark:text-white"
            >
              {renderedSubject}
            </h2>
          </div>
          <CmsIconButton
            aria-label="Đóng xem trước"
            icon={<X />}
            onClick={onClose}
          />
        </header>

        <div className="p-6 text-sm leading-7 text-slate-700 dark:text-slate-300">
          {isHtml ? (
            <div
              className="prose prose-sm max-w-none overflow-x-auto dark:prose-invert [&_img]:h-auto [&_img]:max-w-full [&_table]:w-full"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(renderedContent) }}
            />
          ) : (
            <div className="whitespace-pre-wrap font-sans">
              {renderedContent || 'Chưa có nội dung'}
            </div>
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
