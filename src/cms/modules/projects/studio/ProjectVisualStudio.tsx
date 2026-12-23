'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Columns2, LayoutTemplate, Plus } from 'lucide-react';
import {
  VisualStudioLocaleSwitch,
  VisualStudioSaveCluster,
  VisualStudioViewportSwitch,
} from '@/cms/components/studio/VisualStudioActionBar';
import {
  parseProjectPageConfig,
  serializeProjectPageConfig,
  type ProjectBlockType,
  type ProjectLayoutMode,
  type ProjectPageConfig,
} from '@/features/projects/domain/projectLayoutContract';
import {
  createEmptyProjectBlock,
  createPresetProjectConfig,
  createProjectBlockId,
} from '@/features/projects/domain/projectLayoutPresets';
import {
  ProjectPageBuilderView,
  type ProjectStudioTarget,
} from '@/web/features/projects/layouts/ProjectPageBuilderView';
import { PageMediaPickerModal } from '../../static_pages/PageMediaPickerModal';
import { buildProjectPreviewViewModel } from '../projectPreviewMapper';
import type { CmsProject, ProjectRelationOption } from '../types';
import { ProjectAddBlockPopover } from './ProjectAddBlockPopover';
import { ProjectStudioDrawer } from './ProjectStudioDrawer';

interface ProjectVisualStudioProps {
  form: CmsProject;
  technologies: string[];
  locale: 'vi' | 'en';
  rawConfig: string;
  hasEnConfig?: boolean;
  allProjects?: CmsProject[];
  productOptions?: ProjectRelationOption[];
  serviceOptions?: ProjectRelationOption[];
  isFullscreen?: boolean;
  isSubmitting?: boolean;
  onToggleFullscreen?: () => void;
  onChangeLocale?: (next: 'vi' | 'en') => void;
  onCopyFromVi?: () => void;
  onPreview?: () => void;
  onSave?: () => void;
  onBackToMeta?: () => void;
  onChangeConfig: (serialized: string) => void;
  onChangeLayoutMode?: (mode: ProjectLayoutMode) => void;
}

export function ProjectVisualStudio({
  form,
  technologies,
  locale,
  rawConfig,
  hasEnConfig = true,
  allProjects = [],
  productOptions = [],
  serviceOptions = [],
  isFullscreen: controlledFullscreen,
  isSubmitting = false,
  onToggleFullscreen,
  onChangeLocale,
  onCopyFromVi,
  onPreview,
  onSave,
  onBackToMeta,
  onChangeConfig,
  onChangeLayoutMode,
}: ProjectVisualStudioProps) {
  const isEn = locale === 'en';
  const activePreset: 'bim' | 'css' = form.layout_mode === 'css' ? 'css' : 'bim';
  const projectTitle = isEn ? form.title_en || form.title : form.title;
  const projectTagline = isEn ? form.tagline_en || form.tagline : form.tagline;
  const projectSolution = isEn ? form.solution_en || form.solution : form.solution;
  const projectLocation = isEn ? form.location_en || form.location : form.location;

  const config = useMemo<ProjectPageConfig>(() => {
    const parsed = parseProjectPageConfig(rawConfig);
    if (parsed) return parsed;
    return createPresetProjectConfig(
      activePreset,
      {
        title: projectTitle,
        tagline: projectTagline,
        solution: projectSolution,
        image: form.image,
        location: projectLocation,
      },
      locale,
    );
  }, [rawConfig, activePreset, projectTitle, projectTagline, projectSolution, form.image, projectLocation, locale]);

  const [selectedId, setSelectedId] = useState<ProjectStudioTarget | null>(null);
  const [dockSide, setDockSide] = useState<'right' | 'left'>('right');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [localFullscreen, setLocalFullscreen] = useState(true);
  const isFullscreen = controlledFullscreen ?? localFullscreen;
  const toggleFullscreen = onToggleFullscreen ?? (() => setLocalFullscreen((v) => !v));
  const [insertIndex, setInsertIndex] = useState<number | null>(null);
  const [pickerState, setPickerState] = useState<{
    currentUrl: string;
    apply: (url: string) => void;
  } | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  const commit = (next: ProjectPageConfig) => {
    onChangeConfig(serializeProjectPageConfig(next));
  };

  const applyPreset = (preset: 'bim' | 'css') => {
    setSelectedId(null);
    onChangeLayoutMode?.(preset);
    commit(
      createPresetProjectConfig(
        preset,
        {
          title: projectTitle,
          tagline: projectTagline,
          solution: projectSolution,
          image: form.image,
          location: projectLocation,
        },
        locale,
      ),
    );
  };

  const handleSelect = (id: ProjectStudioTarget) => {
    setSelectedId(id);
    requestAnimationFrame(() => {
      const target = canvasScrollRef.current?.querySelector(`[data-studio-section="${id}"]`);
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.blocks.length) return;
    const next = [...config.blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    commit({ ...config, blocks: next });
  };

  const toggleBlockVisible = (index: number) => {
    commit({
      ...config,
      blocks: config.blocks.map((b, i) =>
        i === index ? { ...b, visible: b.visible === false } : b,
      ),
    });
  };

  const duplicateBlock = (index: number) => {
    const src = config.blocks[index];
    if (!src) return;
    const copy = { ...src, id: createProjectBlockId(src.type) };
    const next = [...config.blocks];
    next.splice(index + 1, 0, copy);
    commit({ ...config, blocks: next });
    setSelectedId(copy.id);
  };

  const deleteBlock = (index: number) => {
    const target = config.blocks[index];
    if (!target) return;
    commit({ ...config, blocks: config.blocks.filter((_, i) => i !== index) });
    if (selectedId === target.id) setSelectedId(null);
  };

  const insertBlock = (type: ProjectBlockType) => {
    const block = createEmptyProjectBlock(type, locale);
    const at = insertIndex ?? config.blocks.length;
    const next = [...config.blocks];
    next.splice(at, 0, block);
    commit({ ...config, blocks: next });
    setInsertIndex(null);
    setSelectedId(block.id);
  };

  const previewViewModel = useMemo(
    () =>
      buildProjectPreviewViewModel(
        {
          ...form,
          title: projectTitle || form.title,
          tagline: projectTagline || form.tagline,
          solution: projectSolution || form.solution,
          location: projectLocation || form.location,
          technologies,
          layout_mode: activePreset,
          layout_config: serializeProjectPageConfig(config),
        },
        allProjects,
        productOptions,
        serviceOptions,
      ),
    [
      form,
      projectTitle,
      projectTagline,
      projectSolution,
      projectLocation,
      technologies,
      activePreset,
      config,
      allProjects,
      productOptions,
      serviceOptions,
    ],
  );

  const shellClass = isFullscreen
    ? 'fixed inset-0 z-[65] bg-slate-100 flex flex-col'
    : 'rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden shadow-xs flex flex-col';

  return (
    <div className={shellClass} data-studio-root="true">
      {/* Compact Single-Row Light-mode Visual Studio Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onBackToMeta) onBackToMeta();
              else toggleFullscreen();
            }}
            title="Quay lại Thông tin & Metadata"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shrink-0"
          >
            <ArrowLeft size={13} />
            <span>Thông tin</span>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('bim')}
            className={`px-2 py-1.5 rounded-[8px] border text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
              config.sidebarMode === 'overview'
                ? 'border-orange-300 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            BIM
          </button>

          <button
            type="button"
            onClick={() => applyPreset('css')}
            className={`px-2 py-1.5 rounded-[8px] border text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
              config.sidebarMode === 'sticky-column'
                ? 'border-orange-300 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            CSS
          </button>

          <button
            type="button"
            onClick={() =>
              commit({
                ...config,
                sidebarMode: config.sidebarMode === 'overview' ? 'sticky-column' : 'overview',
              })
            }
            title="Chuyển kiểu bố cục khung trang"
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer shrink-0"
          >
            <Columns2 size={13} className="text-orange-600" />
            <span className="hidden 2xl:inline">
              {config.sidebarMode === 'overview' ? 'Đa section' : '2 cột dính'}
            </span>
          </button>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-0.5 shrink-0" />

          {(['hero', 'facts', 'sidebar', 'cta'] as const).map((id) => {
            const labels = { hero: 'Hero', facts: 'Chỉ số', sidebar: 'Sidebar', cta: 'CTA' };
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`px-2 py-1.5 rounded-[8px] text-[11px] font-bold border cursor-pointer transition-colors shrink-0 ${
                  active
                    ? 'border-orange-600 bg-orange-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-orange-600'
                }`}
              >
                {labels[id]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onChangeLocale && (
            <VisualStudioLocaleSwitch locale={locale} onChange={onChangeLocale} />
          )}

          {locale === 'en' && onCopyFromVi && (
            <button
              type="button"
              onClick={onCopyFromVi}
              className="px-2 py-1 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer shrink-0"
            >
              Copy VI
            </button>
          )}

          <VisualStudioViewportSwitch viewport={viewport} onChange={setViewport} />

          <button
            type="button"
            onClick={() => setInsertIndex(config.blocks.length)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-[11px] font-bold cursor-pointer transition-colors shrink-0"
          >
            <Plus size={13} />
            <span>Thêm Block</span>
          </button>

          <VisualStudioSaveCluster
            isSubmitting={isSubmitting}
            canEdit={Boolean(onSave)}
            canPublish={false}
            saveLabel="Lưu dự án"
            onPreview={onPreview}
            onSave={onSave}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        </div>
      </div>

      {/* Show hint bar only when collapsed inline to maximize fullscreen canvas height */}
      {!isFullscreen && (
        <div className="bg-orange-50/70 border-b border-orange-100 px-4 py-1.5 flex items-center justify-between text-[11px] text-orange-800 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <LayoutTemplate size={12} />
            Nhấp trực tiếp vào Hero, Thanh chỉ số, Sidebar hoặc từng Block để mở bảng chỉnh sửa nổi.
          </span>
          <span className="hidden sm:inline font-semibold">{config.blocks.length} block</span>
        </div>
      )}

      {locale === 'en' && !hasEnConfig && (
        <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-800 text-[11px] font-medium shrink-0">
          Bản Tiếng Anh (EN) chưa có cấu hình riêng — bấm <strong>&ldquo;Copy VI&rdquo;</strong> để giữ nguyên bố cục rồi dịch nội dung.
        </div>
      )}

      {/* 100% Edge-to-Edge Live Canvas (zero redundant padding on Desktop!) */}
      <div
        ref={canvasScrollRef}
        data-studio-canvas="true"
        className={`flex-1 overflow-y-auto ${isFullscreen ? '' : 'max-h-[78vh]'}`}
      >
        <div
          className={
            viewport === 'desktop'
              ? 'w-full bg-white'
              : 'w-[390px] max-w-full mx-auto my-6 rounded-[24px] border-4 border-slate-300 shadow-xl overflow-hidden bg-white'
          }
        >
          <ProjectPageBuilderView
            project={previewViewModel}
            config={config}
            localeOverride={locale}
            studio={{
              selectedId,
              onSelect: handleSelect,
              onMoveBlock: moveBlock,
              onToggleBlockVisible: toggleBlockVisible,
              onDuplicateBlock: duplicateBlock,
              onDeleteBlock: deleteBlock,
              onInsertBlockAt: (idx) => setInsertIndex(idx),
            }}
          />
        </div>
      </div>

      {/* Floating Dockable Drawer */}
      <ProjectStudioDrawer
        selectedId={selectedId}
        config={config}
        dockSide={dockSide}
        onToggleDockSide={() => setDockSide((s) => (s === 'right' ? 'left' : 'right'))}
        onSelect={handleSelect}
        onClose={() => setSelectedId(null)}
        onChangeConfig={commit}
        onToggleBlockVisible={toggleBlockVisible}
        onPickImage={(currentUrl, apply) => setPickerState({ currentUrl, apply })}
      />

      {/* Add Block Modal */}
      <ProjectAddBlockPopover
        open={insertIndex !== null}
        onClose={() => setInsertIndex(null)}
        onPick={insertBlock}
      />

      {/* Media Picker above Drawer */}
      {pickerState && (
        <PageMediaPickerModal
          currentId={pickerState.currentUrl}
          returnValue="url"
          locale={locale}
          defaultFolder="projects"
          onClose={() => setPickerState(null)}
          onConfirm={(mediaUrl) => {
            if (mediaUrl) pickerState.apply(mediaUrl);
            setPickerState(null);
          }}
        />
      )}
    </div>
  );
}
