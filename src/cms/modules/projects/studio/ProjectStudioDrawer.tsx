'use client';

import React, { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import {
  PROJECT_BLOCK_META,
  type ProjectPageBlock,
  type ProjectPageConfig,
} from '@/features/projects/domain/projectLayoutContract';
import type { ProjectStudioTarget } from '@/web/features/projects/layouts/ProjectPageBuilderView';
import { ProjectBlockFields } from './ProjectBlockFields';
import {
  ProjectCtaBannerFields,
  ProjectFactsFields,
  ProjectHeroFields,
  ProjectSidebarFields,
} from './ProjectMetaFields';

interface ProjectStudioDrawerProps {
  selectedId: ProjectStudioTarget | null;
  config: ProjectPageConfig;
  dockSide: 'right' | 'left';
  onToggleDockSide: () => void;
  onSelect: (id: ProjectStudioTarget) => void;
  onClose: () => void;
  onChangeConfig: (next: ProjectPageConfig) => void;
  onToggleBlockVisible: (index: number) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

export function ProjectStudioDrawer({
  selectedId,
  config,
  dockSide,
  onToggleDockSide,
  onSelect,
  onClose,
  onChangeConfig,
  onToggleBlockVisible,
  onPickImage,
}: ProjectStudioDrawerProps) {
  const isSpecial =
    selectedId === 'hero' ||
    selectedId === 'facts' ||
    selectedId === 'sidebar' ||
    selectedId === 'cta';
  const blockIndex =
    !selectedId || isSpecial ? -1 : config.blocks.findIndex((b) => b.id === selectedId);
  const activeBlock: ProjectPageBlock | null =
    blockIndex >= 0 ? config.blocks[blockIndex] : null;
  const isOpen = isSpecial || Boolean(activeBlock);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[aria-label="Chọn ảnh"], [aria-label="Chọn loại Block dự án"]')) {
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sequence: ProjectStudioTarget[] = [
    'hero',
    'facts',
    ...config.blocks.map((b) => b.id),
    'sidebar',
    'cta',
  ];
  const currentPos = selectedId ? sequence.indexOf(selectedId) : -1;
  const prevId = currentPos > 0 ? sequence[currentPos - 1] : null;
  const nextId =
    currentPos >= 0 && currentPos < sequence.length - 1 ? sequence[currentPos + 1] : null;

  const badgeLabel =
    selectedId === 'hero'
      ? 'Hero Banner'
      : selectedId === 'facts'
        ? 'Thanh chỉ số'
        : selectedId === 'sidebar'
          ? 'Sidebar'
          : selectedId === 'cta'
            ? 'Dự án liên quan & CTA'
            : activeBlock
              ? PROJECT_BLOCK_META[activeBlock.type].labelVi
              : 'Block';

  return (
    <aside
      role="region"
      aria-label={`Bảng chỉnh sửa ${badgeLabel}`}
      data-studio-drawer="true"
      data-dock-side={dockSide}
      className={`fixed top-0 bottom-0 z-[75] w-[440px] max-w-[92vw] bg-white shadow-2xl flex flex-col border-slate-200 transition-all duration-200 ${
        dockSide === 'right' ? 'right-0 border-l' : 'left-0 border-r'
      }`}
    >
      <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="inline-block px-2 py-0.5 rounded-[6px] bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wider">
              {badgeLabel}
            </span>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-[6px]">
              Tự động cập nhật
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate">
            {activeBlock
              ? PROJECT_BLOCK_META[activeBlock.type].descVi
              : 'Gõ tới đâu, bản xem trước đổi tới đó.'}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleDockSide}
            title={
              dockSide === 'right'
                ? 'Chuyển bảng sửa sang bên trái'
                : 'Chuyển bảng sửa sang bên phải'
            }
            aria-label="Đổi bên bảng chỉnh sửa"
            className="p-2 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 cursor-pointer transition-colors"
          >
            <ArrowLeftRight size={15} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Đóng bảng sửa (Esc)"
            aria-label="Đóng bảng sửa"
            className="p-2 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {selectedId === 'hero' && (
          <ProjectHeroFields
            hero={config.hero}
            onChange={(hero) => onChangeConfig({ ...config, hero })}
            onPickImage={onPickImage}
          />
        )}

        {selectedId === 'facts' && (
          <ProjectFactsFields
            facts={config.facts}
            onChange={(facts) => onChangeConfig({ ...config, facts })}
          />
        )}

        {selectedId === 'sidebar' && (
          <ProjectSidebarFields
            sidebar={config.sidebar}
            onChange={(sidebar) => onChangeConfig({ ...config, sidebar })}
          />
        )}

        {selectedId === 'cta' && (
          <ProjectCtaBannerFields
            showRelatedProjects={config.showRelatedProjects !== false}
            showCtaBanner={config.showCtaBanner !== false}
            ctaBanner={config.ctaBanner}
            onChangeRelated={(showRelatedProjects) =>
              onChangeConfig({ ...config, showRelatedProjects })
            }
            onChangeShowCta={(showCtaBanner) => onChangeConfig({ ...config, showCtaBanner })}
            onChangeCta={(ctaBanner) => onChangeConfig({ ...config, ctaBanner })}
          />
        )}

        {activeBlock && blockIndex >= 0 && (
          <>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-600">Trạng thái hiển thị</span>
              <button
                type="button"
                onClick={() => onToggleBlockVisible(blockIndex)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                  activeBlock.visible !== false
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {activeBlock.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                {activeBlock.visible !== false ? 'Đang hiện' : 'Đang ẩn'}
              </button>
            </div>
            <ProjectBlockFields
              block={activeBlock}
              onChange={(next) =>
                onChangeConfig({
                  ...config,
                  blocks: config.blocks.map((b, i) => (i === blockIndex ? next : b)),
                })
              }
              onPickImage={onPickImage}
            />
          </>
        )}
      </div>

      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={!prevId}
          onClick={() => prevId && onSelect(prevId)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft size={13} />
          Trước
        </button>
        <span className="text-[11px] font-semibold text-slate-500">
          {currentPos + 1} / {sequence.length}
        </span>
        <button
          type="button"
          disabled={!nextId}
          onClick={() => nextId && onSelect(nextId)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          Sau
          <ArrowRight size={13} />
        </button>
      </div>
    </aside>
  );
}
