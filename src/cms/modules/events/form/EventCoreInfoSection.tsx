import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Calendar, Copy, Sparkles } from 'lucide-react';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import {
  generateEventThemeAction,
  generateSummaryAction,
} from '@/features/ai-operator/server/shared-actions';
import {
  EVENT_FORM_INPUT_CLASS,
  EVENT_FORM_LABEL_CLASS,
  type EventFormValues,
} from './eventFormState';

interface EventCoreInfoSectionProps {
  eventId?: string;
  registrationsCount?: number;
  form: EventFormValues;
  isAnchorsReady: boolean;
  isAutoFilling: boolean;
  onUpdateField: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  onManualAliasChange: (value: string) => void;
  onSmartAutoFill: () => void;
  onMessage?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export const EventCoreInfoSection: React.FC<EventCoreInfoSectionProps> = ({
  eventId,
  registrationsCount = 0,
  form,
  isAnchorsReady,
  isAutoFilling,
  onUpdateField,
  onManualAliasChange,
  onSmartAutoFill,
  onMessage,
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
      <div className="flex items-center gap-2 font-black dark:text-white">
        <Calendar className="h-5 w-5 text-orange-600" />
        Thông tin sự kiện
      </div>
      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
        Thông tin bắt buộc (*)
      </span>
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className={EVENT_FORM_LABEL_CLASS} htmlFor="field-title">
          Tiêu đề sự kiện *
        </label>
        <input
          id="field-title"
          name="title"
          className={EVENT_FORM_INPUT_CLASS}
          value={form.title}
          placeholder="Ví dụ: Hội thảo: Đột Phá Ứng Dụng AI Trong Vận Hành Cảng Biển..."
          onChange={(e) => onUpdateField('title', e.target.value)}
        />
      </div>

      <div>
        <label className={EVENT_FORM_LABEL_CLASS} htmlFor="field-time_event">
          Thời gian bắt đầu (Giờ VN GMT+7) *
        </label>
        <input
          id="field-time_event"
          name="time_event"
          type="datetime-local"
          className={EVENT_FORM_INPUT_CLASS}
          value={form.timeEvent}
          onChange={(e) => onUpdateField('timeEvent', e.target.value)}
        />
      </div>

      <div>
        <label className={EVENT_FORM_LABEL_CLASS} htmlFor="field-end_time">
          Thời gian kết thúc (Giờ VN GMT+7) *
        </label>
        <input
          id="field-end_time"
          name="end_time"
          type="datetime-local"
          min={form.timeEvent}
          className={EVENT_FORM_INPUT_CLASS}
          value={form.endTime}
          onChange={(e) => onUpdateField('endTime', e.target.value)}
        />
      </div>

      <div>
        <label className={EVENT_FORM_LABEL_CLASS} htmlFor="field-place">
          Địa điểm / Hình thức tổ chức
        </label>
        <input
          id="field-place"
          name="place"
          className={EVENT_FORM_INPUT_CLASS}
          value={form.place}
          placeholder="Ví dụ: Online qua Zoom hoặc Khách sạn Daewoo, Hà Nội"
          onChange={(e) => onUpdateField('place', e.target.value)}
        />
      </div>

      <div>
        <label className={EVENT_FORM_LABEL_CLASS} htmlFor="field-link_dangky">
          Link đăng ký tham dự
        </label>
        <input
          id="field-link_dangky"
          className={EVENT_FORM_INPUT_CLASS}
          value={form.linkDangky}
          placeholder="Để trống để dùng form có sẵn hoặc dán link Google Forms..."
          onChange={(e) => onUpdateField('linkDangky', e.target.value)}
        />
        <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          Nếu để trống, nút Đăng ký trên website mở form sẵn của hệ thống (dữ liệu đổ về CMS → Yêu cầu khách hàng).
          {eventId && (
            <>
              {' '}
              <Link
                href={`/cms/customer-requests?formId=event_registration&eventId=${encodeURIComponent(eventId)}`}
                className="inline-flex items-center gap-0.5 font-semibold text-orange-600 hover:text-orange-700 hover:underline dark:text-orange-400"
              >
                <span>
                  Xem danh sách đăng ký sự kiện này{registrationsCount > 0 ? ` (${registrationsCount})` : ''}
                </span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </>
          )}
        </p>
        {!form.linkDangky.trim() && form.alias.trim() && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <span className="truncate font-mono text-[11px] text-slate-700 dark:text-slate-200">
              {`/events/${form.alias.trim()}/register`}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  const fullPath = `/events/${form.alias.trim()}/register`;
                  const url =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}${fullPath}`
                      : fullPath;
                  try {
                    await navigator.clipboard.writeText(url);
                    onMessage?.('Đã sao chép đường dẫn form đăng ký!', 'success');
                  } catch {
                    onMessage?.(`Đường dẫn form: ${url}`, 'info');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                <Copy className="h-3 w-3" />
                <span>Sao chép link</span>
              </button>
              <a
                href={`/events/${encodeURIComponent(form.alias.trim())}/register`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700 hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-300"
              >
                <span>Mở form</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </div>

      <div className="md:col-span-2">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="field-chu_de">
            Chủ đề sự kiện
          </label>
          <AiMagicWand
            label="Tạo chủ đề"
            size="xs"
            disabled={!form.title.trim()}
            onTrigger={async () => {
              const res = await generateEventThemeAction({ title: form.title });
              if (res.chuDe) {
                onUpdateField('chuDe', res.chuDe);
                onMessage?.('Đã tạo chủ đề sự kiện!', 'success');
              }
            }}
          />
        </div>
        <input
          id="field-chu_de"
          className={EVENT_FORM_INPUT_CLASS}
          value={form.chuDe}
          placeholder="Chủ đề chính hoặc thông điệp của sự kiện (hiển thị trong trang chi tiết sự kiện)"
          onChange={(e) => onUpdateField('chuDe', e.target.value)}
        />
      </div>

      <div className="md:col-span-2">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Tóm tắt giới thiệu (Sapo)
          </label>
          <AiMagicWand
            label="Viết lại tóm tắt"
            size="xs"
            disabled={!form.title.trim()}
            onTrigger={async () => {
              const res = await generateSummaryAction({
                title: form.title,
                categoryName: 'Hội thảo & Sự kiện',
                content:
                  form.content.trim() ||
                  `Sự kiện: ${form.title}. Địa điểm: ${form.place || 'Trực tuyến'}`,
                maxLength: 220,
              });
              if (res.summary) {
                onUpdateField('summary', res.summary);
                onMessage?.('Đã tối ưu tóm tắt sự kiện!', 'success');
              }
            }}
          />
        </div>
        <textarea
          id="field-summary"
          name="summary"
          rows={3}
          className={EVENT_FORM_INPUT_CLASS}
          value={form.summary}
          placeholder="2-3 câu nêu bối cảnh, đối tượng tham gia và giá trị khách hàng nhận được..."
          onChange={(e) => onUpdateField('summary', e.target.value)}
        />
      </div>
    </div>

    {/* Smart Trigger Bar Co-pilot */}
    <div
      className={`mt-4 rounded-xl border p-4 transition-all duration-200 ${
        isAnchorsReady
          ? 'border-orange-300 bg-linear-to-r from-orange-50 to-amber-50/50 dark:border-orange-900/60 dark:from-orange-950/30 dark:to-amber-950/20'
          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40 opacity-80'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 max-w-lg">
          <div className="flex items-center gap-2">
            <Sparkles
              className={`h-4 w-4 ${isAnchorsReady ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400'}`}
            />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isAnchorsReady
                ? 'Tự động điền gợi ý: Sẵn sàng tự động điền Chủ đề, Tóm tắt, SEO, Tags & Gợi ý liên quan!'
                : 'Tự động điền gợi ý (Nhập Tiêu đề, Thời gian bắt đầu và kết thúc ở trên để mở khóa)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAnchorsReady
              ? 'AI sẽ tự động tối ưu SEO Google, gắn thẻ Tags, đề xuất Sản phẩm và Tin liên quan từ cơ sở dữ liệu.'
              : 'Hệ thống cần tối thiểu Tiêu đề và Thời gian sự kiện để nhận diện ngữ cảnh và hỗ trợ điền tự động.'}
          </p>
        </div>
        <CmsButton
          type="button"
          variant={isAnchorsReady ? 'primary' : 'secondary'}
          size="sm"
          disabled={!isAnchorsReady || isAutoFilling}
          loading={isAutoFilling}
          loadingText="Đang phân tích & điền..."
          onClick={onSmartAutoFill}
          leadingIcon={<Sparkles className="h-4 w-4" />}
        >
          Tự động điền phần còn lại với AI
        </CmsButton>
      </div>
    </div>

    {/* Cấu hình đường dẫn tĩnh */}
    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-4">
      <div>
        <label className={EVENT_FORM_LABEL_CLASS}>Alias (Đường dẫn tĩnh)</label>
        <input
          className={EVENT_FORM_INPUT_CLASS}
          value={form.alias}
          placeholder="duong-dan-su-kien"
          onChange={(e) => onManualAliasChange(e.target.value)}
        />
      </div>
    </div>
  </section>
);
