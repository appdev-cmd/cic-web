import type React from 'react';
import { useCallback, useRef, useState } from 'react';

export function reorderArray<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

interface UseDrawerDragReorderOptions {
  canDrag?: (index: number) => boolean;
  canDrop?: (fromIndex: number, toIndex: number) => boolean;
}

/**
 * Shared HTML5 drag-and-drop ordering helper for PageBuilder drawer collections.
 * Automatically ignores pointer starts inside inputs, textareas, selects, buttons,
 * and links unless explicitly initiated from a `[data-drag-handle="true"]` grip.
 */
export function useDrawerDragReorder(
  onReorder: (fromIndex: number, toIndex: number) => void,
  options?: UseDrawerDragReorderOptions
) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const allowDragRef = useRef(true);
  const canDrag = options?.canDrag;
  const canDrop = options?.canDrop;

  const reset = useCallback(() => {
    setDragIndex(null);
    setOverIndex(null);
    allowDragRef.current = true;
  }, []);

  const getItemProps = useCallback(
    (index: number) => {
      const itemDraggable = canDrag ? canDrag(index) : true;

      return {
        draggable: itemDraggable,
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
          const target = e.target as HTMLElement | null;
          if (!target) {
            allowDragRef.current = itemDraggable;
            return;
          }
          const explicitHandle = target.closest('[data-drag-handle="true"]');
          if (explicitHandle) {
            allowDragRef.current = itemDraggable;
            return;
          }
          const interactiveEl = target.closest('input, textarea, select, option, button, a');
          allowDragRef.current = itemDraggable && !interactiveEl;
        },
        onDragStart: (e: React.DragEvent<HTMLElement>) => {
          if (!allowDragRef.current || !itemDraggable) {
            e.preventDefault();
            return;
          }
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(index));
          setDragIndex(index);
          setOverIndex(index);
        },
        onDragOver: (e: React.DragEvent<HTMLElement>) => {
          if (dragIndex === null) return;
          if (canDrop && !canDrop(dragIndex, index)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (overIndex !== index) {
            setOverIndex(index);
          }
        },
        onDragEnter: (e: React.DragEvent<HTMLElement>) => {
          if (dragIndex === null) return;
          if (canDrop && !canDrop(dragIndex, index)) return;
          e.preventDefault();
          if (overIndex !== index) {
            setOverIndex(index);
          }
        },
        onDrop: (e: React.DragEvent<HTMLElement>) => {
          if (dragIndex === null) return;
          if (canDrop && !canDrop(dragIndex, index)) {
            reset();
            return;
          }
          e.preventDefault();
          if (dragIndex !== index) {
            onReorder(dragIndex, index);
          }
          reset();
        },
        onDragEnd: () => {
          reset();
        },
      };
    },
    [canDrag, canDrop, dragIndex, onReorder, overIndex, reset]
  );

  const getItemDragClassName = useCallback(
    (index: number) => {
      if (dragIndex === index) {
        return 'opacity-50 scale-[0.99] border-dashed border-orange-400';
      }
      if (dragIndex !== null && overIndex === index && dragIndex !== index) {
        return 'ring-2 ring-orange-500 border-orange-500 bg-orange-50/40 dark:bg-orange-950/30';
      }
      return '';
    },
    [dragIndex, overIndex]
  );

  return {
    dragIndex,
    overIndex,
    isDragging: dragIndex !== null,
    getItemProps,
    getItemDragClassName,
  };
}
