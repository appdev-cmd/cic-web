import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, Info, X } from 'lucide-react';
import { CicEmbedFormWidget } from '@/shared/components/embed-form/CicEmbedFormWidget';
import { buildEmbedFormFallbackUrl } from '@/shared/embedFormContract';
import { CmsButton } from '../../../../components/ui/CmsButton';

interface CtaEmbedFormPreviewModalProps {
  isOpen: boolean;
  embedFormKey: string;
  initialLocale?: 'vi' | 'en';
  title?: string;
  onClose: () => void;
}

export const CtaEmbedFormPreviewModal: React.FC<CtaEmbedFormPreviewModalProps> = ({
  isOpen,
  embedFormKey,
  initialLocale = 'vi',
  title,
  onClose,
}) => {
  const [previewLocale, setPreviewLocale] = useState<'vi' | 'en'>(initialLocale);

  useEffect(() => {
    if (isOpen) setPreviewLocale(initialLocale);
  }, [isOpen, initialLocale]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !embedFormKey) return null;

  const directUrl = buildEmbedFormFallbackUrl(embedFormKey);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước Form nhúng"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Đóng"
      />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Eye className="h-4 w-4 shrink-0 text-orange-600" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {title?.trim() || 'Xem trước Form nhúng (CIC Form)'}
              </h3>
              <code className="font-mono text-[11px] text-orange-700">{embedFormKey}</code>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setPreviewLocale('vi')}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  previewLocale === 'vi'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setPreviewLocale('en')}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  previewLocale === 'en'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Trên tên miền đã được <code>chat.cic.com.vn</code> cấp phép CORS, toàn bộ biểu mẫu sẽ
              hiển thị trực tiếp bên dưới. Ở môi trường local nếu chỉ hiện nút{' '}
              <strong>Mở form</strong>, hãy nhấn nút mở trực tiếp ở góc dưới để xem đầy đủ.
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <CicEmbedFormWidget embedFormKey={embedFormKey} locale={previewLocale} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <a
            href={directUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-100"
          >
            <span>Mở xem trực tiếp trên chat.cic.com.vn</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <CmsButton variant="secondary" size="sm" onClick={onClose}>
            Đóng
          </CmsButton>
        </div>
      </div>
    </div>
  );
};
