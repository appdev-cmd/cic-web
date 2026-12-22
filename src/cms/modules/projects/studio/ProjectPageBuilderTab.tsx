'use client';

import React, { useState } from 'react';
import { Copy, FileText, Globe, Layers, Leaf, Maximize2 } from 'lucide-react';
import {
  parseProjectPageConfig,
  PROJECT_LAYOUT_MODE_OPTIONS,
  type ProjectLayoutMode,
} from '@/features/projects/domain/projectLayoutContract';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import type { CmsProject, ProjectRelationOption } from '../types';
import { ProjectVisualStudio } from './ProjectVisualStudio';

interface ProjectPageBuilderTabProps {
  form: CmsProject;
  technologies: string[];
  allProjects?: CmsProject[];
  productOptions?: ProjectRelationOption[];
  serviceOptions?: ProjectRelationOption[];
  isSubmitting?: boolean;
  onPreview?: () => void;
  onSave?: () => void;
  onBackToMeta?: () => void;
  onChangeMode: (mode: ProjectLayoutMode) => void;
  onChangeConfig: (locale: 'vi' | 'en', serialized: string) => void;
}

export function ProjectPageBuilderTab({
  form,
  technologies,
  allProjects = [],
  productOptions = [],
  serviceOptions = [],
  isSubmitting = false,
  onPreview,
  onSave,
  onBackToMeta,
  onChangeMode,
  onChangeConfig,
}: ProjectPageBuilderTabProps) {
  const { showToast } = useCmsToast();
  const [contentLocale, setContentLocale] = useState<'vi' | 'en'>('vi');
  const layoutMode: ProjectLayoutMode = form.layout_mode ?? 'classic';
  const [isStudioFullscreen, setIsStudioFullscreen] = useState(() => layoutMode !== 'classic');
  const hasEnConfig = Boolean(parseProjectPageConfig(form.layout_config_en || ''));
  const activeRawConfig =
    contentLocale === 'en' ? form.layout_config_en || '' : form.layout_config || '';

  const copyFromVi = () => {
    if (!form.layout_config?.trim()) {
      showToast('Chưa có cấu hình Tiếng Việt để sao chép.', 'info');
      return;
    }
    onChangeConfig('en', form.layout_config);
    showToast('Đã sao chép cấu trúc Block từ bản VI sang bản EN để bạn dịch.');
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            Chế độ trình bày trang chi tiết dự án
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn layout chuẩn BIM (đa section + mô hình tương tác), CSS / Net Zero (case study 2 cột dính), hoặc giữ RichText truyền thống.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl p-1 bg-slate-100 border border-slate-200 gap-1 shrink-0">
          {PROJECT_LAYOUT_MODE_OPTIONS.map((opt) => {
            const active = layoutMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeMode(opt.value)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-orange-600'
                }`}
              >
                {opt.value === 'classic' ? (
                  <FileText size={14} />
                ) : opt.value === 'bim' ? (
                  <Layers size={14} />
                ) : (
                  <Leaf size={14} />
                )}
                <span>{opt.labelVi}</span>
              </button>
            );
          })}
        </div>
      </div>

      {layoutMode === 'classic' ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <div className="mx-auto size-12 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
            <Layers size={22} />
          </div>
          <h4 className="text-sm font-extrabold text-slate-900">
            Dự án đang dùng chế độ Bài viết RichText truyền thống
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Chuyển sang <strong>Page Builder – BIM</strong> hoặc <strong>Page Builder – CSS (Net Zero)</strong> để thiết kế trực quan theo khối với Hero banner, thanh chỉ số, quy trình, mô hình tương tác và thư viện ảnh.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onChangeMode('bim');
                setIsStudioFullscreen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
            >
              <Layers size={14} />
              Dùng Layout BIM
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeMode('css');
                setIsStudioFullscreen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold cursor-pointer"
            >
              <Leaf size={14} />
              Dùng Layout CSS (Net Zero)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Language bar */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Globe size={14} className="text-orange-600" />
                Ngôn ngữ Page Builder:
              </span>
              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200 gap-0.5">
                <button
                  type="button"
                  onClick={() => setContentLocale('vi')}
                  className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    contentLocale === 'vi'
                      ? 'bg-orange-600 text-white'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  Tiếng Việt (VI)
                </button>
                <button
                  type="button"
                  onClick={() => setContentLocale('en')}
                  className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    contentLocale === 'en'
                      ? 'bg-orange-600 text-white'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  Tiếng Anh (EN)
                </button>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                  hasEnConfig
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {hasEnConfig ? 'EN: Đã có cấu hình' : 'EN: Chưa có (dùng fallback VI)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isStudioFullscreen && (
                <button
                  type="button"
                  onClick={() => setIsStudioFullscreen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Maximize2 size={13} />
                  Mở Studio Toàn màn hình
                </button>
              )}
              {contentLocale === 'en' ? (
                <button
                  type="button"
                  onClick={copyFromVi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Copy size={13} />
                  Sao chép cấu trúc từ VI
                </button>
              ) : null}
            </div>
          </div>

          <ProjectVisualStudio
            form={form}
            technologies={technologies}
            locale={contentLocale}
            rawConfig={activeRawConfig}
            hasEnConfig={hasEnConfig}
            allProjects={allProjects}
            productOptions={productOptions}
            serviceOptions={serviceOptions}
            isFullscreen={isStudioFullscreen}
            isSubmitting={isSubmitting}
            onToggleFullscreen={() => setIsStudioFullscreen((v) => !v)}
            onChangeLocale={setContentLocale}
            onCopyFromVi={copyFromVi}
            onPreview={onPreview}
            onSave={onSave}
            onBackToMeta={onBackToMeta}
            onChangeConfig={(serialized) => onChangeConfig(contentLocale, serialized)}
            onChangeLayoutMode={onChangeMode}
          />
        </div>
      )}
    </div>
  );
}
