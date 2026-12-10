import React, { useCallback } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import {
  ABOUT_OFFERING_DEFAULT_IMAGES,
  ABOUT_OFFERING_ICON_OPTIONS,
  ABOUT_OFFERING_ICON_ORDER,
  type AboutOfferingIconKey,
} from '@/shared/page-content/aboutOfferingsDefaults';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import { getPageBuilderMediaSpec } from '../../pageBuilderMediaSpecs';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { resolvePreviewImageUrl } from './drawerUtils';
import { reorderArray, useDrawerDragReorder } from './useDrawerDragReorder';

interface OfferingsDrawerTabProps {
  section: PageBuilderSection;
  mediaImages: CmsMediaPickerItem[];
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
}

export const OfferingsDrawerTab: React.FC<OfferingsDrawerTabProps> = ({
  section,
  mediaImages,
  onUpdateSectionConfig,
  onPickImage,
}) => {
  const items = Array.isArray(section.config.items)
    ? (section.config.items as Array<Record<string, PageBuilderConfigValue>>)
    : [];

  const moveItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || toIndex < 0 || toIndex >= items.length) return;
      onUpdateSectionConfig(section.id, ['items'], reorderArray(items, fromIndex, toIndex));
    },
    [items, onUpdateSectionConfig, section.id]
  );

  const drag = useDrawerDragReorder(moveItem);
  const offeringsSpec = getPageBuilderMediaSpec(section.sectionKey, ['items', 0, 'imageId']);

  const removeItem = (targetIndex: number) => {
    onUpdateSectionConfig(
      section.id,
      ['items'],
      items.filter((_, idx) => idx !== targetIndex)
    );
  };

  const addItem = () => {
    onUpdateSectionConfig(section.id, ['items'], [
      ...items,
      {
        title: 'Dịch vụ / giải pháp mới',
        desc: 'Mô tả ngắn gọn giá trị giải pháp mang lại cho khách hàng.',
        icon: 'compass',
        imageId: ABOUT_OFFERING_DEFAULT_IMAGES[items.length % ABOUT_OFFERING_DEFAULT_IMAGES.length],
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Sản phẩm &amp; Dịch vụ cung cấp ({items.length} khối)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chỉnh sửa ảnh minh họa, tiêu đề, mô tả, biểu tượng, hoặc kéo thả / dùng nút mũi tên để sắp xếp thứ tự trên trang Giới thiệu.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm khối
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((item, idx) => {
          const fallbackIcon = ABOUT_OFFERING_ICON_ORDER[idx % ABOUT_OFFERING_ICON_ORDER.length];
          const selectedIcon =
            typeof item?.icon === 'string' &&
            ABOUT_OFFERING_ICON_OPTIONS.some((opt) => opt.value === item.icon)
              ? (item.icon as AboutOfferingIconKey)
              : fallbackIcon;
          const fallbackImg =
            ABOUT_OFFERING_DEFAULT_IMAGES[idx % ABOUT_OFFERING_DEFAULT_IMAGES.length];
          const rawImg =
            typeof item?.imageId === 'string' && item.imageId.trim()
              ? item.imageId.trim()
              : typeof item?.image === 'string' && item.image.trim()
                ? item.image.trim()
                : fallbackImg;
          const imgSrc = resolvePreviewImageUrl(rawImg, mediaImages) || fallbackImg;

          return (
            <div
              key={idx}
              {...drag.getItemProps(idx)}
              className={`space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition dark:border-slate-800 dark:bg-slate-950 ${drag.getItemDragClassName(idx)}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    data-drag-handle="true"
                    title="Kéo để sắp xếp thứ tự"
                    className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-1.5 text-xs font-extrabold text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/50 dark:text-orange-300">
                    #{idx + 1}
                  </span>
                  <select
                    value={selectedIcon}
                    onChange={(e) =>
                      onUpdateSectionConfig(section.id, ['items', idx, 'icon'], e.target.value)
                    }
                    aria-label={`Biểu tượng khối #${idx + 1}`}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                  >
                    {ABOUT_OFFERING_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-700 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    title="Di chuyển lên"
                    aria-label={`Di chuyển khối #${idx + 1} lên`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-700 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    title="Di chuyển xuống"
                    aria-label={`Di chuyển khối #${idx + 1} xuống`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="rounded-lg p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    title="Xóa khối"
                    aria-label={`Xóa khối #${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative aspect-[2.05/1] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <img src={imgSrc} alt="" className="h-full w-full object-cover" />
                {offeringsSpec && (
                  <span
                    title={offeringsSpec.tip}
                    className="pointer-events-none absolute left-1.5 top-1.5 rounded border border-slate-200/90 bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  >
                    {offeringsSpec.compactBadge}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onPickImage(section.id, ['items', idx, 'imageId'], rawImg)
                  }
                  className="absolute bottom-1.5 right-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs transition hover:border-orange-600 hover:bg-orange-600 hover:text-white dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:border-orange-500 dark:hover:bg-orange-600 dark:hover:text-white cursor-pointer"
                >
                  Đổi ảnh
                </button>
              </div>

              <input
                type="text"
                value={String(item?.title ?? '')}
                onChange={(e) =>
                  onUpdateSectionConfig(section.id, ['items', idx, 'title'], e.target.value)
                }
                placeholder="Tiêu đề khối sản phẩm / dịch vụ"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />

              <textarea
                rows={3}
                value={String(item?.desc ?? '')}
                onChange={(e) =>
                  onUpdateSectionConfig(section.id, ['items', idx, 'desc'], e.target.value)
                }
                placeholder="Mô tả chi tiết giải pháp / dịch vụ"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
