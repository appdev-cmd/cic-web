'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  parseServiceLandingConfig,
  type ServiceLandingBlock,
  type ServiceLandingBlockType,
  type ServiceLandingConfig,
} from '@/features/services/domain/serviceLandingContract';
import {
  createBlockId,
  createDefaultLandingConfig,
  createEmptyBlock,
  SERVICE_BLOCK_META,
} from '@/features/services/domain/serviceLandingDefaults';
import { PageMediaPickerModal } from '../../static_pages/PageMediaPickerModal';
import { ServiceBlockEditorModal } from './ServiceBlockEditorModal';
import { ServiceHeroEditorCard } from './ServiceHeroEditorCard';

interface ServiceLandingBuilderProps {
  locale: 'vi' | 'en';
  rawConfig: string;
  fallbackViConfig?: string;
  serviceTitle: string;
  serviceSummary: string;
  serviceImage?: string;
  onChangeConfig: (serialized: string) => void;
}

const SURFACE_LABELS: Record<string, string> = {
  white: 'Trắng',
  soft: 'Nhạt',
  dark: 'Tối',
};

export function ServiceLandingBuilder({
  locale,
  rawConfig,
  fallbackViConfig,
  serviceTitle,
  serviceSummary,
  serviceImage,
  onChangeConfig,
}: ServiceLandingBuilderProps) {
  const hasSavedConfig = useMemo(() => Boolean(parseServiceLandingConfig(rawConfig)), [rawConfig]);

  const config = useMemo<ServiceLandingConfig>(() => {
    const parsed = parseServiceLandingConfig(rawConfig);
    if (parsed) return parsed;
    return createDefaultLandingConfig({
      title: serviceTitle,
      summary: serviceSummary,
      image: serviceImage,
      preset: 'technical',
    });
  }, [rawConfig, serviceTitle, serviceSummary, serviceImage]);

  const [editingBlock, setEditingBlock] = useState<ServiceLandingBlock | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [pickerState, setPickerState] = useState<{
    currentUrl: string;
    apply: (url: string) => void;
  } | null>(null);

  const commit = (next: ServiceLandingConfig) => {
    onChangeConfig(JSON.stringify(next));
  };

  const applyPreset = (preset: 'technical' | 'sustainability' | 'process') => {
    commit(
      createDefaultLandingConfig({
        title: serviceTitle,
        summary: serviceSummary,
        image: serviceImage,
        preset,
      }),
    );
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.blocks.length) return;
    const next = [...config.blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    commit({ ...config, blocks: next });
  };

  const duplicateBlock = (block: ServiceLandingBlock) => {
    const cloned = JSON.parse(JSON.stringify(block)) as ServiceLandingBlock;
    cloned.id = createBlockId(block.type.slice(0, 4));
    const idx = config.blocks.findIndex((b) => b.id === block.id);
    const next = [...config.blocks];
    next.splice(idx + 1, 0, cloned);
    commit({ ...config, blocks: next });
  };

  const openMediaPicker = (currentUrl: string, apply: (url: string) => void) => {
    setPickerState({ currentUrl, apply });
  };

  return (
    <div className="space-y-4">
      {locale === 'en' && !hasSavedConfig && (
        <div className="p-3 rounded-[10px] border border-amber-200 bg-amber-50 text-amber-800 text-xs font-medium">
          Phiên bản Tiếng Anh (EN) hiện chưa có cấu hình Block riêng — trang công khai đang tạm hiển thị bản Tiếng Việt. Bạn có thể bấm <strong>“Sao chép khung từ bản VI”</strong> bên dưới rồi dịch nội dung.
        </div>
      )}

      {/* Toolbar: Presets & Copy VI */}
      <div className="p-3.5 rounded-[10px] border border-orange-200/80 bg-orange-50/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700">
            <Sparkles size={14} /> Khung mẫu nhanh:
          </span>
          {(
            [
              ['technical', 'Tư vấn / BIM'],
              ['sustainability', 'Phát triển bền vững'],
              ['process', 'Quy trình / Đánh giá'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className="px-2.5 py-1 rounded-[8px] border border-orange-200 bg-white text-orange-700 hover:bg-orange-100 text-xs font-semibold cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>

        {locale === 'en' && fallbackViConfig && (
          <button
            type="button"
            onClick={() => onChangeConfig(fallbackViConfig)}
            className="px-3 py-1 rounded-[8px] border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            Sao chép khung từ bản VI
          </button>
        )}
      </div>

      {/* Global Landing Options */}
      <div className="flex flex-wrap gap-5 text-xs font-semibold text-slate-700 px-1">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.showStickyNav !== false}
            onChange={(e) => commit({ ...config, showStickyNav: e.target.checked })}
            className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
          Hiển thị thanh mục lục dính (Sticky Nav)
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.showRelatedServices !== false}
            onChange={(e) => commit({ ...config, showRelatedServices: e.target.checked })}
            className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
          Hiển thị mục dịch vụ khác cuối trang
        </label>
      </div>

      {/* Hero Editor */}
      <ServiceHeroEditorCard
        hero={config.hero}
        onChange={(hero) => commit({ ...config, hero })}
        onPickImage={openMediaPicker}
      />

      {/* Ordered Block List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Danh sách Block nội dung ({config.blocks.length})
          </h4>
        </div>

        {config.blocks.map((block, idx) => {
          const meta = SERVICE_BLOCK_META[block.type];
          const displayTitle =
            block.type === 'contact_cta'
              ? `${block.titleLine1} ${block.titleLine2}`.trim() || 'Liên hệ tư vấn'
              : block.title || meta.labelVi;

          return (
            <div
              key={block.id}
              className={`rounded-[10px] border p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                block.visible === false
                  ? 'border-slate-200 bg-slate-50 opacity-70'
                  : 'border-slate-200 bg-white hover:border-orange-300'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-[6px] bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold">
                    {meta.labelVi}
                  </span>
                  <span className="px-2 py-0.5 rounded-[6px] bg-slate-100 text-slate-600 text-[11px] font-semibold">
                    Nền: {SURFACE_LABELS[block.surface] ?? block.surface}
                  </span>
                  {block.navLabel && (
                    <span className="px-2 py-0.5 rounded-[6px] bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold">
                      #{block.navLabel}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900 truncate">{displayTitle}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveBlock(idx, -1)}
                  disabled={idx === 0}
                  title="Lên trên"
                  className="p-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => moveBlock(idx, 1)}
                  disabled={idx === config.blocks.length - 1}
                  title="Xuống dưới"
                  className="p-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commit({
                      ...config,
                      blocks: config.blocks.map((b, i) =>
                        i === idx ? { ...b, visible: b.visible === false } : b,
                      ),
                    })
                  }
                  title={block.visible === false ? 'Hiện block' : 'Ẩn block'}
                  className="p-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {block.visible === false ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => duplicateBlock(block)}
                  title="Nhân bản"
                  className="p-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Copy size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBlock(block)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Edit3 size={13} /> Sửa
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commit({ ...config, blocks: config.blocks.filter((_, i) => i !== idx) })
                  }
                  title="Xóa block"
                  className="p-1.5 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Block Menu */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowAddMenu((v) => !v)}
          className="w-full py-2.5 rounded-[10px] border-2 border-dashed border-orange-300 bg-orange-50/40 hover:bg-orange-50 text-orange-700 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Plus size={16} /> Thêm Block mới
        </button>

        {showAddMenu && (
          <div className="mt-2 p-3 rounded-[10px] border border-slate-200 bg-white shadow-lg grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(SERVICE_BLOCK_META) as ServiceLandingBlockType[]).map((type) => {
              const meta = SERVICE_BLOCK_META[type];
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    const created = createEmptyBlock(type);
                    commit({ ...config, blocks: [...config.blocks, created] });
                    setShowAddMenu(false);
                    setEditingBlock(created);
                  }}
                  className="p-3 rounded-[8px] border border-slate-200 hover:border-orange-300 hover:bg-orange-50/60 text-left cursor-pointer transition-colors"
                >
                  <span className="block text-xs font-bold text-slate-900">{meta.labelVi}</span>
                  <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {meta.descVi}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ServiceBlockEditorModal
        block={editingBlock}
        onClose={() => setEditingBlock(null)}
        onSave={(updated) => {
          commit({
            ...config,
            blocks: config.blocks.map((b) => (b.id === editingBlock?.id ? updated : b)),
          });
        }}
        onPickImage={openMediaPicker}
      />

      {pickerState && (
        <PageMediaPickerModal
          currentId={pickerState.currentUrl}
          returnValue="url"
          locale={locale}
          defaultFolder="services"
          onClose={() => setPickerState(null)}
          onConfirm={(url) => {
            if (url) pickerState.apply(url);
            setPickerState(null);
          }}
        />
      )}
    </div>
  );
}
