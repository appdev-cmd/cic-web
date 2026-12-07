import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  FileText,
  Save,
  Send,
  Users,
} from 'lucide-react';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { CmsConfirmModal } from '@/shared/ui/cms';
import { CmsAutoFillBanner } from '@/cms/components/ui/CmsAutoFillBanner';
import { BilingualTranslationPanel } from '@/cms/components/BilingualTranslationPanel';
import type { CmsMediaPickerItem } from '../../data/MediaPickerDataSource';
import { RichTextEditor } from '../static_pages/RichTextEditor';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import type { NewsArticle } from '../news/types';
import type { EventItem, RelatedProductItem } from './types';
import type { CmsLocale } from '../../data/CmsDataSource';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { parseVietnamTimestampMs } from '@/shared/lib/vietnam-time';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import {
  generateSeoAction,
  generateSummaryAction,
  extractTagsAction,
  generateOutlineAction,
  suggestRelatedProductsForNewsAction,
  suggestRelatedNewsAction,
  suggestRelatedEventsAction,
  generateEventThemeAction,
} from '@/features/ai-operator/server/shared-actions';
import {
  buildEventPayload,
  createInitialEventFormValues,
  slugifyEventAlias,
  type EventAutoFillUndoSnapshot,
  type EventFormValues,
} from './form/eventFormState';
import { EventCoreInfoSection } from './form/EventCoreInfoSection';
import { EventRelatedContentSection } from './form/EventRelatedContentSection';
import { EventFormSidebar } from './form/EventFormSidebar';

interface EventsFormViewProps {
  eventToEdit: EventItem | null;
  locale?: CmsLocale;
  relatedEvents: EventItem[];
  relatedArticles: NewsArticle[];
  relatedProducts: RelatedProductItem[];
  mediaImages: CmsMediaPickerItem[];
  featuredCount: number;
  onSave: (data: Partial<EventItem>) => Promise<void> | void;
  onOpenPreview: (data: EventItem) => void;
  onCancel: () => void;
  onMessage?: (message: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenFeaturedModal?: () => void;
}

export const EventsFormView: React.FC<EventsFormViewProps> = ({
  eventToEdit,
  locale = 'vi',
  relatedEvents,
  relatedArticles,
  relatedProducts,
  mediaImages,
  featuredCount,
  onSave,
  onOpenPreview,
  onCancel,
  onMessage,
  onOpenFeaturedModal,
}) => {
  const published = eventToEdit?.published ?? false;

  const [form, setForm] = useState<EventFormValues>(() =>
    createInitialEventFormValues(eventToEdit)
  );
  const [manualAlias, setManualAlias] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [submittingType, setSubmittingType] = useState<'draft' | 'publish' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingAgendaHtml, setPendingAgendaHtml] = useState<string | null>(null);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<EventAutoFillUndoSnapshot | null>(null);

  const isSubmitting = submittingType !== null;

  const updateField = useCallback(
    <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const patchFields = useCallback((patch: Partial<EventFormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    if (!manualAlias) {
      setForm((prev) => ({ ...prev, alias: slugifyEventAlias(prev.title) }));
    }
  }, [form.title, manualAlias]);

  const isAnchorsReady = Boolean(form.title.trim() && form.timeEvent && form.endTime);

  const handleSmartAutoFill = async () => {
    if (!isAnchorsReady) {
      setSubmitError(
        'Vui lòng nhập Tiêu đề, Thời gian bắt đầu và kết thúc trước khi kích hoạt Tự động điền.'
      );
      return;
    }

    setSubmitError(null);
    setIsAutoFilling(true);

    try {
      setUndoSnapshot({
        chuDe: form.chuDe,
        alias: form.alias,
        summary: form.summary,
        tagsText: form.tagsText,
        seoTitle: form.seoTitle,
        seoKeyword: form.seoKeyword,
        seoDescription: form.seoDescription,
        productsRelated: [...form.productsRelated],
        newsRelated: [...form.newsRelated],
        eventRelated: [...form.eventRelated],
      });

      const contentContext = form.content.trim()
        ? form.content
        : `Sự kiện: ${form.title}. Địa điểm: ${form.place || 'Trực tuyến'}. Thời gian: ${form.timeEvent} đến ${form.endTime}.`;

      const [themeRes, summaryRes, tagsRes, seoRes, relProdsRes, relNewsRes, relEventsRes] =
        await Promise.all([
          !form.chuDe.trim()
            ? generateEventThemeAction({ title: form.title }).catch(() => ({ chuDe: '' }))
            : Promise.resolve({ chuDe: '' }),
          !form.summary.trim()
            ? generateSummaryAction({
                title: form.title,
                categoryName: 'Hội thảo & Sự kiện',
                content: contentContext,
                maxLength: 220,
              }).catch(() => ({ summary: '' }))
            : Promise.resolve({ summary: '' }),
          !form.tagsText.trim()
            ? extractTagsAction({
                title: form.title,
                content: contentContext,
                count: 6,
              }).catch(() => ({ tags: [] }))
            : Promise.resolve({ tags: [] }),
          !form.seoTitle.trim() || !form.seoDescription.trim()
            ? generateSeoAction({
                title: form.title,
                categoryName: 'Sự kiện CIC',
                content: contentContext,
                moduleType: 'event',
              }).catch(() => ({ seo_title: '', seo_description: '', seo_keyword: '' }))
            : Promise.resolve({ seo_title: '', seo_description: '', seo_keyword: '' }),
          form.productsRelated.length === 0 && relatedProducts.length > 0
            ? suggestRelatedProductsForNewsAction({
                title: form.title,
                categoryName: 'Hội thảo',
                content: contentContext,
                candidateProducts: relatedProducts.map((p) => ({ id: p.id, name: p.name })),
              }).catch(() => ({ selectedProductIds: [] }))
            : Promise.resolve({ selectedProductIds: [] }),
          form.newsRelated.length === 0 && relatedArticles.length > 0
            ? suggestRelatedNewsAction({
                title: form.title,
                categoryName: 'Sự kiện',
                summary: form.summary,
                content: contentContext,
                candidateArticles: relatedArticles.map((a) => ({ id: a.id, title: a.title })),
                currentArticleId: null,
              }).catch(() => ({ selectedNewsIds: [] }))
            : Promise.resolve({ selectedNewsIds: [] }),
          form.eventRelated.length === 0 && relatedEvents.length > 0
            ? suggestRelatedEventsAction({
                title: form.title,
                summary: form.summary,
                content: contentContext,
                candidateEvents: relatedEvents
                  .filter((e) => e.id !== eventToEdit?.id)
                  .map((e) => ({ id: e.id, title: e.title })),
                currentEventId: eventToEdit?.id,
              }).catch(() => ({ selectedEventIds: [] }))
            : Promise.resolve({ selectedEventIds: [] }),
        ]);

      setForm((prev) => ({
        ...prev,
        alias: !prev.alias.trim() && !manualAlias ? slugifyEventAlias(prev.title) : prev.alias,
        chuDe: themeRes.chuDe || prev.chuDe,
        summary: summaryRes.summary || prev.summary,
        tagsText: tagsRes.tags.length > 0 ? tagsRes.tags.join(', ') : prev.tagsText,
        seoTitle: seoRes.seo_title || prev.seoTitle,
        seoDescription: seoRes.seo_description || prev.seoDescription,
        seoKeyword: seoRes.seo_keyword || prev.seoKeyword,
        productsRelated:
          relProdsRes.selectedProductIds?.length > 0
            ? Array.from(new Set([...prev.productsRelated, ...relProdsRes.selectedProductIds]))
            : prev.productsRelated,
        newsRelated:
          relNewsRes.selectedNewsIds?.length > 0
            ? Array.from(new Set([...prev.newsRelated, ...relNewsRes.selectedNewsIds]))
            : prev.newsRelated,
        eventRelated:
          relEventsRes.selectedEventIds?.length > 0
            ? Array.from(new Set([...prev.eventRelated, ...relEventsRes.selectedEventIds]))
            : prev.eventRelated,
      }));

      onMessage?.(
        'Đã tự động điền Chủ đề, Tóm tắt, Bộ 3 SEO, Tags và Gợi ý liên quan!',
        'success'
      );
    } catch (err) {
      setSubmitError(sanitizeCmsErrorMessage(err, 'Lỗi khi kích hoạt Tự động điền'));
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleUndoAutoFill = () => {
    if (!undoSnapshot) return;
    patchFields(undoSnapshot);
    setUndoSnapshot(null);
    onMessage?.('Đã hoàn tác các trường về trạng thái ban đầu.', 'info');
  };

  const save = async (nextPublished: boolean) => {
    setSubmitError(null);
    if (!form.title.trim() || !form.timeEvent || !form.endTime || !form.content.trim()) {
      const msg =
        'Vui lòng nhập tiêu đề, thời gian bắt đầu, thời gian kết thúc và nội dung sự kiện.';
      setSubmitError(msg);
      onMessage?.(msg, 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const startMs = parseVietnamTimestampMs(form.timeEvent);
    const endMs = parseVietnamTimestampMs(form.endTime);
    if (startMs === null || endMs === null || endMs <= startMs) {
      const msg = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
      setSubmitError(msg);
      onMessage?.(msg, 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSubmittingType(nextPublished ? 'publish' : 'draft');
    try {
      await onSave(buildEventPayload(form, nextPublished));
    } catch (err) {
      const msg = sanitizeCmsErrorMessage(err, 'Lưu sự kiện thất bại. Vui lòng thử lại.');
      setSubmitError(msg);
      onMessage?.(msg, 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmittingType(null);
    }
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Header Sticky Action Bar */}
      <header className="cms-sticky-action flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800 disabled:opacity-50 cursor-pointer"
            aria-label="Quay lại danh sách"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-bold text-orange-600">SỰ KIỆN</p>
            <h1 className="font-black dark:text-white">
              {eventToEdit ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {eventToEdit?.id && (
            <Link
              href={`/cms/customer-requests?formId=event_registration&eventId=${encodeURIComponent(eventToEdit.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-orange-300 hover:bg-orange-50/70 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-orange-700 dark:hover:bg-orange-950/30 dark:hover:text-orange-300"
              title="Mở danh sách khách hàng đăng ký sự kiện này"
            >
              <Users className="h-4 w-4 text-orange-600" />
              <span>Danh sách đăng ký</span>
              {(eventToEdit.registrations_count ?? 0) > 0 && (
                <span className="rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                  {eventToEdit.registrations_count}
                </span>
              )}
            </Link>
          )}

          <CmsButton
            variant="secondary"
            size="sm"
            leadingIcon={<Eye className="h-4 w-4" />}
            disabled={isSubmitting}
            onClick={() =>
              onOpenPreview({ ...(eventToEdit || {}), ...buildEventPayload(form, published) } as EventItem)
            }
          >
            Xem trước
          </CmsButton>

          <CmsButton
            variant="secondary"
            size="sm"
            leadingIcon={<Save className="h-4 w-4" />}
            loading={submittingType === 'draft'}
            loadingText="Đang lưu..."
            disabled={isSubmitting}
            onClick={() => void save(false)}
          >
            Lưu nháp
          </CmsButton>

          <CmsButton
            variant="primary"
            size="sm"
            leadingIcon={<Send className="h-4 w-4" />}
            loading={submittingType === 'publish'}
            loadingText="Đang xuất bản..."
            disabled={isSubmitting}
            onClick={() => void save(true)}
          >
            Xuất bản
          </CmsButton>
        </div>
      </header>

      {/* Undo Notification Banner */}
      {undoSnapshot && (
        <CmsAutoFillBanner
          message="Tự động điền đã tự động điền dữ liệu. Nếu chưa ưng ý, bạn có thể hoàn tác ngay:"
          onUndo={handleUndoAutoFill}
          onDismiss={() => setUndoSnapshot(null)}
        />
      )}

      {/* Error Alert */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <div className="min-w-0 flex-1">{submitError}</div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <main className="min-w-0 space-y-5">
          <BilingualTranslationPanel
            entityLabel="sự kiện"
            mediaFolder="events"
            onToast={onMessage}
            fields={[
              {
                key: 'title_en',
                label: 'Tiêu đề sự kiện (Tiếng Anh)',
                value: form.titleEn,
                onChange: (v) => updateField('titleEn', v),
                sourceValue: form.title,
              },
              {
                key: 'alias_en',
                label: 'Đường dẫn sự kiện (Tiếng Anh)',
                value: form.aliasEn,
                onChange: (v) => updateField('aliasEn', v),
                type: 'slug',
                autoSlugFromKey: 'title_en',
              },
              {
                key: 'chu_de_en',
                label: 'Chủ đề sự kiện (Tiếng Anh)',
                value: form.chuDeEn,
                onChange: (v) => updateField('chuDeEn', v),
                sourceValue: form.chuDe,
              },
              {
                key: 'place_en',
                label: 'Địa điểm / Hình thức tổ chức (Tiếng Anh)',
                value: form.placeEn,
                onChange: (v) => updateField('placeEn', v),
                sourceValue: form.place,
              },
              {
                key: 'summary_en',
                label: 'Tóm tắt ngắn (Tiếng Anh)',
                value: form.summaryEn,
                onChange: (v) => updateField('summaryEn', v),
                sourceValue: form.summary,
                type: 'textarea',
                rows: 3,
              },
              {
                key: 'content_en',
                label: 'Nội dung & Chương trình sự kiện (Tiếng Anh)',
                value: form.contentEn,
                onChange: (v) => updateField('contentEn', v),
                sourceValue: form.content,
                type: 'richtext',
              },
              {
                key: 'seo_title_en',
                label: 'Tiêu đề hiển thị trên Google (Tiếng Anh)',
                value: form.seoTitleEn,
                onChange: (v) => updateField('seoTitleEn', v),
                sourceValue: form.seoTitle || form.title,
                isSeo: true,
              },
              {
                key: 'seo_keyword_en',
                label: 'Từ khóa tìm kiếm (Tiếng Anh)',
                value: form.seoKeywordEn,
                onChange: (v) => updateField('seoKeywordEn', v),
                sourceValue: form.seoKeyword,
                isSeo: true,
              },
              {
                key: 'seo_description_en',
                label: 'Mô tả hiển thị trên Google (Tiếng Anh)',
                value: form.seoDescriptionEn,
                onChange: (v) => updateField('seoDescriptionEn', v),
                sourceValue: form.seoDescription || form.summary,
                type: 'textarea',
                rows: 2,
                isSeo: true,
              },
            ]}
          >
            {/* Section 1: Thông tin sự kiện & Smart Trigger Bar */}
            <EventCoreInfoSection
              eventId={eventToEdit?.id}
              registrationsCount={eventToEdit?.registrations_count}
              form={form}
              isAnchorsReady={isAnchorsReady}
              isAutoFilling={isAutoFilling}
              onUpdateField={updateField}
              onManualAliasChange={(v) => {
                setManualAlias(true);
                updateField('alias', v);
              }}
              onSmartAutoFill={handleSmartAutoFill}
              onMessage={onMessage}
            />

            {/* Section 2: Nội dung & Agenda */}
            <section
              id="field-content"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-black dark:text-white">
                  <FileText className="h-5 w-5 text-orange-600" />
                  Nội dung &amp; Khung chương trình (Agenda) *
                </div>
                <AiMagicWand
                  label="Tạo khung Agenda"
                  size="xs"
                  disabled={!form.title.trim()}
                  onTrigger={async () => {
                    const res = await generateOutlineAction({
                      title: form.title,
                      moduleType: 'event',
                      notes: `Địa điểm: ${form.place || 'Trực tuyến'}`,
                    });
                    if (res.outlineHtml) {
                      if (form.content.trim() && form.content.trim() !== '<p></p>') {
                        setPendingAgendaHtml(res.outlineHtml);
                      } else {
                        updateField('content', res.outlineHtml);
                        onMessage?.('Đã tạo khung Agenda sự kiện chuẩn!', 'success');
                      }
                    }
                  }}
                />
              </div>
              <RichTextEditor
                value={form.content}
                onChange={(val) => updateField('content', val)}
                minHeight="340px"
                allowedEmbeds={['cta', 'form', 'video']}
                mediaFolder="events"
              />
            </section>

            {/* Section 3: Nội dung liên quan */}
            <EventRelatedContentSection
              currentEventId={eventToEdit?.id}
              form={form}
              relatedEvents={relatedEvents}
              relatedArticles={relatedArticles}
              relatedProducts={relatedProducts}
              onUpdateField={updateField}
              onMessage={onMessage}
            />
          </BilingualTranslationPanel>
        </main>

        {/* Aside Sidebar */}
        <EventFormSidebar
          form={form}
          mediaImages={mediaImages}
          featuredCount={featuredCount}
          onUpdateField={updateField}
          onPatchFields={patchFields}
          onOpenMediaPicker={() => setMediaPickerOpen(true)}
          onOpenFeaturedModal={onOpenFeaturedModal}
          onMessage={onMessage}
        />
      </div>

      {mediaPickerOpen && (
        <PageMediaPickerModal
          currentId={form.image}
          returnValue="url"
          locale={locale}
          defaultFolder="events"
          images={mediaImages}
          onClose={() => setMediaPickerOpen(false)}
          onConfirm={(val) => {
            if (val) updateField('image', val);
          }}
        />
      )}

      {/* AI Agenda Confirm Modal */}
      <CmsConfirmModal
        isOpen={!!pendingAgendaHtml}
        title="Thay thế nội dung bằng Agenda AI?"
        description="Nội dung hiện tại sẽ được thay thế bằng Khung chương trình chuẩn của AI. Bạn có muốn tiếp tục?"
        confirmLabel="Thay thế nội dung"
        variant="warning"
        zIndex="z-[80]"
        onClose={() => setPendingAgendaHtml(null)}
        onConfirm={() => {
          if (pendingAgendaHtml) {
            updateField('content', pendingAgendaHtml);
            setPendingAgendaHtml(null);
            onMessage?.('Đã tạo khung Agenda sự kiện chuẩn!', 'success');
          }
        }}
      />
    </div>
  );
};
