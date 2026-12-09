import React, { useCallback } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import { getPageBuilderMediaSpec } from '../../pageBuilderMediaSpecs';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { resolvePreviewImageUrl } from './drawerUtils';
import { reorderArray, useDrawerDragReorder } from './useDrawerDragReorder';

interface HeroSlidesDrawerTabProps {
  heroSection: PageBuilderSection;
  activeHeroSlide: number;
  mediaImages: CmsMediaPickerItem[];
  onSelectSection: (sectionId: string) => void;
  onActiveHeroSlideChange: (index: number) => void;
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
}

export const HeroSlidesDrawerTab: React.FC<HeroSlidesDrawerTabProps> = ({
  heroSection,
  activeHeroSlide,
  mediaImages,
  onSelectSection,
  onActiveHeroSlideChange,
  onUpdateSectionConfig,
  onPickImage,
}) => {
  const isValidSlides = Array.isArray(heroSection.config.slides);
  const slidesArr = isValidSlides
    ? (heroSection.config.slides as Array<Record<string, PageBuilderConfigValue>>)
    : [];
  const tickerArr = Array.isArray(heroSection.config.tickerItems)
    ? heroSection.config.tickerItems
    : [];

  const handleReorderSlides = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const next = reorderArray(slidesArr, fromIndex, toIndex);
      onUpdateSectionConfig(heroSection.id, ['slides'], next);
      if (activeHeroSlide === fromIndex) {
        onActiveHeroSlideChange(toIndex);
      } else if (fromIndex < activeHeroSlide && activeHeroSlide <= toIndex) {
        onActiveHeroSlideChange(activeHeroSlide - 1);
      } else if (toIndex <= activeHeroSlide && activeHeroSlide < fromIndex) {
        onActiveHeroSlideChange(activeHeroSlide + 1);
      }
    },
    [activeHeroSlide, heroSection.id, onActiveHeroSlideChange, onUpdateSectionConfig, slidesArr]
  );

  const handleReorderTickers = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const next = reorderArray(tickerArr, fromIndex, toIndex);
      onUpdateSectionConfig(heroSection.id, ['tickerItems'], next);
    },
    [heroSection.id, onUpdateSectionConfig, tickerArr]
  );

  const slideDrag = useDrawerDragReorder(handleReorderSlides);
  const tickerDrag = useDrawerDragReorder(handleReorderTickers);
  const slideSpec = getPageBuilderMediaSpec(heroSection.sectionKey, ['slides', 0, 'backgroundImageId']);

  if (!isValidSlides) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Danh sách Slide mở đầu ({slidesArr.length} Slide)
          </h3>
          <p className="text-xs text-slate-500">
            Nhấp vào từng Slide để xem ngay trên Canvas, kéo thả để đổi vị trí, đổi ảnh nền hoặc sửa tiêu đề / mô tả.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const nextSlides = [
              ...slidesArr,
              {
                title: 'Slide mới — Giải pháp số CIC',
                subtitle: 'Nhập thông điệp mô tả ngắn gọn cho slide.',
                sub: 'Nhập thông điệp mô tả ngắn gọn cho slide.',
                backgroundImageId: '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
                img: '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
              },
            ];
            onUpdateSectionConfig(heroSection.id, ['slides'], nextSlides);
            onActiveHeroSlideChange(nextSlides.length - 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm Slide mới
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {slidesArr.map((slide, idx) => {
          const rawImg = String(slide?.backgroundImageId || slide?.img || slide?.image || '');
          const imgSrc =
            resolvePreviewImageUrl(rawImg, mediaImages) ||
            '/banner_hero/doi_tac_cong_nghe_chien_luoc.png';
          const isActiveSlide = activeHeroSlide === idx;

          return (
            <div
              key={idx}
              {...slideDrag.getItemProps(idx)}
              onClick={() => {
                onSelectSection(heroSection.id);
                onActiveHeroSlideChange(idx);
              }}
              className={`flex flex-col overflow-hidden rounded-xl border bg-white transition dark:bg-slate-950 cursor-pointer ${
                isActiveSlide
                  ? 'border-orange-500 ring-2 ring-orange-500/20'
                  : 'border-slate-200 hover:border-orange-300 dark:border-slate-800'
              } ${slideDrag.getItemDragClassName(idx)}`}
            >
              <div className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                <img
                  src={imgSrc}
                  alt={`Slide ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
                <span
                  data-drag-handle="true"
                  title="Kéo để sắp xếp thứ tự Slide"
                  className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold shadow-xs cursor-grab active:cursor-grabbing ${
                    isActiveSlide
                      ? 'bg-orange-600 text-white'
                      : 'border border-slate-200/80 bg-white/95 text-slate-700 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100'
                  }`}
                >
                  <GripVertical className="h-3 w-3 opacity-80" />
                  <span>Slide {idx + 1} {isActiveSlide ? '• Đang xem' : ''}</span>
                </span>

                <div className="absolute right-2 top-2 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReorderSlides(idx, idx - 1);
                    }}
                    className="rounded border border-slate-200/80 bg-white/95 p-1 text-slate-700 shadow-xs transition-colors hover:border-orange-600 hover:bg-orange-600 hover:text-white disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 cursor-pointer"
                    title="Đưa lên trước"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slidesArr.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReorderSlides(idx, idx + 1);
                    }}
                    className="rounded border border-slate-200/80 bg-white/95 p-1 text-slate-700 shadow-xs transition-colors hover:border-orange-600 hover:bg-orange-600 hover:text-white disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 cursor-pointer"
                    title="Đưa ra sau"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPickImage(heroSection.id, ['slides', idx, 'backgroundImageId'], rawImg);
                  }}
                  className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-md hover:border-orange-600 hover:bg-orange-600 hover:text-white cursor-pointer"
                >
                  <ImageIcon className="h-3 w-3" />
                  Đổi ảnh Slide {idx + 1}
                </button>
                {slideSpec && (
                  <span
                    title={slideSpec.tip}
                    className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-md border border-slate-200/90 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  >
                    {slideSpec.shortBadge}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={String(slide?.title ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
                  onChange={(e) =>
                    onUpdateSectionConfig(heroSection.id, ['slides', idx, 'title'], e.target.value)
                  }
                  placeholder="Tiêu đề chính Slide..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <textarea
                  rows={2}
                  value={String(slide?.subtitle ?? slide?.sub ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
                  onChange={(e) =>
                    onUpdateSectionConfig(
                      heroSection.id,
                      ['slides', idx, 'subtitle'],
                      e.target.value
                    )
                  }
                  placeholder="Mô tả ngắn dưới tiêu đề..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
                <div className="mt-auto flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={slidesArr.length <= 1}
                    onClick={() => {
                      const next = slidesArr.filter((_, i) => i !== idx);
                      onUpdateSectionConfig(heroSection.id, ['slides'], next);
                      onActiveHeroSlideChange(Math.max(0, Math.min(activeHeroSlide, next.length - 1)));
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-30 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Xóa Slide
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hot News Ticker Quick Editor */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
            Dòng chữ chạy Tin nóng (HOT NEWS dưới chân Hero)
          </span>
          <button
            type="button"
            onClick={() => {
              const curr = [...tickerArr, 'Thông báo tin tức nổi bật mới của CIC'];
              onUpdateSectionConfig(heroSection.id, ['tickerItems'], curr);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-orange-700 ring-1 ring-slate-200 hover:bg-orange-50 dark:bg-slate-900 dark:text-orange-300 dark:ring-slate-700 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Thêm tin chạy
          </button>
        </div>
        <div className="space-y-1.5">
          {tickerArr.map((txt, tIdx, arr) => (
            <div
              key={tIdx}
              {...tickerDrag.getItemProps(tIdx)}
              className={`flex items-center gap-2 rounded-lg border border-transparent p-0.5 transition ${tickerDrag.getItemDragClassName(tIdx)}`}
            >
              <span
                data-drag-handle="true"
                title="Kéo để sắp xếp thứ tự tin chạy"
                className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
              <input
                type="text"
                value={String(txt)}
                onChange={(e) => {
                  const next = [...arr];
                  next[tIdx] = e.target.value;
                  onUpdateSectionConfig(heroSection.id, ['tickerItems'], next);
                }}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const next = arr.filter((_, i) => i !== tIdx);
                  onUpdateSectionConfig(heroSection.id, ['tickerItems'], next);
                }}
                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
