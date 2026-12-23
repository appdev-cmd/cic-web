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
  type ServiceLandingBlock,
  type ServiceLandingHero,
} from '@/features/services/domain/serviceLandingContract';
import { SERVICE_BLOCK_META } from '@/features/services/domain/serviceLandingDefaults';
import { ServiceBlockFields } from './ServiceBlockFields';
import { ServiceHeroFields } from './ServiceHeroEditorCard';

interface ServiceLandingDrawerProps {
  selectedId: 'hero' | string | null;
  hero: ServiceLandingHero;
  blocks: ServiceLandingBlock[];
  dockSide: 'right' | 'left';
  onToggleDockSide: () => void;
  onSelect: (id: 'hero' | string) => void;
  onClose: () => void;
  onChangeHero: (next: ServiceLandingHero) => void;
  onChangeBlock: (index: number, next: ServiceLandingBlock) => void;
  onToggleBlockVisible: (index: number) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

export function ServiceLandingDrawer({
  selectedId,
  hero,
  blocks,
  dockSide,
  onToggleDockSide,
  onSelect,
  onClose,
  onChangeHero,
  onChangeBlock,
  onToggleBlockVisible,
  onPickImage,
}: ServiceLandingDrawerProps) {
  const isHero = selectedId === 'hero';
  const blockIndex = isHero || !selectedId ? -1 : blocks.findIndex((b) => b.id === selectedId);
  const activeBlock = blockIndex >= 0 ? blocks[blockIndex] : null;
  const isOpen = isHero || Boolean(activeBlock);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Ignore Escape if a higher modal (media picker / add block) is open
        if (document.querySelector('[aria-label="Chọn ảnh"], [aria-label="Chọn loại Block mới"]')) {
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sequence: Array<'hero' | string> = ['hero', ...blocks.map((b) => b.id)];
  const currentPos = selectedId ? sequence.indexOf(selectedId) : -1;
  const prevId = currentPos > 0 ? sequence[currentPos - 1] : null;
  const nextId = currentPos >= 0 && currentPos < sequence.length - 1 ? sequence[currentPos + 1] : null;

  const meta = activeBlock ? SERVICE_BLOCK_META[activeBlock.type] : null;

  return (
    <aside
      role="region"
      aria-label={isHero ? 'Bảng chỉnh sửa Hero' : `Bảng chỉnh sửa ${meta?.labelVi ?? 'Block'}`}
      data-studio-drawer="true"
      data-dock-side={dockSide}
      className={`fixed top-0 bottom-0 z-[75] w-[400px] max-w-[92vw] bg-white shadow-2xl flex flex-col border-slate-200 transition-all duration-200 ${
        dockSide === 'right' ? 'right-0 border-l' : 'left-0 border-r'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="inline-block px-2 py-0.5 rounded-[6px] bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wider">
              {isHero ? 'Hero' : meta?.labelVi}
            </span>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-[6px]">
              Tự động cập nhật
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate">
            {isHero
              ? 'Gõ tới đâu, phần đầu trang đổi tới đó.'
              : meta?.descVi}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleDockSide}
            title={dockSide === 'right' ? 'Chuyển bảng sửa sang bên trái' : 'Chuyển bảng sửa sang bên phải'}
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

      {/* Navigation between sections */}
      <div className="px-4 py-2 border-b border-slate-200 bg-white flex items-center justify-between gap-2 text-xs shrink-0">
        <button
          type="button"
          disabled={!prevId}
          onClick={() => prevId && onSelect(prevId)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>Khối trước</span>
        </button>

        {activeBlock && (
          <button
            type="button"
            onClick={() => onToggleBlockVisible(blockIndex)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold cursor-pointer ${
              activeBlock.visible === false
                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {activeBlock.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
            <span>{activeBlock.visible === false ? 'Đang ẩn' : 'Đang hiện'}</span>
          </button>
        )}

        <button
          type="button"
          disabled={!nextId}
          onClick={() => nextId && onSelect(nextId)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
        >
          <span>Khối sau</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {isHero ? (
          <ServiceHeroFields
            hero={hero}
            onChange={onChangeHero}
            onPickImage={onPickImage}
          />
        ) : (
          activeBlock && (
            <ServiceBlockFields
              block={activeBlock}
              onChange={(updated) => onChangeBlock(blockIndex, updated)}
              onPickImage={onPickImage}
            />
          )
        )}
      </div>

      {/* Footer Hint */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
        <span>Thay đổi áp dụng ngay lên trang • Nhớ bấm Lưu ở trên</span>
        <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">
          Esc
        </span>
      </div>
    </aside>
  );
}
