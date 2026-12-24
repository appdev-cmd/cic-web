'use client';

import React, { useCallback } from 'react';
import { GripVertical, Link2, Plus, Trash2 } from 'lucide-react';
import { parseEcosystemStringList } from '@/shared/page-content/ecosystemItemNormalizer';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import { getPageBuilderMediaSpec } from '../../pageBuilderMediaSpecs';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { resolvePreviewImageUrl } from './drawerUtils';
import { reorderArray, useDrawerDragReorder } from './useDrawerDragReorder';

interface EcosystemDrawerTabProps {
  section: PageBuilderSection;
  mediaImages: CmsMediaPickerItem[];
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue,
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
}

export const EcosystemDrawerTab: React.FC<EcosystemDrawerTabProps> = ({
  section: ecosystemSection,
  mediaImages,
  onUpdateSectionConfig,
  onPickImage,
}) => {
  const items = Array.isArray(ecosystemSection.config.items)
    ? (ecosystemSection.config.items as Array<Record<string, PageBuilderConfigValue>>)
    : [];

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      onUpdateSectionConfig(ecosystemSection.id, ['items'], reorderArray(items, fromIndex, toIndex));
    },
    [ecosystemSection.id, items, onUpdateSectionConfig],
  );

  const drag = useDrawerDragReorder(handleReorder);
  const ecoSpec = getPageBuilderMediaSpec(ecosystemSection.sectionKey, ['items', 0, 'imageId']);

  if (!Array.isArray(ecosystemSection.config.items)) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Hệ sinh thái công nghệ ({items.length} giải pháp)
          </h3>
          <p className="text-xs text-slate-500">
            Kéo thả để đổi thứ tự; chỉnh ảnh (tỉ lệ 21:9), nhãn, tiêu đề, mô tả, 3 năng lực nổi bật, liên kết đích và giải pháp liên quan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = [
              ...items,
              {
                id: `eco_${Date.now()}`,
                badge: 'Giải pháp số',
                title: 'Giải pháp công nghệ mới',
                description: 'Mô tả ngắn gọn giá trị cốt lõi của giải pháp.',
                imageId: '/banner_hero/He_sinh_thai_giai_phap_so.png',
                link: '/products',
                capabilities: ['Năng lực 1', 'Năng lực 2', 'Năng lực 3'],
                relatedIds: [],
              },
            ];
            onUpdateSectionConfig(ecosystemSection.id, ['items'], next);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm giải pháp
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {items.map((item, idx) => {
          const itemId = String(item?.id ?? `eco-${idx + 1}`);
          const rawImg = String(item?.imageId || item?.image || '');
          const imgSrc =
            resolvePreviewImageUrl(rawImg, mediaImages) ||
            '/banner_hero/He_sinh_thai_giai_phap_so.png';
          const capabilities = parseEcosystemStringList(item?.capabilities);
          const relatedIds = parseEcosystemStringList(item?.relatedIds);
          const otherItems = items.filter((other) => String(other?.id ?? '') !== itemId);

          return (
            <div
              key={itemId}
              {...drag.getItemProps(idx)}
              className={`flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition dark:border-slate-800 dark:bg-slate-950 ${drag.getItemDragClassName(idx)}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    data-drag-handle="true"
                    title="Kéo để sắp xếp thứ tự"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                  <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-1.5 text-[11px] font-extrabold text-orange-700">
                    #{idx + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = items.filter((_, i) => i !== idx);
                    onUpdateSectionConfig(ecosystemSection.id, ['items'], next);
                  }}
                  className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  title="Xóa"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex gap-3">
                <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                  <img src={imgSrc} alt="" className="h-full w-full object-cover" />
                  {ecoSpec && (
                    <span
                      title={ecoSpec.tip}
                      className="pointer-events-none absolute left-1 top-1 rounded border border-slate-200/90 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                    >
                      {ecoSpec.compactBadge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onPickImage(ecosystemSection.id, ['items', idx, 'imageId'], rawImg)
                    }
                    className="absolute inset-x-1.5 bottom-1.5 rounded border border-slate-200 bg-white/95 py-1 text-[10px] font-extrabold text-slate-800 shadow hover:border-orange-600 hover:bg-orange-600 hover:text-white cursor-pointer"
                  >
                    Đổi ảnh
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={String(item?.badge ?? '')}
                      onChange={(e) =>
                        onUpdateSectionConfig(ecosystemSection.id, ['items', idx, 'badge'], e.target.value)
                      }
                      placeholder="Nhãn..."
                      className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-orange-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={String(item?.title ?? '')}
                      onChange={(e) =>
                        onUpdateSectionConfig(ecosystemSection.id, ['items', idx, 'title'], e.target.value)
                      }
                      placeholder="Tên giải pháp..."
                      className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={String(item?.description ?? item?.desc ?? '')}
                    onChange={(e) =>
                      onUpdateSectionConfig(
                        ecosystemSection.id,
                        ['items', idx, 'description'],
                        e.target.value,
                      )
                    }
                    placeholder="Mô tả ngắn..."
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                <div>
                  <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    <Link2 className="h-3 w-3 text-orange-600" />
                    <span>Đường dẫn chi tiết</span>
                  </label>
                  <input
                    type="text"
                    value={String(item?.link ?? '')}
                    onChange={(e) =>
                      onUpdateSectionConfig(ecosystemSection.id, ['items', idx, 'link'], e.target.value)
                    }
                    placeholder="/services/... hoặc /products..."
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Năng lực nổi bật (ngăn cách bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={capabilities.join(', ')}
                    onChange={(e) => {
                      const parsed = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      onUpdateSectionConfig(
                        ecosystemSection.id,
                        ['items', idx, 'capabilities'],
                        parsed as unknown as PageBuilderConfigValue,
                      );
                    }}
                    placeholder="Năng lực 1, Năng lực 2, Năng lực 3"
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>
              </div>

              {otherItems.length > 0 && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Giải pháp liên quan (chọn tối đa 3)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {otherItems.map((other) => {
                      const otherId = String(other?.id ?? '');
                      const selected = relatedIds.includes(otherId);
                      return (
                        <button
                          key={otherId}
                          type="button"
                          onClick={() => {
                            const nextRelated = selected
                              ? relatedIds.filter((id) => id !== otherId)
                              : [...relatedIds, otherId].slice(0, 3);
                            onUpdateSectionConfig(
                              ecosystemSection.id,
                              ['items', idx, 'relatedIds'],
                              nextRelated as unknown as PageBuilderConfigValue,
                            );
                          }}
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold border transition cursor-pointer ${
                            selected
                              ? 'bg-orange-600 border-orange-600 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-orange-300 hover:text-orange-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {String(other?.title ?? otherId)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
