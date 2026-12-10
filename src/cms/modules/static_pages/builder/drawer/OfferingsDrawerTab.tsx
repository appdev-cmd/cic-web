import React, { useCallback } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import {
  ABOUT_OFFERING_ICON_OPTIONS,
  ABOUT_OFFERING_ICON_ORDER,
  type AboutOfferingIconKey,
} from '@/shared/page-content/aboutOfferingsDefaults';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { reorderArray, useDrawerDragReorder } from './useDrawerDragReorder';

interface OfferingsDrawerTabProps {
  section: PageBuilderSection;
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
}

export const OfferingsDrawerTab: React.FC<OfferingsDrawerTabProps> = ({
  section,
  onUpdateSectionConfig,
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
            Chỉnh sửa tiêu đề, mô tả, biểu tượng, hoặc kéo thả / dùng nút mũi tên để sắp xếp thứ tự trên trang Giới thiệu.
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
                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-orange-50 px-1.5 text-xs font-extrabold text-orange-700 border border-orange-200">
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
