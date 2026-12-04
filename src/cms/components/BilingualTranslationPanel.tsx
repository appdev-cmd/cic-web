'use client';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';

import React, { useState } from 'react';
import { Globe, Sparkles, CheckCircle2 } from 'lucide-react';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { RichTextEditor } from '@/cms/modules/static_pages/RichTextEditor';
import { translateFieldsAction } from '@/features/ai-operator/server/shared-actions';
import type { MediaDefaultFolderKey } from '@/features/media/folderAliases';

export type BilingualFieldType = 'text' | 'slug' | 'textarea' | 'richtext';

export interface BilingualFieldConfig {
  /** Key of the English field, e.g. 'name_en' or 'title_en' */
  key: string;
  /** Label shown in the English panel */
  label: string;
  /** Current English value */
  value: string;
  /** Setter for the English value */
  onChange: (nextValue: string) => void;
  /** Corresponding Vietnamese source value used when clicking Auto-Translate */
  sourceValue?: string;
  /** Field input type */
  type?: BilingualFieldType;
  /** Optional placeholder */
  placeholder?: string;
  /** Number of rows for textarea */
  rows?: number;
  /** If true, auto-generates slug from the primary title/name translation */
  autoSlugFromKey?: string;
  /** Group under SEO section */
  isSeo?: boolean;
}

export interface BilingualTranslationPanelProps {
  entityLabel: string;
  fields: BilingualFieldConfig[];
  onToast?: (message: string, tone?: 'success' | 'error' | 'info') => void;
  defaultExpanded?: boolean;
  compact?: boolean;
  mediaFolder?: MediaDefaultFolderKey;
  /** When children are provided, renders a clean [🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN)] tab switcher like robot-web */
  children?: React.ReactNode;
}

export interface CmsLocaleDataTabsProps {
  value: 'vi' | 'en';
  onChange: (next: 'vi' | 'en') => void;
  className?: string;
}

/**
 * Thanh chuyển đổi Tab dữ liệu [🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN)] dùng cho các trang danh mục/cấu hình
 * (Giữ nguyên giao diện quản trị CMS 100% bằng Tiếng Việt).
 */
export const CmsLocaleDataTabs: React.FC<CmsLocaleDataTabsProps> = ({
  value,
  onChange,
  className = '',
}) => (
  <div
    role="tablist"
    aria-label="Ngôn ngữ dữ liệu"
    className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    <button
      type="button"
      role="tab"
      aria-selected={value === 'vi'}
      onClick={() => onChange('vi')}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
        value === 'vi'
          ? 'bg-orange-600 text-white shadow-2xs'
          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
      }`}
    >
      🇻🇳 Tiếng Việt (Gốc)
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={value === 'en'}
      onClick={() => onChange('en')}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
        value === 'en'
          ? 'bg-orange-600 text-white shadow-2xs'
          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
      }`}
    >
      🇬🇧 Tiếng Anh (EN)
    </button>
  </div>
);

const slugifyEn = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const labelClass =
  'mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300';

export const BilingualTranslationPanel: React.FC<BilingualTranslationPanelProps> = ({
  entityLabel,
  fields,
  onToast,
  compact = false,
  mediaFolder,
  children,
}) => {
  const [activeTab, setActiveTab] = useState<'vi' | 'en'>('vi');
  const [isTranslating, setIsTranslating] = useState(false);

  const mainFields = fields.filter((f) => !f.isSeo);
  const seoFields = fields.filter((f) => f.isSeo);

  const filledCount = fields.filter((f) => Boolean(f.value?.trim())).length;
  const completenessPercent = fields.length > 0 ? Math.round((filledCount / fields.length) * 100) : 0;
  const hasAnyVietnameseSource = fields.some((f) => Boolean(f.sourceValue?.trim()));
  const primaryViSource = fields[0]?.sourceValue?.trim() || '';

  const handleAutoTranslate = async () => {
    const sourcePayload: Record<string, string> = {};
    for (const field of fields) {
      if (field.type === 'slug') continue;
      const src = (field.sourceValue ?? '').trim();
      if (src) {
        sourcePayload[field.key] = src;
      }
    }

    if (Object.keys(sourcePayload).length === 0) {
      onToast?.(`Vui lòng nhập nội dung Tiếng Việt của ${entityLabel} ở tab Tiếng Việt trước khi dịch tự động.`, 'info');
      return;
    }

    setIsTranslating(true);
    try {
      const res = await translateFieldsAction({
        fields: sourcePayload,
        targetLang: 'en',
      });

      const translatedMap: Record<string, string> = res.translations || {};
      let appliedCount = 0;
      for (const field of fields) {
        if (field.type === 'slug') continue;
        const translatedValue = translatedMap[field.key];
        if (typeof translatedValue === 'string' && translatedValue.trim()) {
          field.onChange(translatedValue.trim());
          appliedCount += 1;
        }
      }

      for (const field of fields) {
        if (field.type === 'slug' && field.autoSlugFromKey) {
          const sourceTranslated = translatedMap[field.autoSlugFromKey];
          if (sourceTranslated) {
            field.onChange(slugifyEn(sourceTranslated));
          }
        }
      }

      if (appliedCount === 0) {
        onToast?.('AI chưa trả về nội dung dịch hợp lệ. Vui lòng thử lại.', 'error');
        return;
      }

      setActiveTab('en');
      onToast?.(`Đã dịch tự động các trường cần thiết của ${entityLabel} sang Tiếng Anh!`, 'success');
    } catch (err) {
      onToast?.(
        sanitizeCmsErrorMessage(err, 'Không thể dịch tự động sang Tiếng Anh lúc này.'),
        'error'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const renderField = (field: BilingualFieldConfig) => {
    const type = field.type || 'text';
    const viPreview =
      type !== 'richtext' && type !== 'slug' && field.sourceValue?.trim()
        ? field.sourceValue.trim()
        : '';

    return (
      <div key={field.key}>
        <label className={labelClass} htmlFor={`en-field-${field.key}`}>
          <span>{field.label}</span>
        </label>
        {type === 'richtext' ? (
          <RichTextEditor
            value={field.value}
            onChange={field.onChange}
            minHeight={compact ? '220px' : '320px'}
            allowedEmbeds={['cta', 'form', 'video']}
            mediaFolder={mediaFolder}
          />
        ) : type === 'textarea' ? (
          <textarea
            id={`en-field-${field.key}`}
            rows={field.rows || 3}
            className={inputClass}
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
            placeholder={field.placeholder || `Nhập ${field.label.toLowerCase()}...`}
          />
        ) : (
          <input
            id={`en-field-${field.key}`}
            type="text"
            className={inputClass}
            value={field.value}
            onChange={(e) =>
              field.onChange(type === 'slug' ? slugifyEn(e.target.value) : e.target.value)
            }
            placeholder={field.placeholder || `Nhập ${field.label.toLowerCase()}...`}
          />
        )}
        {viPreview && (
          <p className="mt-1 line-clamp-1 text-[11px] text-slate-400 dark:text-slate-500">
            VI gốc: {viPreview}
          </p>
        )}
      </div>
    );
  };

  const englishContentView = (
    <div className="space-y-5">
      {/* Khung Nội dung Tiếng Anh chính */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Nội dung {entityLabel} Tiếng Anh (EN)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Đối chiếu bản gốc Tiếng Việt:{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {primaryViSource || 'Chưa nhập tiêu đề Tiếng Việt'}
                </strong>
              </p>
            </div>
          </div>

          <CmsButton
            variant="primary"
            size="sm"
            disabled={!hasAnyVietnameseSource || isTranslating}
            loading={isTranslating}
            loadingText="Đang dịch tự động..."
            onClick={handleAutoTranslate}
            leadingIcon={<Sparkles className="h-4 w-4" />}
            title="Tự động dịch các trường văn bản Tiếng Việt sang Tiếng Anh bằng AI"
          >
            Dịch tự động từ Tiếng Việt
          </CmsButton>
        </div>

        <div className={`mt-4 ${compact ? 'space-y-4' : 'grid gap-4 md:grid-cols-2'}`}>
          {mainFields.map((field) => (
            <div
              key={field.key}
              className={
                compact || field.type === 'textarea' || field.type === 'richtext'
                  ? 'md:col-span-2'
                  : ''
              }
            >
              {renderField(field)}
            </div>
          ))}
        </div>
      </section>

      {/* Khung SEO Google Tiếng Anh */}
      {seoFields.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 mb-4 dark:border-slate-800">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Cấu hình SEO Google Tiếng Anh (EN)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tối ưu hiển thị kết quả tìm kiếm trên giao diện Tiếng Anh (/en).
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {seoFields.map((field) => (
              <div
                key={field.key}
                className={field.type === 'textarea' ? 'md:col-span-2' : ''}
              >
                {renderField(field)}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  if (!children) {
    return englishContentView;
  }

  return (
    <div className="space-y-5">
      {/* Thanh chuyển đổi Tab Ngôn ngữ tinh gọn chuẩn robot-web */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
        <div role="tablist" aria-label="Ngôn ngữ nội dung" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vi'}
            onClick={() => setActiveTab('vi')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'vi'
                ? 'bg-orange-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            🇻🇳 Tiếng Việt (Gốc)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'en'}
            onClick={() => setActiveTab('en')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'en'
                ? 'bg-orange-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <span>🇬🇧 Tiếng Anh (EN)</span>
            {completenessPercent >= 80 ? (
              <span className="h-2 w-2 rounded-full bg-emerald-500" title={`Đã dịch ${filledCount}/${fields.length} trường`} />
            ) : filledCount > 0 ? (
              <span className="h-2 w-2 rounded-full bg-amber-500" title={`Đã dịch ${filledCount}/${fields.length} trường`} />
            ) : null}
          </button>
        </div>
      </div>

      {activeTab === 'vi' ? <div className="space-y-5">{children}</div> : englishContentView}
    </div>
  );
};
