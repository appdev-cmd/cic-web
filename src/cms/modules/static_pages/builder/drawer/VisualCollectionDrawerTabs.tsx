import React from 'react';
import { Award, Plus, Trash2 } from 'lucide-react';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import type { PageBuilderConfigValue, PageBuilderSection } from '../../pageBuilderTypes';
import { resolvePreviewImageUrl } from './drawerUtils';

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
  if (!Array.isArray(ecosystemSection.config.items)) return null;
  const items = ecosystemSection.config.items as Array<Record<string, PageBuilderConfigValue>>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Hệ sinh thái công nghệ ({items.length} giải pháp)
          </h3>
          <p className="text-xs text-slate-500">
            Sửa nhanh ảnh minh họa, nhãn, tiêu đề và mô tả từng thẻ giải pháp.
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
              className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <img src={imgSrc} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    onPickImage(ecosystemSection.id, ['items', idx, 'imageId'], rawImg)
                  }
                  className="absolute inset-x-1.5 bottom-1.5 rounded bg-white/95 py-1 text-[10px] font-extrabold text-slate-900 shadow hover:bg-orange-600 hover:text-white cursor-pointer"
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
                  <button
                    type="button"
                    onClick={() => {
                      const next = items.filter((_, i) => i !== idx);
                      onUpdateSectionConfig(ecosystemSection.id, ['items'], next);
                    }}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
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
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-orange-700 ring-1 ring-orange-300 hover:bg-orange-100 cursor-pointer"
          >
            {awardsSection.config.syncWithHome !== false
              ? 'Chuyển sang chỉnh riêng'
              : 'Đồng bộ theo Trang chủ'}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Danh sách Giải thưởng ({items.length})
        </h3>
        <button
          type="button"
          onClick={() => {
            const curr = [...items, { name: 'Giải thưởng mới', imageId: '', img: '' }];
            if (awardsSection.sectionKey === 'about.awards') {
              onUpdateSectionConfig(awardsSection.id, ['syncWithHome'], false);
            }
            onUpdateSectionConfig(awardsSection.id, ['items'], curr);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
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
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                {imgSrc ? (
                  <img src={imgSrc} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <Award className="h-8 w-8 text-slate-300" />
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
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={String(item?.name ?? '')}
                  onChange={(e) =>
                    onUpdateSectionConfig(awardsSection.id, ['items', idx, 'name'], e.target.value)
                  }
                  placeholder="Tên giải thưởng..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = items.filter((_, i) => i !== idx);
                    onUpdateSectionConfig(awardsSection.id, ['items'], next);
                  }}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                  title="Xóa giải thưởng"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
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
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-orange-700 ring-1 ring-orange-300 hover:bg-orange-100 cursor-pointer"
          >
            {partnersSection.config.syncWithHome !== false
              ? 'Chuyển sang chỉnh riêng'
              : 'Đồng bộ theo Trang chủ'}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Logo Đối tác chiến lược ({items.length})
        </h3>
        <button
          type="button"
          onClick={() => {
            const curr = [
              ...items,
              {
                id: `partner_${Date.now()}`,
                name: 'Đối tác mới',
                imageId: '',
                logo: '',
              },
            ];
            if (partnersSection.sectionKey === 'about.partners') {
              onUpdateSectionConfig(partnersSection.id, ['syncWithHome'], false);
            }
            onUpdateSectionConfig(partnersSection.id, ['items'], curr);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm Logo đối tác
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item, idx) => {
          const rawLogo = String(item?.logo || item?.imageId || '');
          const logoSrc = resolvePreviewImageUrl(rawLogo, mediaImages);
          return (
            <div
              key={String(item?.id ?? idx)}
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="relative flex h-20 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                {logoSrc ? (
                  <img src={logoSrc} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="text-[11px] font-bold text-slate-400">Chưa có Logo</span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onPickImage(partnersSection.id, ['items', idx, 'imageId'], rawLogo)
                  }
                  className="absolute bottom-1 right-1 rounded bg-slate-900/85 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-orange-600 cursor-pointer"
                >
                  Đổi Logo
                </button>
              </div>
              <div className="flex items-center gap-1">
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
                  className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = items.filter((_, i) => i !== idx);
                    onUpdateSectionConfig(partnersSection.id, ['items'], next);
                  }}
                  className="rounded p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                  title="Xóa"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
