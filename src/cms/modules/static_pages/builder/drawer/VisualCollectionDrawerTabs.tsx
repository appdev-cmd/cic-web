import React, { useCallback } from 'react';
import { Award, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import { getPageBuilderMediaSpec } from '../../pageBuilderMediaSpecs';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { resolvePreviewImageUrl } from './drawerUtils';
import { reorderArray, useDrawerDragReorder } from './useDrawerDragReorder';

interface CollectionEditorProps {
  section: PageBuilderSection;
  mediaImages: CmsMediaPickerItem[];
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
}

export const EcosystemDrawerTab: React.FC<CollectionEditorProps> = ({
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
    [ecosystemSection.id, items, onUpdateSectionConfig]
  );

  const drag = useDrawerDragReorder(handleReorder);
  const ecoSpec = getPageBuilderMediaSpec(ecosystemSection.sectionKey, ['items', 0, 'imageId']);

  if (!Array.isArray(ecosystemSection.config.items)) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Hệ sinh thái công nghệ ({items.length} giải pháp)
          </h3>
          <p className="text-xs text-slate-500">
            Kéo thả để đổi thứ tự hoặc sửa nhanh ảnh minh họa, nhãn, tiêu đề và mô tả từng thẻ giải pháp.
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
              },
            ];
            onUpdateSectionConfig(ecosystemSection.id, ['items'], next);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm giải pháp
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item, idx) => {
          const rawImg = String(item?.imageId || item?.image || '');
          const imgSrc =
            resolvePreviewImageUrl(rawImg, mediaImages) ||
            '/banner_hero/He_sinh_thai_giai_phap_so.png';
          return (
            <div
              key={String(item?.id ?? idx)}
              {...drag.getItemProps(idx)}
              className={`flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition dark:border-slate-800 dark:bg-slate-950 ${drag.getItemDragClassName(idx)}`}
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
                  <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-1.5 text-[11px] font-extrabold text-orange-700">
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
                        onUpdateSectionConfig(
                          ecosystemSection.id,
                          ['items', idx, 'badge'],
                          e.target.value
                        )
                      }
                      placeholder="Nhãn..."
                      className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-orange-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={String(item?.title ?? '')}
                      onChange={(e) =>
                        onUpdateSectionConfig(
                          ecosystemSection.id,
                          ['items', idx, 'title'],
                          e.target.value
                        )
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
                        e.target.value
                      )
                    }
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AwardsDrawerTab: React.FC<CollectionEditorProps> = ({
  section: awardsSection,
  mediaImages,
  onUpdateSectionConfig,
  onPickImage,
}) => {
  const items = Array.isArray(awardsSection.config.items)
    ? (awardsSection.config.items as Array<Record<string, PageBuilderConfigValue>>)
    : [];

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      if (awardsSection.sectionKey === 'about.awards' && awardsSection.config.syncWithHome !== false) {
        onUpdateSectionConfig(awardsSection.id, ['syncWithHome'], false);
      }
      onUpdateSectionConfig(awardsSection.id, ['items'], reorderArray(items, fromIndex, toIndex));
    },
    [awardsSection.config.syncWithHome, awardsSection.id, awardsSection.sectionKey, items, onUpdateSectionConfig]
  );

  const drag = useDrawerDragReorder(handleReorder);
  const awardSpec = getPageBuilderMediaSpec(awardsSection.sectionKey, ['items', 0, 'imageId']);

  return (
    <div className="space-y-4">
      {awardsSection.sectionKey === 'about.awards' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50/60 px-3.5 py-2.5 text-xs dark:border-orange-900/40 dark:bg-slate-800">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {awardsSection.config.syncWithHome !== false
              ? 'Đang tự động đồng bộ danh sách Giải thưởng từ Trang chủ.'
              : 'Đang sử dụng danh sách Giải thưởng riêng cho trang Giới thiệu.'}
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateSectionConfig(
                awardsSection.id,
                ['syncWithHome'],
                awardsSection.config.syncWithHome === false
              )
            }
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-orange-700 ring-1 ring-orange-300 hover:bg-orange-100 dark:bg-slate-900 dark:text-orange-300 dark:ring-orange-800 dark:hover:bg-orange-950/60 cursor-pointer"
          >
            {awardsSection.config.syncWithHome !== false
              ? 'Chuyển sang chỉnh riêng'
              : 'Đồng bộ theo Trang chủ'}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Danh sách Giải thưởng ({items.length})
          </h3>
          <p className="text-xs text-slate-500">Kéo thả các thẻ bên dưới để sắp xếp thứ tự hiển thị.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const curr = [...items, { name: 'Giải thưởng mới', imageId: '', img: '' }];
            if (awardsSection.sectionKey === 'about.awards') {
              onUpdateSectionConfig(awardsSection.id, ['syncWithHome'], false);
            }
            onUpdateSectionConfig(awardsSection.id, ['items'], curr);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm Giải thưởng
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map((item, idx) => {
          const rawImg = String(item?.img || item?.imageId || '');
          const imgSrc = resolvePreviewImageUrl(rawImg, mediaImages);
          return (
            <div
              key={idx}
              {...drag.getItemProps(idx)}
              className={`flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition dark:border-slate-800 dark:bg-slate-950 ${drag.getItemDragClassName(idx)}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <span
                    data-drag-handle="true"
                    title="Kéo để sắp xếp thứ tự"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded border border-orange-200 bg-orange-50 px-1 text-[10px] font-extrabold text-orange-700">
                    #{idx + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (awardsSection.sectionKey === 'about.awards' && awardsSection.config.syncWithHome !== false) {
                      onUpdateSectionConfig(awardsSection.id, ['syncWithHome'], false);
                    }
                    const next = items.filter((_, i) => i !== idx);
                    onUpdateSectionConfig(awardsSection.id, ['items'], next);
                  }}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  title="Xóa giải thưởng"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                {imgSrc ? (
                  <img src={imgSrc} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <Award className="h-8 w-8 text-slate-300" />
                )}
                {awardSpec && (
                  <span
                    title={awardSpec.tip}
                    className="pointer-events-none absolute left-1.5 top-1.5 rounded border border-slate-200/90 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  >
                    {awardSpec.shortBadge}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onPickImage(awardsSection.id, ['items', idx, 'imageId'], rawImg)
                  }
                  className="absolute bottom-1.5 right-1.5 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-800 shadow-xs transition-colors hover:border-orange-600 hover:bg-orange-600 hover:text-white dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-100 cursor-pointer"
                >
                  Đổi ảnh
                </button>
              </div>

              <input
                type="text"
                value={String(item?.name ?? '')}
                onChange={(e) =>
                  onUpdateSectionConfig(awardsSection.id, ['items', idx, 'name'], e.target.value)
                }
                placeholder="Tên giải thưởng..."
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PartnersDrawerTab: React.FC<CollectionEditorProps> = ({
  section: partnersSection,
  mediaImages,
  onUpdateSectionConfig,
  onPickImage,
}) => {
  const items = Array.isArray(partnersSection.config.items)
    ? (partnersSection.config.items as Array<Record<string, PageBuilderConfigValue>>)
    : [];

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      if (
        partnersSection.sectionKey === 'about.partners' &&
        partnersSection.config.syncWithHome !== false
      ) {
        onUpdateSectionConfig(partnersSection.id, ['syncWithHome'], false);
      }
      onUpdateSectionConfig(partnersSection.id, ['items'], reorderArray(items, fromIndex, toIndex));
    },
    [items, onUpdateSectionConfig, partnersSection.config.syncWithHome, partnersSection.id, partnersSection.sectionKey]
  );

  const drag = useDrawerDragReorder(handleReorder);
  const partnerSpec = getPageBuilderMediaSpec(partnersSection.sectionKey, ['items', 0, 'imageId']);
  const isHomeDualRow = partnersSection.sectionKey === 'home.partners';
  const partnerCount = items.filter((item) => item?.group !== 'client').length;
  const clientCount = items.filter((item) => item?.group === 'client').length;

  const appendPartnerItem = (group: 'partner' | 'client') => {
    const curr = [
      ...items,
      {
        id: `${group}_${Date.now()}`,
        name: group === 'client' ? 'Khách hàng mới' : 'Đối tác mới',
        imageId: '',
        logo: '',
        ...(isHomeDualRow ? { group } : {}),
      },
    ];
    if (partnersSection.sectionKey === 'about.partners') {
      onUpdateSectionConfig(partnersSection.id, ['syncWithHome'], false);
    }
    onUpdateSectionConfig(partnersSection.id, ['items'], curr);
  };

  return (
    <div className="space-y-4">
      {partnersSection.sectionKey === 'about.partners' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50/60 px-3.5 py-2.5 text-xs dark:border-orange-900/40 dark:bg-slate-800">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {partnersSection.config.syncWithHome !== false
              ? 'Đang tự động đồng bộ Logo đối tác từ Trang chủ.'
              : 'Đang sử dụng danh sách Logo đối tác riêng cho trang Giới thiệu.'}
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateSectionConfig(
                partnersSection.id,
                ['syncWithHome'],
                partnersSection.config.syncWithHome === false
              )
            }
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-orange-700 ring-1 ring-orange-300 hover:bg-orange-100 dark:bg-slate-900 dark:text-orange-300 dark:ring-orange-800 dark:hover:bg-orange-950/60 cursor-pointer"
          >
            {partnersSection.config.syncWithHome !== false
              ? 'Chuyển sang chỉnh riêng'
              : 'Đồng bộ theo Trang chủ'}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            {isHomeDualRow
              ? `Đối tác & Khách hàng (${items.length})`
              : `Logo Đối tác chiến lược (${items.length})`}
          </h3>
          <p className="text-xs text-slate-500">
            {isHomeDualRow
              ? `Hàng 1 · Đối tác toàn cầu (${partnerCount}) chạy ←  |  Hàng 2 · Khách hàng & VC Group (${clientCount}) chạy →`
              : 'Kéo thả các thẻ bên dưới để sắp xếp thứ tự logo hiển thị.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => appendPartnerItem('partner')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {isHomeDualRow ? 'Thêm Đối tác (Hàng 1)' : 'Thêm Logo đối tác'}
          </button>
          {isHomeDualRow && (
            <button
              type="button"
              onClick={() => appendPartnerItem('client')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm Khách hàng (Hàng 2)
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item, idx) => {
          const rawLogo = String(item?.logo || item?.imageId || '');
          const logoSrc = resolvePreviewImageUrl(rawLogo, mediaImages);
          const itemGroup: 'partner' | 'client' = item?.group === 'client' ? 'client' : 'partner';
          return (
            <div
              key={String(item?.id ?? idx)}
              {...drag.getItemProps(idx)}
              className={`flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 transition dark:border-slate-800 dark:bg-slate-950 ${drag.getItemDragClassName(idx)}`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <span
                    data-drag-handle="true"
                    title="Kéo để sắp xếp thứ tự"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                  <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded border border-orange-200 bg-orange-50 px-1 text-[10px] font-extrabold text-orange-700">
                    #{idx + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      partnersSection.sectionKey === 'about.partners' &&
                      partnersSection.config.syncWithHome !== false
                    ) {
                      onUpdateSectionConfig(partnersSection.id, ['syncWithHome'], false);
                    }
                    const next = items.filter((_, i) => i !== idx);
                    onUpdateSectionConfig(partnersSection.id, ['items'], next);
                  }}
                  className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  title="Xóa"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              {isHomeDualRow && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSectionConfig(
                      partnersSection.id,
                      ['items', idx, 'group'],
                      itemGroup === 'client' ? 'partner' : 'client'
                    )
                  }
                  title="Nhấn để chuyển hàng hiển thị"
                  className={`inline-flex w-full items-center justify-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                    itemGroup === 'client'
                      ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                      : 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                  }`}
                >
                  {itemGroup === 'client' ? 'Hàng 2 · Khách hàng' : 'Hàng 1 · Đối tác'}
                </button>
              )}

              <div className="relative flex h-20 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                {logoSrc ? (
                  <img src={logoSrc} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="text-[11px] font-bold text-slate-400">Chưa có Logo</span>
                )}
                {partnerSpec && (
                  <span
                    title={partnerSpec.tip}
                    className="pointer-events-none absolute left-1 top-1 rounded border border-slate-200/90 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  >
                    {partnerSpec.compactBadge}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onPickImage(partnersSection.id, ['items', idx, 'imageId'], rawLogo)
                  }
                  className="absolute bottom-1 right-1 rounded border border-slate-200 bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-800 shadow-xs transition-colors hover:border-orange-600 hover:bg-orange-600 hover:text-white dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-100 cursor-pointer"
                >
                  Đổi Logo
                </button>
              </div>

              <input
                type="text"
                value={String(item?.name ?? '')}
                onChange={(e) =>
                  onUpdateSectionConfig(
                    partnersSection.id,
                    ['items', idx, 'name'],
                    e.target.value
                  )
                }
                placeholder="Tên hãng..."
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
