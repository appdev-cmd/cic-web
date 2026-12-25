import React from 'react';
import { Image as ImageIcon, Star } from 'lucide-react';
import { ContentQualityPanel } from '../../../components/ContentQualityPanel';
import { CmsFormFeaturedPinCard } from '@/cms/components/ui/CmsFormFeaturedPinCard';
import { CmsSeoFieldsCard } from '@/cms/components/ui/CmsSeoFieldsCard';
import type { CmsMediaPickerItem } from '../../../data/MediaPickerDataSource';
import { findPageBuilderImage } from '../../static_pages/PageMediaPickerModal';
import { FEATURED_CONTENT_LIMITS } from '../../featuredContentPolicy';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import {
  extractTagsAction,
  generateSeoAction,
} from '@/features/ai-operator/server/shared-actions';
import {
  EVENT_FORM_INPUT_CLASS,
  EVENT_FORM_LABEL_CLASS,
  focusEventFormField,
  type EventFormValues,
} from './eventFormState';

interface EventFormSidebarProps {
  form: EventFormValues;
  mediaImages: CmsMediaPickerItem[];
  featuredCount: number;
  onUpdateField: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  onPatchFields: (patch: Partial<EventFormValues>) => void;
  onOpenMediaPicker: () => void;
  onOpenFeaturedModal?: () => void;
  onMessage?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export const EventFormSidebar: React.FC<EventFormSidebarProps> = ({
  form,
  mediaImages,
  featuredCount,
  onUpdateField,
  onPatchFields,
  onOpenMediaPicker,
  onOpenFeaturedModal,
  onMessage,
}) => {
  const previewMedia = form.image ? findPageBuilderImage(form.image, mediaImages) : null;

  return (
    <aside className="space-y-5">
      <ContentQualityPanel
        title="Trạng thái xuất bản"
        onFieldFocus={focusEventFormField}
        checks={[
          {
            label: 'Tiêu đề sự kiện',
            passed: Boolean(form.title.trim()),
            required: true,
            fieldKey: 'title',
            group: 'content',
          },
          {
            label: 'Thời gian bắt đầu',
            passed: Boolean(form.timeEvent),
            required: true,
            fieldKey: 'time_event',
            group: 'business',
          },
          {
            label: 'Thời gian kết thúc hợp lệ',
            passed:
              Boolean(form.endTime) &&
              new Date(form.endTime).getTime() > new Date(form.timeEvent).getTime(),
            required: true,
            fieldKey: 'end_time',
            group: 'business',
          },
          {
            label: 'Địa điểm / hình thức',
            passed: Boolean(form.place.trim()),
            required: true,
            fieldKey: 'place',
            group: 'content',
          },
          {
            label: 'Tóm tắt giới thiệu',
            passed: Boolean(form.summary.trim()),
            required: true,
            fieldKey: 'summary',
            group: 'content',
          },
          {
            label: 'Nội dung sự kiện',
            passed: form.content.replace(/<[^>]+>/g, '').trim().length > 30,
            required: true,
            fieldKey: 'content',
            group: 'content',
          },
          {
            label: 'Hình ảnh đại diện',
            passed: Boolean(form.image),
            required: true,
            fieldKey: 'image',
            group: 'media',
          },
        ]}
      />

      {/* Media & Tags */}
      <section
        id="field-image"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
          <ImageIcon className="h-5 w-5 text-orange-600" />
          Media &amp; Thẻ Tags
        </div>
        <div className="space-y-4">
          <div>
            <label className={EVENT_FORM_LABEL_CLASS}>Hình ảnh đại diện</label>
            {previewMedia && (
              <img
                src={previewMedia.thumbnail_url ?? previewMedia.url}
                alt=""
                className="mb-2 aspect-video w-full rounded-xl object-cover"
              />
            )}
            <button
              type="button"
              onClick={onOpenMediaPicker}
              className="w-full rounded-xl border border-dashed border-orange-300 px-3 py-2.5 text-xs font-bold text-orange-600 hover:bg-orange-50 dark:border-orange-800 dark:hover:bg-orange-950/30 transition cursor-pointer"
            >
              Chọn hoặc tải ảnh
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Thẻ Tags công nghệ
              </label>
              <AiMagicWand
                label="Gợi ý Tags"
                size="xs"
                disabled={!form.title.trim()}
                onTrigger={async () => {
                  const res = await extractTagsAction({
                    title: form.title,
                    content: form.content.trim() || form.summary.trim() || form.title,
                    count: 6,
                  });
                  if (res.tags.length > 0) {
                    onUpdateField('tagsText', res.tags.join(', '));
                    onMessage?.('Đã gợi ý thẻ tags công nghệ!', 'success');
                  }
                }}
              />
            </div>
            <textarea
              rows={3}
              className={EVENT_FORM_INPUT_CLASS}
              value={form.tagsText}
              onChange={(e) => onUpdateField('tagsText', e.target.value)}
              placeholder="Phân cách bằng dấu phẩy (VD: IDEA StatiCa, BIM, Webinar)"
            />
          </div>
        </div>
      </section>

      {/* Hiển thị & Ghim nổi bật */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
          <Star className="h-5 w-5 text-orange-600" />
          Hiển thị &amp; Ghim nổi bật
        </div>
        <div className="space-y-4">
          <div>
            <label className={EVENT_FORM_LABEL_CLASS}>Thời gian tạo</label>
            <input
              type="datetime-local"
              disabled
              className={`${EVENT_FORM_INPUT_CLASS} cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800`}
              value={form.createdTime}
            />
          </div>

          <CmsFormFeaturedPinCard
            itemNoun="sự kiện"
            isFeatured={form.isHot}
            onToggleFeatured={(next) => {
              onPatchFields({
                isHot: next,
                showInHome: next,
                ordering: next ? 1 : 50,
              });
            }}
            otherFeaturedCount={featuredCount}
            maxSlots={FEATURED_CONTENT_LIMITS.event}
            roleDescription={
              <>
                Thứ tự tự động: <strong>#1</strong> làm Sự kiện Tâm điểm đầu trang{' '}
                <code>/events</code> &amp; thẻ lớn Trang chủ, <strong>#2–#{FEATURED_CONTENT_LIMITS.event}</strong> hiển thị tại các thẻ Sự kiện nổi bật phụ ngoài Trang chủ.
              </>
            }
            onOpenFeaturedModal={onOpenFeaturedModal}
          />
        </div>
      </section>

      {/* Shared SEO Metadata Card */}
      <CmsSeoFieldsCard
        seoTitle={form.seoTitle}
        seoKeyword={form.seoKeyword}
        seoDescription={form.seoDescription}
        onChangeSeoTitle={(v) => onUpdateField('seoTitle', v)}
        onChangeSeoKeyword={(v) => onUpdateField('seoKeyword', v)}
        onChangeSeoDescription={(v) => onUpdateField('seoDescription', v)}
        aiDisabled={!form.title.trim()}
        onAiOptimize={async () => {
          const res = await generateSeoAction({
            title: form.title,
            categoryName: 'Sự kiện CIC',
            content: form.content.trim() || form.summary.trim() || form.title,
            moduleType: 'event',
          });
          onPatchFields({
            ...(res.seo_title ? { seoTitle: res.seo_title } : {}),
            ...(res.seo_description ? { seoDescription: res.seo_description } : {}),
            ...(res.seo_keyword ? { seoKeyword: res.seo_keyword } : {}),
          });
          onMessage?.('Đã tối ưu Bộ 3 thẻ SEO sự kiện!', 'success');
        }}
      />
    </aside>
  );
};
