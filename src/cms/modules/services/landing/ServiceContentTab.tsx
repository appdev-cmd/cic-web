'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Globe, LayoutTemplate, List, Maximize2, Sparkles } from 'lucide-react';
import {
  parseServiceLandingConfig,
  SERVICE_LAYOUT_MODE_OPTIONS,
  type ServiceLayoutMode,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextEditor } from '../../static_pages/RichTextEditor';
import type { ServiceItem } from '../types';
import { ServiceLandingBuilder } from './ServiceLandingBuilder';
import { ServiceLandingVisualStudio } from './ServiceLandingVisualStudio';

interface ServiceContentTabProps {
  formData: ServiceItem;
  locale: 'vi' | 'en';
  productOptions?: Array<{ id: string; label: string; image?: string; published?: boolean }>;
  isDirty?: boolean;
  isSubmitting?: boolean;
  canEdit?: boolean;
  canPublish?: boolean;
  onChange: (field: keyof ServiceItem, value: unknown) => void;
  onGenerateOutline?: () => void;
  onPreview?: () => void;
  onSave?: () => void;
  onPublish?: () => void;
  onBackToGeneral?: () => void;
}

export function ServiceContentTab({
  formData,
  locale,
  productOptions = [],
  isDirty = false,
  isSubmitting = false,
  canEdit = true,
  canPublish = false,
  onChange,
  onGenerateOutline,
  onPreview,
  onSave,
  onPublish,
  onBackToGeneral,
}: ServiceContentTabProps) {
  const layoutMode: ServiceLayoutMode = formData.layout_mode ?? 'article';
  const [contentLocale, setContentLocale] = useState<'vi' | 'en'>(locale);
  const [builderView, setBuilderView] = useState<'visual' | 'list'>('visual');
  const [isStudioFullscreen, setIsStudioFullscreen] = useState(true);

  useEffect(() => {
    setContentLocale(locale);
  }, [locale]);

  const hasEnLandingConfig = Boolean(parseServiceLandingConfig(formData.landing_config_en || ''));
  const activeRawConfig =
    contentLocale === 'en' ? formData.landing_config_en || '' : formData.landing_config || '';

  return (
    <div className="space-y-5">
      {/* Mode Switcher — orange active, white inactive (never black in Light Mode) */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Chế độ trình bày trang chi tiết</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chuyển đổi linh hoạt giữa bài viết RichText truyền thống và Landing Page theo Block.
            </p>
          </div>
          <div className="inline-flex rounded-[8px] p-1 bg-slate-100 border border-slate-200 gap-1 shrink-0">
            {SERVICE_LAYOUT_MODE_OPTIONS.map((opt) => {
              const active = layoutMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange('layout_mode', opt.value)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  {opt.value === 'landing' ? <LayoutTemplate size={14} /> : <FileText size={14} />}
                  <span>{opt.labelVi}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {layoutMode === 'landing' ? (
        <div className="space-y-3">
          {/* Top Bar: Language + View Mode Switcher */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Globe size={14} className="text-orange-600" />
                Ngôn ngữ Block:
              </span>
              <div className="inline-flex rounded-[8px] p-0.5 bg-slate-100 border border-slate-200 gap-0.5">
                <button
                  type="button"
                  onClick={() => setContentLocale('vi')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-bold transition-colors cursor-pointer ${
                    contentLocale === 'vi'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  Tiếng Việt (VI)
                </button>
                <button
                  type="button"
                  onClick={() => setContentLocale('en')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-bold transition-colors cursor-pointer ${
                    contentLocale === 'en'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  Tiếng Anh (EN)
                </button>
              </div>
              <span
                className={`px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold ${
                  hasEnLandingConfig
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {hasEnLandingConfig ? 'EN: Đã có cấu hình' : 'EN: Chưa có (dùng fallback VI)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {builderView === 'visual' && !isStudioFullscreen && (
                <button
                  type="button"
                  onClick={() => setIsStudioFullscreen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Maximize2 size={13} />
                  <span>Mở Studio Toàn màn hình</span>
                </button>
              )}

              <div className="inline-flex rounded-[8px] p-0.5 bg-slate-100 border border-slate-200 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setBuilderView('visual');
                    setIsStudioFullscreen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-bold transition-colors cursor-pointer ${
                    builderView === 'visual'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  <LayoutTemplate size={13} />
                  <span>Trực quan (PageBuilder)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderView('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-bold transition-colors cursor-pointer ${
                    builderView === 'list'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  <List size={13} />
                  <span>Danh sách gọn</span>
                </button>
              </div>
            </div>
          </div>

          {builderView === 'visual' ? (
            <ServiceLandingVisualStudio
              key={`studio-${contentLocale}`}
              formData={formData}
              locale={contentLocale}
              rawConfig={activeRawConfig}
              fallbackViConfig={contentLocale === 'en' ? formData.landing_config || '' : undefined}
              productOptions={productOptions}
              isFullscreen={isStudioFullscreen}
              isDirty={isDirty}
              isSubmitting={isSubmitting}
              canEdit={canEdit}
              canPublish={canPublish}
              onToggleFullscreen={() => setIsStudioFullscreen((v) => !v)}
              onBackToGeneral={onBackToGeneral}
              onPreview={onPreview}
              onSave={onSave}
              onPublish={onPublish}
              onChangeLocale={setContentLocale}
              onChangeConfig={(serialized) =>
                onChange(
                  contentLocale === 'en' ? 'landing_config_en' : 'landing_config',
                  serialized,
                )
              }
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs">
              <ServiceLandingBuilder
                key={`list-${contentLocale}`}
                locale={contentLocale}
                rawConfig={activeRawConfig}
                fallbackViConfig={contentLocale === 'en' ? formData.landing_config || '' : undefined}
                serviceTitle={
                  contentLocale === 'en' ? formData.title_en || formData.title : formData.title
                }
                serviceSummary={
                  contentLocale === 'en'
                    ? formData.summary_en || formData.summary
                    : formData.summary
                }
                serviceImage={formData.thumbnail_url}
                onChangeConfig={(serialized) =>
                  onChange(
                    contentLocale === 'en' ? 'landing_config_en' : 'landing_config',
                    serialized,
                  )
                }
              />
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-[12px] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Nội dung chi tiết (RichText HTML)</h3>
            {onGenerateOutline && (
              <button
                type="button"
                onClick={onGenerateOutline}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-semibold cursor-pointer"
              >
                <Sparkles size={13} /> Tạo khung quy trình AI
              </button>
            )}
          </div>
          <RichTextEditor
            value={formData.description}
            onChange={(html) => onChange('description', html)}
            allowedEmbeds={['cta', 'form', 'video']}
            minHeight="360px"
            mediaFolder="services"
          />
        </div>
      )}
    </div>
  );
}
