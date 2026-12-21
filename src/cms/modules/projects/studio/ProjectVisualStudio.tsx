'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  createEmptyProjectBlock,
  createPresetProjectConfig,
  createProjectBlockId,
  parseProjectPageConfig,
  serializeProjectPageConfig,
  type ProjectBlockType,
  type ProjectLayoutMode,
  type ProjectPageConfig,
} from '@/features/projects/domain/projectLayoutContract';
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
  allProjects?: CmsProject[];
  productOptions?: ProjectRelationOption[];
  serviceOptions?: ProjectRelationOption[];
  onChangeConfig: (serialized: string) => void;
  onChangeLayoutMode?: (mode: ProjectLayoutMode) => void;
}

export function ProjectVisualStudio({
  form,
  technologies,
  locale,
  rawConfig,
  allProjects = [],
  productOptions = [],
  serviceOptions = [],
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
  const [isFullscreen, setIsFullscreen] = useState(false);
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
    <div className={shellClass}>
      {/* Light-mode Visual Studio Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mr-1">
            <Sparkles size={14} className="text-orange-600" />
            Studio
          </span>

          <button
            type="button"
            onClick={() => applyPreset('bim')}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
              config.sidebarMode === 'overview'
                ? 'border-orange-300 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Mẫu BIM
          </button>

          <button
            type="button"
            onClick={() => applyPreset('css')}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
              config.sidebarMode === 'sticky-column'
                ? 'border-orange-300 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Mẫu CSS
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
          >
            <Columns2 size={13} className="text-orange-600" />
            {config.sidebarMode === 'overview' ? 'Đa section' : '2 cột dính'}
          </button>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-1" />

          {(['hero', 'facts', 'sidebar', 'cta'] as const).map((id) => {
            const labels = { hero: 'Hero', facts: 'Chỉ số', sidebar: 'Sidebar', cta: 'CTA' };
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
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

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              title="Xem Desktop"
              aria-label="Xem Desktop"
              className={`p-1.5 rounded-md cursor-pointer ${
                viewport === 'desktop'
                  ? 'bg-orange-600 text-white'
                  : 'bg-white text-slate-600 hover:text-orange-600'
              }`}
            >
              <Monitor size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              title="Xem Mobile"
              aria-label="Xem Mobile"
              className={`p-1.5 rounded-md cursor-pointer ${
                viewport === 'mobile'
                  ? 'bg-orange-600 text-white'
                  : 'bg-white text-slate-600 hover:text-orange-600'
              }`}
            >
              <Smartphone size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setInsertIndex(config.blocks.length)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer shadow-xs"
          >
            <Plus size={13} />
            Thêm Block
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? 'Thu nhỏ' : 'Mở toàn màn hình'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span className="hidden md:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
          </button>
        </div>
      </div>

      {/* Hint bar */}
      <div className="bg-orange-50/70 border-b border-orange-100 px-4 py-1.5 flex items-center justify-between text-[11px] text-orange-800 shrink-0">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <LayoutTemplate size={12} />
          Nhấp trực tiếp vào Hero, Thanh chỉ số, Sidebar hoặc từng Block để mở bảng chỉnh sửa nổi.
        </span>
        <span className="hidden sm:inline font-semibold">{config.blocks.length} block</span>
      </div>

      {/* 100% Full-Width Canvas (zero shrink when drawer opens) */}
      <div
        ref={canvasScrollRef}
        className={`flex-1 overflow-y-auto p-3 sm:p-5 ${isFullscreen ? '' : 'max-h-[78vh]'}`}
      >
        <div
          className={`mx-auto bg-white shadow-md rounded-xl overflow-hidden border border-slate-200 transition-all duration-200 ${
            viewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
          }`}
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
