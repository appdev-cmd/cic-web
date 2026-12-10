import React, { useCallback } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock } from 'lucide-react';
import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import type {
  PageBuilderConfigValue,
  PageBuilderEntityOption,
  PageBuilderSection,
} from '../../pageBuilderTypes';
import { sectionDefinitions } from '../../pageBuilderRegistry';
import { ConfigField } from '../../editor/ConfigField';
import { HIDDEN_CONFIG_KEYS } from './drawerUtils';
import { useDrawerDragReorder } from './useDrawerDragReorder';

interface SectionLayoutDrawerTabProps {
  sections: PageBuilderSection[];
  selectedSectionId?: string;
  issues: Record<string, string[]>;
  onSelectSection: (sectionId: string) => void;
  onClose: () => void;
  onUpdateSectionStructure: (sectionId: string, action: 'toggle' | 'up' | 'down') => void;
  onReorderSection?: (fromSectionId: string, toSectionId: string) => void;
}

export const SectionLayoutDrawerTab: React.FC<SectionLayoutDrawerTabProps> = ({
  sections,
  selectedSectionId,
  issues,
  onSelectSection,
  onClose,
  onUpdateSectionStructure,
  onReorderSection,
}) => {
  const canMoveIndex = useCallback(
    (index: number) => {
      const sec = sections[index];
      if (!sec) return false;
      return Boolean(sectionDefinitions[sec.sectionKey]?.canMove);
    },
    [sections]
  );

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (!onReorderSection) return;
      const fromSec = sections[fromIndex];
      const toSec = sections[toIndex];
      if (!fromSec || !toSec) return;
      onReorderSection(fromSec.id, toSec.id);
    },
    [onReorderSection, sections]
  );

  const drag = useDrawerDragReorder(handleReorder, {
    canDrag: (idx) => Boolean(onReorderSection) && canMoveIndex(idx),
    canDrop: (fromIdx, toIdx) =>
      Boolean(onReorderSection) && canMoveIndex(fromIdx) && canMoveIndex(toIdx),
  });

  return (
    <div className="space-y-2">
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
        Bật/tắt hiển thị từng khu vực, kéo thả hoặc bấm mũi tên để đổi thứ tự xuất hiện trên trang. Nhấp vào tên khu vực để cuộn nhanh tới khu vực đó.
      </p>
      {sections.map((sec, idx) => {
        const def = sectionDefinitions[sec.sectionKey] ?? {
          label: sec.sectionKey,
          description: '',
        };
        const isSelected = sec.id === selectedSectionId;
        const isVisible = sec.visible !== false;
        const hasIssue = Boolean(issues[sec.id]?.length);
        const movable = Boolean(def.canMove);

        return (
          <div
            key={sec.id}
            {...drag.getItemProps(idx)}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
              isSelected
                ? 'border-orange-400 bg-orange-50/40 dark:border-orange-700 dark:bg-orange-950/20'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
            } ${drag.getItemDragClassName(idx)}`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {movable && onReorderSection ? (
                <span
                  data-drag-handle="true"
                  title="Kéo để đổi vị trí khu vực"
                  className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-orange-600 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span
                  title="Khu vực cố định vị trí"
                  className="inline-flex h-6 w-5 shrink-0 items-center justify-center text-slate-300 dark:text-slate-600"
                >
                  <Lock className="h-3 w-3" />
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  onSelectSection(sec.id);
                  onClose();
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold ${
                    isSelected
                      ? 'bg-orange-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {sec.position}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`truncate text-xs font-bold ${
                        isVisible
                          ? 'text-slate-900 dark:text-white'
                          : 'line-through text-slate-400'
                      }`}
                    >
                      {def.label}
                    </span>
                    {!isVisible && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        Đang ẩn
                      </span>
                    )}
                    {hasIssue && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                        Cần kiểm tra
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-500">{def.description}</p>
                </div>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {def.canHide && (
                <button
                  type="button"
                  onClick={() => onUpdateSectionStructure(sec.id, 'toggle')}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    isVisible
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  <span>{isVisible ? 'Đang hiện' : 'Đang ẩn'}</span>
                </button>
              )}
              {def.canMove && (
                <>
                  <button
                    type="button"
                    disabled={
                      idx === 0 ||
                      !sectionDefinitions[sections[idx - 1]?.sectionKey ?? '']?.canMove
                    }
                    onClick={() => onUpdateSectionStructure(sec.id, 'up')}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    title="Di chuyển lên"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      idx === sections.length - 1 ||
                      !sectionDefinitions[sections[idx + 1]?.sectionKey ?? '']?.canMove
                    }
                    onClick={() => onUpdateSectionStructure(sec.id, 'down')}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    title="Di chuyển xuống"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface SelectedSectionDrawerTabProps {
  sections: PageBuilderSection[];
  selectedSection: PageBuilderSection;
  issues: Record<string, string[]>;
  mediaImages: CmsMediaPickerItem[];
  entityOptions: PageBuilderEntityOption[];
  onSelectSection: (sectionId: string) => void;
  onActiveHeroSlideChange: (index: number) => void;
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
}

export const SelectedSectionDrawerTab: React.FC<SelectedSectionDrawerTabProps> = ({
  sections,
  selectedSection,
  issues,
  mediaImages,
  entityOptions,
  onSelectSection,
  onActiveHeroSlideChange,
  onUpdateSectionConfig,
  onPickImage,
}) => (
  <div className="min-w-0 space-y-4">
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50">
      <div className="min-w-0">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
          Khu vực đang chọn
        </span>
        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
          #{selectedSection.position} ·{' '}
          {sectionDefinitions[selectedSection.sectionKey]?.label ?? selectedSection.sectionKey}
        </p>
      </div>
      <select
        value={selectedSection.id}
        onChange={(e) => onSelectSection(e.target.value)}
        className="max-w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
      >
        {sections.map((sec) => (
          <option key={sec.id} value={sec.id}>
            #{sec.position} — {sectionDefinitions[sec.sectionKey]?.label ?? sec.sectionKey}
          </option>
        ))}
      </select>
    </div>

    {issues[selectedSection.id]?.length ? (
      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
        {issues[selectedSection.id]!.map((msg) => (
          <p key={msg} className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {msg}
          </p>
        ))}
      </div>
    ) : null}

    <div className="grid grid-cols-1 gap-4 min-w-0 [&>*]:min-w-0">
      {Object.entries(selectedSection.config)
        .filter(([key]) => !HIDDEN_CONFIG_KEYS.has(key))
        .map(([key, value]) => (
          <ConfigField
            key={`${selectedSection.id}-${key}`}
            sectionKey={selectedSection.sectionKey}
            sectionConfig={selectedSection.config}
            onUpdateConfig={(path, nextValue) =>
              onUpdateSectionConfig(selectedSection.id, path, nextValue)
            }
            fieldKey={key}
            value={value}
            path={[key]}
            onChange={(path, nextValue) =>
              onUpdateSectionConfig(selectedSection.id, path, nextValue)
            }
            onPickImage={(path, currentId) =>
              onPickImage(selectedSection.id, path, currentId)
            }
            mediaImages={mediaImages}
            entityOptions={entityOptions}
            onActiveHeroSlideChange={onActiveHeroSlideChange}
          />
        ))}
    </div>
  </div>
);
