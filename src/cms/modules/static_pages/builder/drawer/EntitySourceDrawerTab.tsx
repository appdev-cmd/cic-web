import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, Search } from 'lucide-react';
import type {
  PageBuilderEntityOption,
  PageBuilderEntityType,
  PageBuilderSection,
} from '../../pageBuilderTypes';
import { entityTypeLabels, sectionDefinitions } from '../../pageBuilderRegistry';
import { ENTITY_MODULE_LINKS } from './drawerUtils';

interface EntitySourceDrawerTabProps {
  section: PageBuilderSection;
  entityType: PageBuilderEntityType;
  entityOptions: PageBuilderEntityOption[];
  onUpdateReference: (sectionId: string, entityType: PageBuilderEntityType, ids: string[]) => void;
  onUpdateReferenceSource: (
    sectionId: string,
    entityType: PageBuilderEntityType,
    source: NonNullable<PageBuilderSection['references']>[number]['source']
  ) => void;
}

export const EntitySourceDrawerTab: React.FC<EntitySourceDrawerTabProps> = ({
  section: sec,
  entityType,
  entityOptions,
  onUpdateReference,
  onUpdateReferenceSource,
}) => {
  const [sourceSearch, setSourceSearch] = useState<Record<string, string>>({});
  const [draggedRankIndex, setDraggedRankIndex] = useState<number | null>(null);

  const def = sectionDefinitions[sec.sectionKey];
  const defaultMax = def?.referenceLimit?.[entityType] ?? 4;
  const ref = sec.references?.find((r) => r.entityType === entityType) ?? {
    entityType,
    entityIds: [],
  };
  const source = ref.source ?? { mode: 'featured' as const, limit: defaultMax };
  const isFeatured = source.mode !== 'manual';
  const limit = source.limit || defaultMax;
  const cardKey = `${sec.id}:${entityType}`;
  const searchQ = (sourceSearch[cardKey] ?? '').trim().toLowerCase();
  const moduleInfo = ENTITY_MODULE_LINKS[entityType];

  const allPublishedOptions = entityOptions.filter(
    (opt) => opt.entityType === entityType && (opt.status ?? 'published') === 'published'
  );

  const liveFeaturedCandidates = allPublishedOptions.filter((opt) =>
    Boolean((opt.meta as Record<string, unknown> | undefined)?.isFeatured)
  );
  const liveAutoOptions = [
    ...liveFeaturedCandidates,
    ...allPublishedOptions.filter((opt) => !liveFeaturedCandidates.some((f) => f.id === opt.id)),
  ].slice(0, limit);

  const switchToFeatured = (nextLimit = limit) => {
    const autoIds = [
      ...liveFeaturedCandidates,
      ...allPublishedOptions.filter((opt) => !liveFeaturedCandidates.some((f) => f.id === opt.id)),
    ]
      .slice(0, nextLimit)
      .map((i) => i.id);
    onUpdateReferenceSource(sec.id, entityType, { mode: 'featured', limit: nextLimit });
    if (autoIds.length > 0) {
      onUpdateReference(sec.id, entityType, autoIds);
    }
  };

  const switchToManual = () => {
    onUpdateReferenceSource(sec.id, entityType, { mode: 'manual', limit });
  };

  const toggleCheckedId = (id: string) => {
    if (ref.entityIds.includes(id)) {
      onUpdateReference(
        sec.id,
        entityType,
        ref.entityIds.filter((item) => item !== id)
      );
    } else {
      const nextIds =
        ref.entityIds.length >= limit
          ? [...ref.entityIds.slice(0, limit - 1), id]
          : [...ref.entityIds, id];
      onUpdateReference(sec.id, entityType, nextIds);
    }
  };

  const moveSelected = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= ref.entityIds.length || fromIdx === toIdx) return;
    const next = [...ref.entityIds];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved!);
    onUpdateReference(sec.id, entityType, next);
  };

  const selectedSet = new Set(ref.entityIds);
  const rankedSelectedOptions: PageBuilderEntityOption[] = ref.entityIds
    .map((id): PageBuilderEntityOption => {
      const found = allPublishedOptions.find((o) => o.id === id);
      return found ?? { id, entityType, label: `Mục #${id}`, description: '', status: 'published' };
    })
    .filter(
      (opt) =>
        !searchQ ||
        opt.label.toLowerCase().includes(searchQ) ||
        (opt.description || opt.meta?.summary || '').toLowerCase().includes(searchQ)
    );

  const unselectedOptions = allPublishedOptions
    .filter((opt) => !selectedSet.has(opt.id))
    .filter(
      (opt) =>
        !searchQ ||
        opt.label.toLowerCase().includes(searchQ) ||
        (opt.description || opt.meta?.summary || '').toLowerCase().includes(searchQ)
    );

  const displayedOptions = isFeatured ? liveAutoOptions : rankedSelectedOptions;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            {def?.label ?? sec.sectionKey} — Chọn danh sách {entityTypeLabels[entityType]}
          </h3>
          <p className="text-xs text-slate-500">
            Đang hiển thị <strong>{displayedOptions.length}</strong> / tối đa <strong>{limit}</strong>{' '}
            {entityTypeLabels[entityType].toLowerCase()} trên trang.
          </p>
        </div>

        <a
          href={moduleInfo.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span>{moduleInfo.label}</span>
        </a>
      </div>

      {/* 2-Column Mode Segmented Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => switchToFeatured(limit)}
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
            isFeatured
              ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/15 dark:border-orange-500 dark:bg-orange-950/30'
              : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950'
          }`}
        >
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              isFeatured
                ? 'bg-orange-600 text-white'
                : 'border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            {isFeatured && <Check className="h-3 w-3" />}
          </span>
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Tự động lấy mục Nổi bật ({limit} mục)
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Tự động đồng bộ các {entityTypeLabels[entityType].toLowerCase()} đang được ghim Nổi bật.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={switchToManual}
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
            !isFeatured
              ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/15 dark:border-orange-500 dark:bg-orange-950/30'
              : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950'
          }`}
        >
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              !isFeatured
                ? 'bg-orange-600 text-white'
                : 'border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            {!isFeatured && <Check className="h-3 w-3" />}
          </span>
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Tự chọn danh sách hiển thị ({ref.entityIds.length} đã chọn)
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Tích chọn từng bài và kéo thả sắp xếp thứ tự ưu tiên #1, #2, #3.
            </p>
          </div>
        </button>
      </div>

      {/* Count Pill Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
          Số lượng hiển thị tối đa trên trang:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[2, 3, 4, 6, 8, 12].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                if (isFeatured) {
                  switchToFeatured(n);
                } else {
                  onUpdateReferenceSource(sec.id, entityType, { mode: 'manual', limit: n });
                  if (ref.entityIds.length > n) {
                    onUpdateReference(sec.id, entityType, ref.entityIds.slice(0, n));
                  }
                }
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                limit === n
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {n} mục
            </button>
          ))}
        </div>
      </div>

      {/* Items Preview (Auto Mode) OR Search + Ranked Checkbox Grid (Manual Mode) */}
      {isFeatured ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Các mục đang tự động hiển thị ({liveAutoOptions.length} mục):
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {liveAutoOptions.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="flex h-5 w-6 shrink-0 items-center justify-center rounded bg-orange-100 font-mono text-[10px] font-extrabold text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                  #{idx + 1}
                </span>
                <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={sourceSearch[cardKey] ?? ''}
              onChange={(e) =>
                setSourceSearch((curr) => ({ ...curr, [cardKey]: e.target.value }))
              }
              placeholder={`Tìm nhanh ${entityTypeLabels[entityType].toLowerCase()} theo tên (${allPublishedOptions.length} mục)...`}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {rankedSelectedOptions.map((opt) => {
              const rankIdx = ref.entityIds.indexOf(opt.id);
              return (
                <div
                  key={`sel-${opt.id}`}
                  draggable
                  onDragStart={() => setDraggedRankIndex(rankIdx)}
                  onDragOver={(e) => {
                    if (draggedRankIndex !== null) e.preventDefault();
                  }}
                  onDrop={() => {
                    if (draggedRankIndex !== null) {
                      moveSelected(draggedRankIndex, rankIdx);
                    }
                    setDraggedRankIndex(null);
                  }}
                  onDragEnd={() => setDraggedRankIndex(null)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-orange-400 bg-orange-50/50 px-3 py-2 text-xs shadow-2xs dark:border-orange-700 dark:bg-orange-950/25 cursor-grab active:cursor-grabbing"
                >
                  <label className="flex min-w-0 flex-1 items-center gap-2 cursor-pointer">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    <input
                      type="checkbox"
                      checked
                      onChange={() => toggleCheckedId(opt.id)}
                      className="h-4 w-4 shrink-0 rounded accent-orange-600 cursor-pointer"
                    />
                    <span className="rounded bg-orange-600 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                      #{rankIdx + 1}
                    </span>
                    <span className="truncate font-bold text-slate-900 dark:text-white">
                      {opt.label}
                    </span>
                  </label>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={rankIdx <= 0}
                      onClick={() => moveSelected(rankIdx, rankIdx - 1)}
                      className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 dark:hover:bg-slate-800 cursor-pointer"
                      title="Tăng hạng"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={rankIdx >= ref.entityIds.length - 1}
                      onClick={() => moveSelected(rankIdx, rankIdx + 1)}
                      className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 dark:hover:bg-slate-800 cursor-pointer"
                      title="Giảm hạng"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}

            {unselectedOptions.map((opt) => (
              <label
                key={`unsel-${opt.id}`}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs transition hover:border-orange-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => toggleCheckedId(opt.id)}
                  className="h-4 w-4 shrink-0 rounded accent-orange-600 cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                    {opt.label}
                  </p>
                  {(opt.description || opt.meta?.summary) && (
                    <p className="truncate text-[10px] text-slate-400">
                      {opt.description || String(opt.meta?.summary ?? '')}
                    </p>
                  )}
                </div>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
