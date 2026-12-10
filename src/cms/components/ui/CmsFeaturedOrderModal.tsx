'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  X,
  Star,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  GripVertical,
  Search,
  Plus,
  ListOrdered,
  Check,
} from 'lucide-react';
import {
  computeInitialReorderLists,
  didReorderListsChange,
  moveIdInList,
  moveIdToPosition,
  moveIdToTop,
  pinItemIntoUnifiedOrder,
  reorderIdsByDrag,
  unpinItemFromUnifiedOrder,
  type CmsFeaturedCandidateItem,
  type CmsUnifiedOrderSavePayload,
} from './cmsFeaturedReorderHelpers';
import { useDragAutoScroll } from '../../hooks/useDragAutoScroll';
import { OrderPositionBadge } from './OrderPositionBadge';

export type { CmsFeaturedCandidateItem, CmsUnifiedOrderSavePayload };

export interface CmsFeaturedOrderModalProps {
  open: boolean;
  title: string;
  description: string;
  maxSlots: number;
  slotLabels?: string[];
  items: CmsFeaturedCandidateItem[];
  initialPinnedIds: string[];
  initialNonFeaturedIds?: string[];
  nonFeaturedDescription?: string;
  quickPinItemId?: string | null;
  isSaving?: boolean;
  onClose: () => void;
  onSaveAll: (payload: CmsUnifiedOrderSavePayload) => Promise<void> | void;
}

const INITIAL_NORMAL_RENDER_LIMIT = 40;
const NORMAL_RENDER_STEP = 40;

/**
 * Outer wrapper ensures ZERO hooks, array filters, or Maps run when the modal is closed.
 */
export function CmsFeaturedOrderModal(
  props: CmsFeaturedOrderModalProps
): React.ReactElement | null {
  if (!props.open) return null;
  return <CmsFeaturedOrderModalContent {...props} />;
}

function CmsFeaturedOrderModalContent({
  title,
  description,
  maxSlots,
  slotLabels,
  items,
  initialPinnedIds,
  initialNonFeaturedIds,
  nonFeaturedDescription,
  quickPinItemId,
  isSaving = false,
  onClose,
  onSaveAll,
}: CmsFeaturedOrderModalProps): React.ReactElement {
  // Snapshot items & initial lists on modal mount (or when quickPinItemId changes)
  // so inline array props from parent components never re-trigger heavy computations.
  const [snapshot] = useState(() => {
    const publishedItems = items.filter((item) => item.published);
    const itemById = new Map(publishedItems.map((item) => [item.id, item]));
    const searchIndexById = new Map(
      publishedItems.map((item) => [
        item.id,
        `${item.title} ${item.subtitle ?? ''} ${item.badge ?? ''}`.toLowerCase(),
      ])
    );
    const baselineLists = computeInitialReorderLists({
      publishedItems,
      itemById,
      initialPinnedIds,
      initialNonFeaturedIds,
      quickPinItemId: null,
      maxSlots,
    });
    const initialComputed = computeInitialReorderLists({
      publishedItems,
      itemById,
      initialPinnedIds,
      initialNonFeaturedIds,
      quickPinItemId,
      maxSlots,
    });
    return {
      itemById,
      searchIndexById,
      baselineLists,
      initialComputed,
    };
  });

  const { itemById, searchIndexById, baselineLists } = snapshot;

  const [pinnedIds, setPinnedIds] = useState<string[]>(
    snapshot.initialComputed.validPinned
  );
  const [nonFeaturedIds, setNonFeaturedIds] = useState<string[]>(
    snapshot.initialComputed.defaultNonFeatured
  );
  const [draggedPinnedId, setDraggedPinnedId] = useState<string | null>(null);
  const [dragOverPinnedId, setDragOverPinnedId] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [renderLimit, setRenderLimit] = useState<number>(
    INITIAL_NORMAL_RENDER_LIMIT
  );
  const [draggedNormalId, setDraggedNormalId] = useState<string | null>(null);
  const [dragOverNormalId, setDragOverNormalId] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSaving, onClose]);

  // O(N) lookup map instead of O(N^2) nonFeaturedIds.indexOf(id) inside .map()
  const nonFeaturedIndexById = useMemo(
    () => new Map(nonFeaturedIds.map((id, idx) => [id, idx])),
    [nonFeaturedIds]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const matchingNormalIds = useMemo(() => {
    const filtered = normalizedQuery
      ? nonFeaturedIds.filter((id) =>
          (searchIndexById.get(id) ?? '').includes(normalizedQuery)
        )
      : nonFeaturedIds;

    if (!quickPinItemId || !filtered.includes(quickPinItemId)) {
      return filtered;
    }
    return [
      quickPinItemId,
      ...filtered.filter((id) => id !== quickPinItemId),
    ];
  }, [nonFeaturedIds, searchIndexById, normalizedQuery, quickPinItemId]);

  const visibleNormalIds = useMemo(
    () => matchingNormalIds.slice(0, renderLimit),
    [matchingNormalIds, renderLimit]
  );

  const hasMoreNormalItems = matchingNormalIds.length > renderLimit;

  const expandMoreNormalItems = useCallback(() => {
    setRenderLimit((prev) =>
      prev < matchingNormalIds.length
        ? Math.min(prev + NORMAL_RENDER_STEP, matchingNormalIds.length)
        : prev
    );
  }, [matchingNormalIds.length]);

  const handleNormalListScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!hasMoreNormalItems) return;
      const el = e.currentTarget;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
        expandMoreNormalItems();
      }
    },
    [hasMoreNormalItems, expandMoreNormalItems]
  );

  const modalBodyAutoScroll = useDragAutoScroll<HTMLDivElement>({
    edgeThresholdPx: 72,
    maxSpeedPx: 20,
  });

  const normalListAutoScroll = useDragAutoScroll<HTMLDivElement>({
    edgeThresholdPx: 76,
    maxSpeedPx: 22,
    onReachBottom: expandMoreNormalItems,
  });

  const canDragNormalRows = !normalizedQuery;
  const isSlotsFull = maxSlots > 0 && pinnedIds.length >= maxSlots;

  const handleMovePinned = (index: number, direction: -1 | 1) => {
    setPinnedIds((prev) => moveIdInList(prev, index, direction));
  };

  const handleDragReorderPinned = (sourceId: string, targetId: string) => {
    setPinnedIds((prev) => reorderIdsByDrag(prev, sourceId, targetId));
  };

  const handlePinItem = (id: string) => {
    const next = pinItemIntoUnifiedOrder({
      pinnedIds,
      nonFeaturedIds,
      id,
      maxSlots,
    });
    setPinnedIds(next.pinnedIds);
    setNonFeaturedIds(next.nonFeaturedIds);
  };

  const handleUnpinItem = (id: string) => {
    const next = unpinItemFromUnifiedOrder({
      pinnedIds,
      nonFeaturedIds,
      id,
    });
    setPinnedIds(next.pinnedIds);
    setNonFeaturedIds(next.nonFeaturedIds);
  };

  const handleSubmitSave = async () => {
    const diff = didReorderListsChange({
      initialPinnedIds: baselineLists.validPinned,
      initialNonFeaturedIds: baselineLists.defaultNonFeatured,
      nextPinnedIds: pinnedIds,
      nextNonFeaturedIds: nonFeaturedIds,
    });

    await onSaveAll({
      pinnedIds,
      nonFeaturedIds: diff.changedNonFeaturedPrefixIds,
      pinnedChanged: diff.pinnedChanged,
      nonFeaturedChanged: diff.nonFeaturedChanged,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (!isSaving) onClose();
      }}
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/60">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="h-4 w-4 text-orange-600 fill-orange-600 shrink-0" />
              <span>{title}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {description}
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          ref={modalBodyAutoScroll.containerRef}
          onDragOver={modalBodyAutoScroll.handleContainerDragOver}
          className="p-5 overflow-y-auto space-y-5 flex-1"
        >
          {/* KHỐI 1: NHÓM NỔI BẬT */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-orange-600 fill-orange-600" />
                <span>
                  1. Nhóm Nổi bật (Kéo thả, bấm số # hoặc ↑ ↓ để sắp xếp #1 → #{maxSlots})
                </span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-xs font-bold border border-orange-200 dark:border-orange-800/60">
                Đã ghim {pinnedIds.length} / {maxSlots}
              </span>
            </div>

            {pinnedIds.length > 0 ? (
              <div className="space-y-2">
                {pinnedIds.map((id, idx) => {
                  const item = itemById.get(id);
                  if (!item) return null;
                  const roleLabel =
                    slotLabels?.[idx] ?? (idx === 0 ? 'Ưu tiên cao nhất (#1)' : null);
                  const isDragging = draggedPinnedId === id;
                  const isDragOver =
                    dragOverPinnedId === id && draggedPinnedId !== id;
                  const isQuickPinned = Boolean(
                    quickPinItemId && id === quickPinItemId
                  );

                  return (
                    <div
                      key={id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedPinnedId(id);
                        e.dataTransfer.effectAllowed = 'move';
                        try {
                          e.dataTransfer.setData('text/plain', id);
                        } catch {
                          // Ignore
                        }
                      }}
                      onDragEnter={(e) => {
                        e.preventDefault();
                        if (dragOverPinnedId !== id) setDragOverPinnedId(id);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverPinnedId !== id) setDragOverPinnedId(id);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const src =
                          draggedPinnedId || e.dataTransfer.getData('text/plain');
                        if (src && src !== id) {
                          handleDragReorderPinned(src, id);
                        }
                        setDraggedPinnedId(null);
                        setDragOverPinnedId(null);
                      }}
                      onDragEnd={() => {
                        setDraggedPinnedId(null);
                        setDragOverPinnedId(null);
                      }}
                      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 p-3 rounded-xl border transition-all select-none cursor-grab active:cursor-grabbing ${
                        isDragging
                          ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 ring-2 ring-orange-500/25 opacity-85 shadow-md'
                          : isDragOver || isQuickPinned
                          ? 'bg-orange-50/70 dark:bg-orange-950/40 border-orange-500 ring-1 ring-orange-500/30'
                          : 'bg-orange-50/35 dark:bg-orange-950/20 border-orange-200/80 dark:border-orange-800/50 hover:border-orange-400'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2 flex-1">
                        <span
                          title="Giữ chuột và kéo thả để đổi vị trí"
                          className="text-slate-400 hover:text-orange-600 shrink-0 flex items-center"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <OrderPositionBadge
                          position={idx + 1}
                          total={pinnedIds.length}
                          tone={idx === 0 ? 'pinned-first' : 'pinned'}
                          onJumpToPosition={(pos) =>
                            setPinnedIds((prev) => moveIdToPosition(prev, id, pos))
                          }
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[340px]">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-semibold shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          {roleLabel && (
                            <div className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                              ↳ Vị trí hiển thị: {roleLabel}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-auto">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMovePinned(idx, -1)}
                          title="Đẩy lên trên"
                          className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pinnedIds.length - 1}
                          onClick={() => handleMovePinned(idx, 1)}
                          title="Hạ xuống dưới"
                          className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnpinItem(id)}
                          title="Gỡ khỏi Nổi bật (chuyển xuống đầu Nhóm Thường)"
                          className="px-2 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>Gỡ</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                Chưa ghim mục nào — Bạn có thể bấm nút <strong>+ Ghim</strong> ở Nhóm Thường bên dưới, hoặc hệ thống sẽ tự lấy các mục mới nhất.
              </div>
            )}
          </div>

          {/* KHỐI 2: NHÓM THƯỜNG LIỀN MẠCH BÊN DƯỚI */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                <ListOrdered className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                <span>
                  2. Nhóm Thường (Kéo sát mép để tự cuộn, bấm số # để nhảy nhanh vị trí, hoặc Ghim)
                </span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700">
                {nonFeaturedIds.length} mục nhóm Thường
              </span>
            </div>

            {nonFeaturedDescription && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {nonFeaturedDescription}
              </p>
            )}

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setRenderLimit(INITIAL_NORMAL_RENDER_LIMIT);
                }}
                placeholder="Gõ tên hoặc mã để tìm nhanh mục muốn ghim Nổi bật hoặc sắp xếp..."
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-orange-500"
              />
            </div>

            {visibleNormalIds.length > 0 ? (
              <div
                ref={normalListAutoScroll.containerRef}
                onScroll={handleNormalListScroll}
                onDragOver={normalListAutoScroll.handleContainerDragOver}
                className="space-y-2 max-h-[380px] overflow-y-auto pr-1"
              >
                {visibleNormalIds.map((id) => {
                  const item = itemById.get(id);
                  if (!item) return null;
                  const globalIndex = nonFeaturedIndexById.get(id) ?? -1;
                  const isDragging = draggedNormalId === id;
                  const isDragOver =
                    dragOverNormalId === id && draggedNormalId !== id;
                  const isQuickTarget = Boolean(
                    quickPinItemId && id === quickPinItemId
                  );

                  return (
                    <div
                      key={id}
                      draggable={canDragNormalRows}
                      onDragStart={(e) => {
                        if (!canDragNormalRows) return;
                        setDraggedNormalId(id);
                        e.dataTransfer.effectAllowed = 'move';
                        try {
                          e.dataTransfer.setData('text/plain', id);
                        } catch {
                          // Ignore
                        }
                      }}
                      onDragEnter={(e) => {
                        if (!canDragNormalRows) return;
                        e.preventDefault();
                        if (dragOverNormalId !== id) setDragOverNormalId(id);
                      }}
                      onDragOver={(e) => {
                        if (!canDragNormalRows) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverNormalId !== id) setDragOverNormalId(id);
                      }}
                      onDrop={(e) => {
                        if (!canDragNormalRows) return;
                        e.preventDefault();
                        const src =
                          draggedNormalId || e.dataTransfer.getData('text/plain');
                        if (src && src !== id) {
                          setNonFeaturedIds((prev) =>
                            reorderIdsByDrag(prev, src, id)
                          );
                        }
                        setDraggedNormalId(null);
                        setDragOverNormalId(null);
                      }}
                      onDragEnd={() => {
                        setDraggedNormalId(null);
                        setDragOverNormalId(null);
                      }}
                      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-all select-none ${
                        canDragNormalRows ? 'cursor-grab active:cursor-grabbing' : ''
                      } ${
                        isDragging
                          ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 ring-2 ring-orange-500/25 opacity-85 shadow-md'
                          : isDragOver || isQuickTarget
                          ? 'bg-orange-50/50 dark:bg-orange-950/30 border-orange-500 ring-1 ring-orange-500/30'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2 flex-1">
                        {canDragNormalRows && (
                          <span
                            title="Giữ chuột và kéo thả để đổi vị trí"
                            className="text-slate-400 hover:text-orange-600 shrink-0 flex items-center"
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>
                        )}
                        <OrderPositionBadge
                          position={globalIndex + 1}
                          total={nonFeaturedIds.length}
                          tone={globalIndex === 0 ? 'normal-first' : 'normal'}
                          onJumpToPosition={(pos) =>
                            setNonFeaturedIds((prev) => moveIdToPosition(prev, id, pos))
                          }
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[280px]">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-semibold shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[300px]">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-auto">
                        <button
                          type="button"
                          disabled={globalIndex <= 0}
                          onClick={() =>
                            setNonFeaturedIds((prev) => moveIdToTop(prev, id))
                          }
                          title="Đưa lên đầu nhóm Thường (#1)"
                          className="px-2 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-orange-600 hover:border-orange-300 disabled:opacity-35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowUpToLine className="h-3 w-3" />
                          <span>Đầu</span>
                        </button>
                        <button
                          type="button"
                          disabled={globalIndex <= 0}
                          onClick={() =>
                            setNonFeaturedIds((prev) =>
                              moveIdInList(prev, globalIndex, -1)
                            )
                          }
                          title="Đẩy lên trên"
                          className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            globalIndex === -1 ||
                            globalIndex >= nonFeaturedIds.length - 1
                          }
                          onClick={() =>
                            setNonFeaturedIds((prev) =>
                              moveIdInList(prev, globalIndex, 1)
                            )
                          }
                          title="Hạ xuống dưới"
                          className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePinItem(id)}
                          title={
                            isSlotsFull
                              ? 'Thay vào vị trí #1 Nổi bật'
                              : `Ghim lên nhóm Nổi bật (#${pinnedIds.length + 1})`
                          }
                          className="px-2.5 h-7 rounded-lg border border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 hover:bg-orange-600 hover:text-white dark:hover:bg-orange-600 dark:hover:text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>
                            {isSlotsFull ? 'Thay #1' : `Ghim #${pinnedIds.length + 1}`}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {hasMoreNormalItems && (
                  <button
                    type="button"
                    onClick={() =>
                      setRenderLimit((prev) =>
                        Math.min(
                          prev + NORMAL_RENDER_STEP,
                          matchingNormalIds.length
                        )
                      )
                    }
                    className="w-full py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Đang hiển thị {visibleNormalIds.length} / {matchingNormalIds.length} mục — Cuộn xuống hoặc bấm để tải thêm
                  </button>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center">
                {nonFeaturedIds.length === 0
                  ? 'Tất cả bản ghi Đã xuất bản đều đang nằm trong danh sách Nổi bật phía trên.'
                  : 'Không tìm thấy bản ghi nhóm Thường nào khớp từ khóa.'}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              void handleSubmitSave();
            }}
            className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
          >
            <Check className="h-4 w-4" />
            <span>
              {isSaving ? 'Đang lưu thứ tự...' : 'Lưu thứ tự hiển thị'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
