import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Eye, Loader2 } from 'lucide-react';
import {
  buildEmbedFormFallbackUrl,
  buildEmbedFormPageHref,
  extractEmbedFormKeyFromInput,
  isValidEmbedFormKey,
} from '@/shared/embedFormContract';
import type { CmsLocale } from '../../../../data/CmsDataSource';
import type { CtaFormData } from '../types';
import { CtaEmbedFormCombobox } from './CtaEmbedFormCombobox';
import { CtaEmbedFormPreviewModal } from './CtaEmbedFormPreviewModal';

interface EmbedUsageMatch {
  id: string;
  code: string;
  adminName: string;
  workspace: 'vi' | 'en';
  status: string;
}

interface CtaEmbedFormFieldsProps {
  ctaId?: string | null;
  formData: CtaFormData;
  setFormData: React.Dispatch<React.SetStateAction<CtaFormData>>;
  workspaceLocale: CmsLocale;
}

const STATUS_BADGE_MAP: Record<string, { label: string; className: string }> = {
  active: { label: 'Đang hoạt động', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  draft: { label: 'Bản nháp', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  inactive: { label: 'Tạm tắt', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  archived: { label: 'Lưu trữ', className: 'bg-slate-100 text-slate-500 border-slate-200' },
};

export const CtaEmbedFormFields: React.FC<CtaEmbedFormFieldsProps> = ({
  ctaId,
  formData,
  setFormData,
  workspaceLocale,
}) => {
  const rawKey = formData.actionConfig.embedFormKey || '';
  const extractedKey = extractEmbedFormKeyFromInput(rawKey);
  const keyIsValid = Boolean(extractedKey) && isValidEmbedFormKey(extractedKey);

  const [usageState, setUsageState] = useState<{
    key: string;
    status: 'idle' | 'loading' | 'ok' | 'error';
    matches: EmbedUsageMatch[];
  }>({ key: '', status: 'idle', matches: [] });
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    if (!keyIsValid) {
      setUsageState({ key: '', status: 'idle', matches: [] });
      return;
    }

    let cancelled = false;
    setUsageState((prev) => ({ key: extractedKey, status: 'loading', matches: prev.matches }));

    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ key: extractedKey });
        if (ctaId) params.set('excludeId', ctaId);
        const res = await fetch(`/api/cms/cta/embed-usage?${params.toString()}`);
        if (!res.ok) {
          if (!cancelled) setUsageState({ key: extractedKey, status: 'error', matches: [] });
          return;
        }
        const json = (await res.json()) as { matches?: EmbedUsageMatch[] };
        if (!cancelled) {
          setUsageState({
            key: extractedKey,
            status: 'ok',
            matches: Array.isArray(json.matches) ? json.matches : [],
          });
        }
      } catch {
        if (!cancelled) setUsageState({ key: extractedKey, status: 'error', matches: [] });
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [extractedKey, keyIsValid, ctaId]);

  const sampleHref = buildEmbedFormPageHref({
    locale: workspaceLocale,
    ctaCode: formData.code.trim() || 'ma-cta',
    entityType: 'news',
    slug: 'slug-bai-viet',
  });

  const handleKeyInputChange = (value: string) => {
    const cleaned = extractEmbedFormKeyFromInput(value);
    setFormData((prev) => ({
      ...prev,
      actionConfig: {
        ...prev.actionConfig,
        embedFormKey: cleaned,
      },
    }));
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Mã Form nhúng (<code>data-cic-form-embed</code>) <span className="text-red-500">*</span>
          </label>
          {keyIsValid && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700 transition-colors hover:bg-orange-100 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Xem trước form</span>
              </button>
              <a
                href={buildEmbedFormFallbackUrl(extractedKey)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <span>Mở trên chat.cic.com.vn</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
        <CtaEmbedFormCombobox value={rawKey} onChange={handleKeyInputChange} />
        <p className="text-[11px] text-slate-500 mt-1.5">
          Chọn lại mã đã dùng ở dropdown, hoặc dán nguyên thẻ <code>&lt;div data-cic-form-embed=&quot;...&quot;&gt;</code> / link <code>chat.cic.com.vn/f/...</code> — hệ thống tự bóc mã và nạp <code>cic-form.js</code> an toàn (3–60 ký tự).
        </p>

        {rawKey && !keyIsValid && (
          <p className="mt-1.5 text-[11px] font-semibold text-red-600">
            Mã form chưa đúng định dạng (chỉ gồm a-z, 0-9, dấu gạch ngang -, dài 3–60 ký tự).
          </p>
        )}

        {keyIsValid && usageState.status === 'loading' && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
            <span>Đang kiểm tra CTA đã dùng mã này...</span>
          </div>
        )}

        {keyIsValid && usageState.status === 'error' && usageState.key === extractedKey && (
          <div
            role="status"
            className="mt-2 flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Chưa kiểm tra được danh sách CTA dùng chung mã <code>{extractedKey}</code>. Vui lòng thử lại.
            </span>
          </div>
        )}

        {keyIsValid && usageState.status === 'ok' && usageState.key === extractedKey && usageState.matches.length === 0 && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              Mã <code>{extractedKey}</code> chưa được dùng ở CTA nào khác.
            </span>
          </div>
        )}

        {keyIsValid && usageState.status === 'ok' && usageState.key === extractedKey && usageState.matches.length > 0 && (
          <div
            role="status"
            className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-2"
          >
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Lưu ý: mã <code>{extractedKey}</code> đang được dùng ở{' '}
                {usageState.matches.length} CTA khác (vẫn có thể lưu nếu bạn chủ ý dùng chung):
              </span>
            </div>
            <ul className="space-y-1.5 pl-6">
              {usageState.matches.map((match) => {
                const badge = STATUS_BADGE_MAP[match.status] ?? {
                  label: match.status,
                  className: 'bg-slate-100 text-slate-600 border-slate-200',
                };
                return (
                  <li
                    key={match.id}
                    className="flex flex-wrap items-center gap-2 text-[11px] text-amber-900"
                  >
                    <span className="font-bold">{match.adminName}</span>
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] border border-amber-200 text-amber-800">
                      {match.code}
                    </code>
                    <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-700">
                      {match.workspace}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Tiêu đề trang Form (tùy chọn)
        </label>
        <input
          type="text"
          maxLength={160}
          value={formData.actionConfig.embedFormTitle || ''}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              actionConfig: {
                ...prev.actionConfig,
                embedFormTitle: e.target.value,
              },
            }))
          }
          placeholder="Để trống sẽ dùng Nội dung hiển thị của CTA"
          className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-xs"
        />
      </div>

      <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={formData.actionConfig.openInNewTab === true}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              actionConfig: {
                ...prev.actionConfig,
                openInNewTab: e.target.checked,
              },
            }))
          }
          className="rounded text-orange-600 focus:ring-orange-500"
        />
        Mở trang form ở tab mới (<code>_blank</code>)
      </label>

      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <ExternalLink className="h-3.5 w-3.5 text-orange-600" />
          <span>URL tự động sinh theo bài viết đang gắn</span>
        </div>
        <code className="block break-all font-mono text-[11px] text-orange-700">
          {sampleHref}
        </code>
        <p className="text-[10px] text-slate-500">
          Hỗ trợ tự động cho: Tin tức (<code>news</code>), Sự kiện (<code>events</code>), Dịch vụ (
          <code>services</code>), Sản phẩm (<code>products</code>), Dự án (<code>projects</code>).
        </p>
      </div>

      <CtaEmbedFormPreviewModal
        isOpen={isPreviewOpen}
        embedFormKey={extractedKey}
        initialLocale={workspaceLocale}
        title={formData.actionConfig.embedFormTitle || formData.displayText}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
};
