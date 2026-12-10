'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, Languages, Save, Send, Sparkles } from 'lucide-react';
import { CmsButton } from '../../components/ui/CmsButton';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { RichTextEditor } from '../static_pages/RichTextEditor';
import { EmailVariablePalette } from './EmailVariablePalette';
import { EmailTemplatePreviewModal } from './EmailTemplatePreviewModal';
import { translateFieldsAction } from '@/features/ai-operator/server/shared-actions';
import {
  DOWNLOAD_VARIABLES,
  EmailAudience,
  EmailEvent,
  EmailTemplate,
  EmailTemplateStatus,
  EmailWorkspace,
  EMAIL_EVENTS,
  INTERNAL_VARIABLES,
  VARIABLE_GROUPS,
} from './types';

export interface EmailTemplateDraftSeed {
  workspace: EmailWorkspace;
  name: string;
  event: EmailEvent | string;
  audience: EmailAudience;
  subject: string;
  content: string;
  sourceLocale?: EmailWorkspace;
}

interface Props {
  templateToEdit: EmailTemplate | null;
  draftSeed?: EmailTemplateDraftSeed | null;
  workspaceLocale: EmailWorkspace;
  onSave: (data: Partial<EmailTemplate> & { publishNow?: boolean }) => Promise<boolean | void> | void;
  onCancel: () => void;
}

export const EmailTemplatesFormView: React.FC<Props> = ({
  templateToEdit,
  draftSeed,
  workspaceLocale,
  onSave,
  onCancel,
}) => {
  const { showToast } = useCmsToast();
  const [workspace, setWorkspace] = useState<EmailWorkspace>(
    templateToEdit?.workspace ?? draftSeed?.workspace ?? workspaceLocale
  );
  const [name, setName] = useState(templateToEdit?.name ?? draftSeed?.name ?? '');
  const [event, setEvent] = useState<EmailEvent | string>(
    templateToEdit?.event ?? draftSeed?.event ?? 'product_contact'
  );
  const [audience, setAudience] = useState<EmailAudience>(
    templateToEdit?.audience ?? draftSeed?.audience ?? 'customer'
  );
  const [subject, setSubject] = useState(templateToEdit?.subject ?? draftSeed?.subject ?? '');
  const [content, setContent] = useState(templateToEdit?.content ?? draftSeed?.content ?? '');
  const [status, setStatus] = useState<EmailTemplateStatus>(
    templateToEdit?.status === 'active' ? 'active' : 'draft'
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<'draft' | 'publish' | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const isSubmitting = submittingAction !== null;

  const tokens = useMemo(() => {
    const base = VARIABLE_GROUPS.flatMap((group) => group.tokens);
    if (audience === 'internal') base.push(...INTERNAL_VARIABLES);
    if (event === 'product_download' && audience === 'customer') base.push(...DOWNLOAD_VARIABLES);
    return [...new Set(base)];
  }, [audience, event]);

  const insertToken = (token: string) => {
    setContent((current) => {
      if (!current || !current.trim()) return `<p>${token}</p>`;
      if (current.endsWith('</p>')) {
        return current.replace(/<\/p>$/, ` ${token}</p>`);
      }
      return `${current} ${token}`;
    });
  };

  const handleAutoTranslate = async () => {
    const fieldsToTranslate: Record<string, string> = {};
    if (name.trim()) fieldsToTranslate.name = name.trim();
    if (subject.trim()) fieldsToTranslate.subject = subject.trim();
    if (content.trim()) fieldsToTranslate.content = content.trim();

    if (Object.keys(fieldsToTranslate).length === 0) {
      showToast('Vui lòng nhập tên, tiêu đề hoặc nội dung mẫu trước khi dịch tự động.', 'info');
      return;
    }

    setIsTranslating(true);
    try {
      const targetLang = workspace === 'en' ? 'en' : 'vi';
      const res = await translateFieldsAction({
        fields: fieldsToTranslate,
        targetLang,
      });
      const translated = res.translations || {};
      if (translated.name?.trim()) setName(translated.name.trim());
      if (translated.subject?.trim()) setSubject(translated.subject.trim());
      if (translated.content?.trim()) setContent(translated.content.trim());
      showToast(
        targetLang === 'en'
          ? 'Đã dịch tự động mẫu email sang Tiếng Anh (giữ nguyên biến {{...}})!'
          : 'Đã dịch tự động mẫu email sang Tiếng Việt (giữ nguyên biến {{...}})!',
        'success'
      );
    } catch {
      showToast('Không thể dịch tự động lúc này. Bạn vẫn có thể chỉnh sửa thủ công.', 'error');
    } finally {
      setIsTranslating(false);
    }
  };

  const validate = (): boolean => {
    const nextErrors: string[] = [];
    if (!name.trim()) nextErrors.push('Vui lòng nhập tên mẫu email.');
    if (!subject.trim()) nextErrors.push('Vui lòng nhập tiêu đề email.');
    if (!content.trim()) nextErrors.push('Vui lòng nhập nội dung email.');

    const rawTokens = `${subject} ${content}`.match(/\{\{[^}]+\}\}/g) ?? [];
    const invalid = rawTokens.filter((token) => !tokens.includes(token));
    if (invalid.length) {
      nextErrors.push(`Biến không hợp lệ: ${[...new Set(invalid)].join(', ')}.`);
    }

    setErrors(nextErrors);
    if (nextErrors.length) {
      showToast(nextErrors[0], 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    return true;
  };

  const handleSaveDraft = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validate()) return;
    setSubmitError(null);
    try {
      setSubmittingAction('draft');
      await onSave({
        name: name.trim(),
        event,
        audience,
        subject: subject.trim(),
        content: content.trim(),
        status: 'draft',
        publishNow: false,
        workspace,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể lưu bản nháp. Vui lòng thử lại.';
      setSubmitError(message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmittingAction(null);
    }
  };

  const handlePublish = async () => {
    if (!validate()) return;
    setSubmitError(null);
    try {
      setSubmittingAction('publish');
      await onSave({
        name: name.trim(),
        event,
        audience,
        subject: subject.trim(),
        content: content.trim(),
        status: 'active',
        publishNow: true,
        workspace,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể xuất bản mẫu email. Vui lòng thử lại.';
      setSubmitError(message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      {/* 1. STICKY HEADER ACTION BAR */}
      <header className="cms-sticky-action flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white cursor-pointer"
            title="Quay lại danh sách"
            aria-label="Quay lại danh sách"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-black text-slate-900 dark:text-white">
                {templateToEdit
                  ? 'Chỉnh sửa mẫu email'
                  : draftSeed
                  ? `Tạo bản dịch ${workspace === 'en' ? 'Tiếng Anh (EN)' : 'Tiếng Việt (VI)'}`
                  : 'Thêm mới mẫu email'}
              </h1>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  workspace === 'en'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                    : 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                }`}
              >
                {workspace === 'en' ? '🇬🇧 Tiếng Anh (EN)' : '🇻🇳 Tiếng Việt (VI)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void handleAutoTranslate()}
            disabled={isSubmitting || isTranslating}
            loading={isTranslating}
            loadingText="Đang dịch..."
            leadingIcon={<Sparkles />}
            title={
              workspace === 'en'
                ? 'Dịch nội dung hiện tại sang Tiếng Anh bằng AI'
                : 'Dịch nội dung hiện tại sang Tiếng Việt bằng AI'
            }
          >
            {workspace === 'en' ? 'Dịch AI sang EN' : 'Dịch AI sang VI'}
          </CmsButton>
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setPreviewOpen(true)}
            disabled={isSubmitting}
            leadingIcon={<Eye />}
          >
            Xem trước
          </CmsButton>
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void handleSaveDraft()}
            disabled={isSubmitting}
            loading={submittingAction === 'draft'}
            loadingText="Đang lưu..."
            leadingIcon={<Save />}
          >
            Lưu nháp
          </CmsButton>
          <CmsButton
            type="button"
            size="sm"
            variant="primary"
            onClick={() => void handlePublish()}
            disabled={isSubmitting}
            loading={submittingAction === 'publish'}
            loadingText="Đang xuất bản..."
            leadingIcon={<Send />}
          >
            Xuất bản
          </CmsButton>
        </div>
      </header>

      {/* Errors Alert */}
      {(errors.length > 0 || submitError) && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 shadow-sm dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 animate-in fade-in slide-in-from-top-2"
        >
          <AlertCircle className="size-4.5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <div className="space-y-1">
            {submitError && <p className="font-bold text-red-800 dark:text-red-200">{submitError}</p>}
            {errors.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 font-medium">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 2. FORM BODY */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Main Content Area */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {!templateToEdit && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Languages className="size-4 text-orange-600" />
                <span>Ngôn ngữ gửi của mẫu email</span>
              </div>
              <div role="tablist" aria-label="Chọn ngôn ngữ mẫu email" className="flex items-center gap-1.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspace === 'vi'}
                  onClick={() => setWorkspace('vi')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    workspace === 'vi'
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  🇻🇳 Tiếng Việt (VI)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspace === 'en'}
                  onClick={() => setWorkspace('en')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    workspace === 'en'
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  🇬🇧 Tiếng Anh (EN)
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tên mẫu email <span className="text-red-500">*</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  workspace === 'en'
                    ? 'E.g. Quotation Request (Customer)...'
                    : 'VD: Xác nhận đơn hàng, Báo giá sản phẩm...'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-900 outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Trạng thái
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EmailTemplateStatus)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-900 outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="draft">Bản nháp</option>
                <option value="active">Đã xuất bản</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Sự kiện kích hoạt {templateToEdit?.isSystem && <span className="text-slate-400 font-normal">(Cố định cho mẫu hệ thống)</span>}
              <select
                value={event}
                disabled={Boolean(templateToEdit?.isSystem)}
                onChange={(e) => setEvent(e.target.value as EmailEvent)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-900 outline-none transition-colors focus:border-orange-500 disabled:opacity-75 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {EMAIL_EVENTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label} ({item.labelEn})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Đối tượng nhận email
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as EmailAudience)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-900 outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="customer">Khách hàng</option>
                <option value="internal">Nội bộ (Nhân viên/Admin)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            Tiêu đề email (Subject) <span className="text-red-500">*</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                workspace === 'en'
                  ? 'E.g. [CIC] Quotation request — {{request.reference}}'
                  : 'VD: [CIC] Xác nhận đơn hàng #{{order.code}} thành công'
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-900 outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nội dung email <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Hỗ trợ RichText và nút <strong>Source</strong> để biên tập HTML trực tiếp
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <RichTextEditor
                value={content}
                onChange={(val) => setContent(val)}
                minHeight="520px"
              />
            </div>
          </div>
        </section>

        {/* Sidebar: Variable Token Palette */}
        <EmailVariablePalette
          audience={audience}
          event={event}
          onInsertToken={insertToken}
        />
      </div>

      {/* 3. MODAL XEM TRƯỚC VĂN BẢN VỚI DỮ LIỆU MẪU */}
      <EmailTemplatePreviewModal
        open={previewOpen}
        subject={subject}
        content={content}
        workspace={workspace}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
};
