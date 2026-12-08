import React from 'react';
import { X } from 'lucide-react';
import { EmailTemplate, renderEmailSample } from '../../../../email_templates/types';
import { CmsButton } from '../../../../../components/ui/CmsButton';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';

interface FormEmailPreviewModalProps {
  previewEmailTemplate: EmailTemplate | undefined;
  adminEmails: string[];
  onClose: () => void;
}

export const FormEmailPreviewModal: React.FC<FormEmailPreviewModalProps> = ({
  previewEmailTemplate,
  adminEmails,
  onClose,
}) => {
  if (!previewEmailTemplate) return null;

  const workspace = previewEmailTemplate.workspace ?? 'vi';
  const renderedSubject = renderEmailSample(previewEmailTemplate.subject, workspace);
  const renderedContent = renderEmailSample(previewEmailTemplate.content, workspace);
  const isHtml = /<[a-z][\s\S]*>/i.test(renderedContent);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-email-preview-title"
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-orange-600">Xem trước bằng dữ liệu mẫu</p>
            <h2 id="form-email-preview-title" className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              {renderedSubject}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tới:{' '}
              {previewEmailTemplate.audience === 'internal'
                ? adminEmails.join(', ') || 'Chưa nhập email quản trị'
                : 'Email người điền biểu mẫu (dữ liệu mẫu)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Đóng xem trước email"
          >
            <X className="size-4" />
          </button>
        </div>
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
        <div className="flex justify-end border-t border-slate-200 p-4 dark:border-slate-800">
          <CmsButton type="button" variant="secondary" onClick={onClose}>
            Đóng xem trước
          </CmsButton>
        </div>
      </div>
    </div>
  );
};
