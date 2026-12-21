'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  createBlockId,
  createDefaultLandingConfig,
  createEmptyBlock,
  parseServiceLandingConfig,
  type ServiceLandingBlock,
  type ServiceLandingBlockType,
  type ServiceLandingConfig,
} from '@/features/services/domain/serviceLandingContract';
import { ServiceLandingView } from '@/web/features/services/landing/ServiceLandingView';
import type { ServiceDetail } from '@/web/features/services/types';
import { PageMediaPickerModal } from '../../static_pages/PageMediaPickerModal';
import { mapProductOptionToPreviewProduct } from '../servicePreviewMapper';
import type { ServiceItem } from '../types';
import { ServiceAddBlockPopover } from './ServiceAddBlockPopover';
import { ServiceLandingDrawer } from './ServiceLandingDrawer';

interface ServiceLandingVisualStudioProps {
  formData: ServiceItem;
  locale: 'vi' | 'en';
  rawConfig: string;
  fallbackViConfig?: string;
  productOptions?: Array<{ id: string; label: string; image?: string; published?: boolean }>;
  onChangeLocale?: (next: 'vi' | 'en') => void;
  onChangeConfig: (serialized: string) => void;
}

export function ServiceLandingVisualStudio({
  formData,
  locale,
  rawConfig,
  fallbackViConfig,
  productOptions = [],
  onChangeLocale,
  onChangeConfig,
}: ServiceLandingVisualStudioProps) {
  const hasSavedConfig = useMemo(() => Boolean(parseServiceLandingConfig(rawConfig)), [rawConfig]);
  const serviceTitle = locale === 'en' ? formData.title_en || formData.title : formData.title;
  const serviceSummary =
    locale === 'en' ? formData.summary_en || formData.summary : formData.summary;

  const config = useMemo<ServiceLandingConfig>(() => {
    const parsed = parseServiceLandingConfig(rawConfig);
    if (parsed) return parsed;
    return createDefaultLandingConfig({
      title: serviceTitle,
      summary: serviceSummary,
      image: formData.thumbnail_url,
      preset: 'technical',
    });
  }, [rawConfig, serviceTitle, serviceSummary, formData.thumbnail_url]);

  const [selectedId, setSelectedId] = useState<'hero' | string | null>(null);
  const [dockSide, setDockSide] = useState<'right' | 'left'>('right');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [insertIndex, setInsertIndex] = useState<number | null>(null);
  const [pickerState, setPickerState] = useState<{
    currentUrl: string;
    apply: (url: string) => void;
  } | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement>(null);

  // Lock body scroll in fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  const commit = (next: ServiceLandingConfig) => {
    onChangeConfig(JSON.stringify(next));
  };

  const applyPreset = (preset: 'technical' | 'sustainability' | 'process') => {
    setSelectedId(null);
    commit(
      createDefaultLandingConfig({
        title: serviceTitle,
        summary: serviceSummary,
        image: formData.thumbnail_url,
        preset,
      }),
    );
  };

  const handleSelectSection = (id: 'hero' | string) => {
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
      blocks: config.blocks.map((b, i) => (i === index ? { ...b, visible: b.visible === false } : b)),
    });
  };

  const duplicateBlock = (index: number) => {
    const source = config.blocks[index];
    if (!source) return;
    const cloned = JSON.parse(JSON.stringify(source)) as ServiceLandingBlock;
    cloned.id = createBlockId(source.type.slice(0, 4));
    const next = [...config.blocks];
    next.splice(index + 1, 0, cloned);
    commit({ ...config, blocks: next });
    setSelectedId(cloned.id);
  };

  const deleteBlock = (index: number) => {
    const removed = config.blocks[index];
    commit({ ...config, blocks: config.blocks.filter((_, i) => i !== index) });
    if (removed && selectedId === removed.id) {
      setSelectedId(null);
    }
  };

  const handleInsertBlock = (type: ServiceLandingBlockType) => {
    const created = createEmptyBlock(type);
    const next = [...config.blocks];
    const pos =
      insertIndex === null || insertIndex > next.length ? next.length : Math.max(0, insertIndex);
    next.splice(pos, 0, created);
    commit({ ...config, blocks: next });
    setInsertIndex(null);
    setSelectedId(created.id);
  };

  const openMediaPicker = (currentUrl: string, apply: (url: string) => void) => {
    setPickerState({ currentUrl, apply });
  };

  const previewService = useMemo<ServiceDetail>(
    () => ({
      id: String(formData.id || 'preview'),
      slug: formData.slug,
      title: serviceTitle,
      tagline: serviceSummary,
      shortDesc: serviceSummary,
      category: 'Dịch vụ CIC',
      image: formData.thumbnail_url,
      htmlContent: formData.description,
      relatedProductIds: (formData.related_product_ids ?? [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0),
      layoutMode: 'landing',
      themeAccent: formData.theme_accent ?? 'orange',
      cardVisualPreset: formData.card_visual_preset ?? 'image',
      landingConfig: config,
    }),
    [formData, serviceTitle, serviceSummary, config],
  );

  const previewProducts = useMemo(
    () =>
      productOptions
        .filter((opt) => opt.published !== false)
        .map(mapProductOptionToPreviewProduct)
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [productOptions],
  );

  const shellClass = isFullscreen
    ? 'fixed inset-0 z-[65] bg-slate-100 flex flex-col'
    : 'rounded-[12px] border border-slate-200 bg-slate-100 overflow-hidden shadow-2xs flex flex-col';

  return (
    <div className={shellClass} data-studio-root="true">
      {/* Studio Toolbar (Strictly Light Mode — no dark/black buttons) */}
      <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {isFullscreen && (
            <span className="px-2.5 py-1 rounded-[6px] bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold max-w-[200px] truncate">
              {serviceTitle || 'Landing Dịch vụ'}
            </span>
          )}

          {/* Viewport Switch */}
          <div className="inline-flex rounded-[8px] p-0.5 bg-slate-100 border border-slate-200 gap-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer transition-colors ${
                viewport === 'desktop'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-orange-600'
              }`}
            >
              <Monitor size={13} />
              <span>Desktop 100%</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer transition-colors ${
                viewport === 'mobile'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-orange-600'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile</span>
            </button>
          </div>

          {isFullscreen && onChangeLocale && (
            <div className="inline-flex rounded-[8px] p-0.5 bg-slate-100 border border-slate-200 gap-0.5">
              {(['vi', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLocale(lang)}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-bold cursor-pointer ${
                    locale === lang
                      ? 'bg-orange-600 text-white'
                      : 'bg-white text-slate-600 hover:text-orange-600'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          {/* Presets */}
          <div className="inline-flex items-center gap-1">
            <Sparkles size={13} className="text-orange-600 shrink-0" />
            <select
              aria-label="Áp dụng khung mẫu nhanh"
              defaultValue=""
              onChange={(e) => {
                const val = e.target.value as 'technical' | 'sustainability' | 'process' | '';
                if (val) {
                  applyPreset(val);
                  e.target.value = '';
                }
              }}
              className="px-2 py-1 rounded-[8px] border border-orange-200 bg-orange-50/70 text-orange-800 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              <option value="">Khung mẫu nhanh...</option>
              <option value="technical">Tư vấn / BIM</option>
              <option value="sustainability">Phát triển bền vững</option>
              <option value="process">Quy trình / Đánh giá</option>
            </select>
          </div>

          {locale === 'en' && fallbackViConfig && (
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                onChangeConfig(fallbackViConfig);
              }}
              className="px-2.5 py-1 rounded-[8px] border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              Sao chép khung từ bản VI
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showStickyNav !== false}
              onChange={(e) => commit({ ...config, showStickyNav: e.target.checked })}
              className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
            Mục lục dính
          </label>
          <label className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showRelatedServices !== false}
              onChange={(e) => commit({ ...config, showRelatedServices: e.target.checked })}
              className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
            Dịch vụ khác
          </label>

          <button
            type="button"
            onClick={() => setInsertIndex(config.blocks.length)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={13} />
            <span>Thêm Block</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}</span>
          </button>
        </div>
      </div>

      {/* Helpful tip strip */}
      <div className="px-3.5 py-1.5 bg-orange-50/70 border-b border-orange-200/70 text-[11px] text-orange-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span>
          Bấm trực tiếp vào <strong>Hero</strong> hoặc bất kỳ <strong>Block</strong> nào bên dưới để mở bảng chỉnh sửa nổi (không làm co trang).
        </span>
        <span className="font-semibold text-orange-700">
          {config.blocks.length} block
        </span>
      </div>

      {locale === 'en' && !hasSavedConfig && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs font-medium shrink-0">
          Phiên bản Tiếng Anh (EN) hiện chưa có cấu hình riêng — đang dùng khung mặc định. Hãy bấm{' '}
          <strong>&ldquo;Sao chép khung từ bản VI&rdquo;</strong> để giữ nguyên bố cục rồi dịch nội dung.
        </div>
      )}

      {/* Full-Width Live Canvas (100% width in Desktop mode!) */}
      <div
        ref={canvasScrollRef}
        data-studio-canvas="true"
        className={`flex-1 overflow-y-auto ${
          isFullscreen ? '' : 'max-h-[78vh]'
        }`}
      >
        <div
          className={
            viewport === 'desktop'
              ? 'w-full bg-white'
              : 'w-[390px] max-w-full mx-auto my-6 rounded-[24px] border-4 border-slate-300 shadow-xl overflow-hidden bg-white'
          }
        >
          <ServiceLandingView
            service={previewService}
            allServices={[]}
            relatedProducts={previewProducts}
            locale={locale}
            hotline="024 3976 1381"
            email="info@cic.com.vn"
            studio={{
              selectedId,
              onSelect: handleSelectSection,
              onMoveBlock: moveBlock,
              onToggleVisible: toggleBlockVisible,
              onDuplicateBlock: duplicateBlock,
              onDeleteBlock: deleteBlock,
              onRequestInsertAt: (idx) => setInsertIndex(idx),
            }}
          />
        </div>
      </div>

      {/* Floating Side Drawer (never pushes canvas width!) */}
      <ServiceLandingDrawer
        selectedId={selectedId}
        hero={config.hero}
        blocks={config.blocks}
        dockSide={dockSide}
        onToggleDockSide={() => setDockSide((s) => (s === 'right' ? 'left' : 'right'))}
        onSelect={handleSelectSection}
        onClose={() => setSelectedId(null)}
        onChangeHero={(hero) => commit({ ...config, hero })}
        onChangeBlock={(idx, updated) =>
          commit({
            ...config,
            blocks: config.blocks.map((b, i) => (i === idx ? updated : b)),
          })
        }
        onToggleBlockVisible={toggleBlockVisible}
        onPickImage={openMediaPicker}
      />

      {/* Insert Block Picker */}
      <ServiceAddBlockPopover
        open={insertIndex !== null}
        insertIndex={insertIndex}
        totalBlocks={config.blocks.length}
        onClose={() => setInsertIndex(null)}
        onPick={handleInsertBlock}
      />

      {/* Media Picker (z-[90] sits above both Fullscreen z-[65] and Drawer z-[75]) */}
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
