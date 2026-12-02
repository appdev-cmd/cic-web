'use client';

import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

interface UseDragAutoScrollOptions {
  /** Distance (px) from top/bottom edge of scroll container that triggers auto-scroll. */
  edgeThresholdPx?: number;
  /** Maximum scroll velocity (px per animation frame) at the very edge. */
  maxSpeedPx?: number;
  /** Optional callback fired when auto-scrolling approaches the bottom of the container. */
  onReachBottom?: () => void;
}

/**
 * Enables smooth, edge-accelerated vertical auto-scrolling inside any scrollable container
 * during native HTML5 drag-and-drop operations.
 */
export function useDragAutoScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseDragAutoScrollOptions = {}
) {
  const { edgeThresholdPx = 76, maxSpeedPx = 22, onReachBottom } = options;

  const containerRef = useRef<T | null>(null);
  const pointerYRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const onReachBottomRef = useRef(onReachBottom);
  onReachBottomRef.current = onReachBottom;

  const stopAutoScroll = useCallback(() => {
    pointerYRef.current = null;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const stepScroll = useCallback(() => {
    const el = containerRef.current;
    const pointerY = pointerYRef.current;
    if (!el || pointerY === null) {
      rafIdRef.current = null;
      return;
    }

    const rect = el.getBoundingClientRect();
    let delta = 0;

    if (pointerY < rect.top + edgeThresholdPx) {
      const ratio = Math.min(1, Math.max(0, (rect.top + edgeThresholdPx - pointerY) / edgeThresholdPx));
      delta = -Math.max(3, Math.round(maxSpeedPx * Math.pow(ratio, 1.35)));
    } else if (pointerY > rect.bottom - edgeThresholdPx) {
      const ratio = Math.min(1, Math.max(0, (pointerY - (rect.bottom - edgeThresholdPx)) / edgeThresholdPx));
      delta = Math.max(3, Math.round(maxSpeedPx * Math.pow(ratio, 1.35)));
    }

    if (delta !== 0) {
      el.scrollTop += delta;
      if (delta > 0 && el.scrollHeight - el.scrollTop - el.clientHeight < 140) {
        onReachBottomRef.current?.();
      }
      rafIdRef.current = requestAnimationFrame(stepScroll);
    } else {
      rafIdRef.current = null;
    }
  }, [edgeThresholdPx, maxSpeedPx]);

  const handleContainerDragOver = useCallback(
    (e: React.DragEvent<HTMLElement>) => {
      pointerYRef.current = e.clientY;
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(stepScroll);
      }
    },
    [stepScroll]
  );

  useEffect(() => {
    const handleGlobalStop = () => stopAutoScroll();
    window.addEventListener('dragend', handleGlobalStop, true);
    window.addEventListener('drop', handleGlobalStop, true);
    return () => {
      stopAutoScroll();
      window.removeEventListener('dragend', handleGlobalStop, true);
      window.removeEventListener('drop', handleGlobalStop, true);
    };
  }, [stopAutoScroll]);

  return {
    containerRef,
    handleContainerDragOver,
    stopAutoScroll,
  };
}
