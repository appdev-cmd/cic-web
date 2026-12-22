'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';

export type PdfFlipbookStatus = 'idle' | 'loading' | 'ready' | 'error';
export type RenderPriority = 'high' | 'low';

interface CachedCanvasEntry {
  canvas: HTMLCanvasElement;
  bucketWidth: number;
}

interface RenderTaskEntry {
  key: string;
  pageNumber: number;
  targetWidth: number;
  bucketWidth: number;
  cacheInLru: boolean;
  resolvers: Array<{
    resolve: (canvas: HTMLCanvasElement) => void;
    reject: (err: unknown) => void;
  }>;
}

export interface UsePdfFlipbookDocumentResult {
  status: PdfFlipbookStatus;
  progressPercent: number;
  numPages: number;
  aspectRatio: number;
  errorMessage: string | null;
  getCachedCanvas: (pageNumber: number, targetWidth: number) => HTMLCanvasElement | null;
  requestPageCanvas: (
    pageNumber: number,
    targetWidth: number,
    priority?: RenderPriority
  ) => Promise<HTMLCanvasElement>;
  schedulePrefetch: (pageNumbers: number[], targetWidth: number) => void;
  renderThumbnailToCanvas: (
    pageNumber: number,
    targetCanvas: HTMLCanvasElement,
    targetWidth: number
  ) => Promise<void>;
  reload: () => void;
}

const MAX_CACHED_CANVASES = 16;
const INITIAL_PRERENDER_WIDTH = 960;
const PREFETCH_DELAY_MS = 180;

/** Quantizes requested display widths into 160px buckets to avoid redundant PDF re-renders. */
export function getRenderBucketWidth(targetWidth: number): number {
  return Math.max(480, Math.round(targetWidth / 160) * 160);
}

function makeCacheKey(pageNumber: number, bucketWidth: number): string {
  return `${pageNumber}@${bucketWidth}`;
}

function releaseCanvasMemory(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

export function usePdfFlipbookDocument(
  pdfUrl: string,
  isEn: boolean,
  enabled = true
): UsePdfFlipbookDocumentResult {
  const [status, setStatus] = useState<PdfFlipbookStatus>('loading');
  const [progressPercent, setProgressPercent] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(0.707);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const cacheRef = useRef<Map<string, CachedCanvasEntry>>(new Map());
  const queueRef = useRef<RenderTaskEntry[]>([]);
  const activeTaskRef = useRef<RenderTaskEntry | null>(null);
  const isDrainingRef = useRef(false);
  const prefetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generationRef = useRef(0);

  const clearCacheAndQueue = useCallback(() => {
    if (prefetchTimerRef.current) {
      clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }

    const cancelError = new Error('Flipbook render cancelled');
    for (const entry of queueRef.current) {
      for (const r of entry.resolvers) r.reject(cancelError);
    }
    queueRef.current = [];

    if (activeTaskRef.current) {
      for (const r of activeTaskRef.current.resolvers) r.reject(cancelError);
      activeTaskRef.current = null;
    }

    for (const entry of cacheRef.current.values()) {
      releaseCanvasMemory(entry.canvas);
    }
    cacheRef.current.clear();
  }, []);

  const putCacheEntry = useCallback(
    (key: string, canvas: HTMLCanvasElement, bucketWidth: number) => {
      const cache = cacheRef.current;
      if (cache.has(key)) {
        const existing = cache.get(key);
        if (existing && existing.canvas !== canvas) {
          releaseCanvasMemory(existing.canvas);
        }
        cache.delete(key);
      } else if (cache.size >= MAX_CACHED_CANVASES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) {
          const oldest = cache.get(oldestKey);
          if (oldest) releaseCanvasMemory(oldest.canvas);
          cache.delete(oldestKey);
        }
      }
      cache.set(key, { canvas, bucketWidth });
    },
    []
  );

  const renderPageToOffscreenCanvas = useCallback(
    async (
      doc: PDFDocumentProxy,
      pageNumber: number,
      targetWidth: number
    ): Promise<HTMLCanvasElement> => {
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const dpr =
        typeof window !== 'undefined'
          ? Math.min(window.devicePixelRatio || 1, targetWidth > 1100 ? 2 : 1.5)
          : 1;
      const scale = (targetWidth * dpr) / Math.max(1, baseViewport.width);
      const viewport = page.getViewport({ scale });

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.round(viewport.width));
      offscreen.height = Math.max(1, Math.round(viewport.height));

      const ctx = offscreen.getContext('2d', { alpha: false });
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable');
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, offscreen.width, offscreen.height);

      await page.render({ canvasContext: ctx, viewport, canvas: offscreen }).promise;
      return offscreen;
    },
    []
  );

  const drainQueue = useCallback(async () => {
    if (isDrainingRef.current) return;
    isDrainingRef.current = true;
    const myGeneration = generationRef.current;

    try {
      while (queueRef.current.length > 0 && generationRef.current === myGeneration) {
        const entry = queueRef.current.shift();
        if (!entry) continue;

        const doc = pdfDocRef.current;
        if (!doc) {
          const err = new Error('PDF document not ready');
          for (const r of entry.resolvers) r.reject(err);
          continue;
        }

        if (entry.cacheInLru && cacheRef.current.has(entry.key)) {
          const cached = cacheRef.current.get(entry.key);
          if (cached) {
            cacheRef.current.delete(entry.key);
            cacheRef.current.set(entry.key, cached);
            for (const r of entry.resolvers) r.resolve(cached.canvas);
            continue;
          }
        }

        activeTaskRef.current = entry;
        try {
          const canvas = await renderPageToOffscreenCanvas(
            doc,
            entry.pageNumber,
            entry.targetWidth
          );
          if (generationRef.current !== myGeneration) {
            releaseCanvasMemory(canvas);
            const cancelErr = new Error('Flipbook session invalidated');
            for (const r of entry.resolvers) r.reject(cancelErr);
            continue;
          }
          if (entry.cacheInLru) {
            putCacheEntry(entry.key, canvas, entry.bucketWidth);
          }
          for (const r of entry.resolvers) r.resolve(canvas);
        } catch (err) {
          for (const r of entry.resolvers) r.reject(err);
        } finally {
          if (activeTaskRef.current === entry) {
            activeTaskRef.current = null;
          }
        }
      }
    } finally {
      isDrainingRef.current = false;
    }
  }, [putCacheEntry, renderPageToOffscreenCanvas]);

  const getCachedCanvas = useCallback(
    (pageNumber: number, targetWidth: number): HTMLCanvasElement | null => {
      const bucketWidth = getRenderBucketWidth(targetWidth);
      const exactKey = makeCacheKey(pageNumber, bucketWidth);
      const cache = cacheRef.current;
      const exact = cache.get(exactKey);
      if (exact) {
        cache.delete(exactKey);
        cache.set(exactKey, exact);
        return exact.canvas;
      }

      // Return nearest cached bucket for instant first-paint before exact bucket finishes.
      let bestKey: string | null = null;
      let bestEntry: CachedCanvasEntry | null = null;
      let bestDiff = Number.POSITIVE_INFINITY;
      const prefix = `${pageNumber}@`;
      for (const [k, entry] of cache.entries()) {
        if (!k.startsWith(prefix)) continue;
        const diff = Math.abs(entry.bucketWidth - bucketWidth);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestKey = k;
          bestEntry = entry;
        }
      }
      if (bestKey && bestEntry) {
        cache.delete(bestKey);
        cache.set(bestKey, bestEntry);
        return bestEntry.canvas;
      }
      return null;
    },
    []
  );

  const enqueueRenderTask = useCallback(
    (
      key: string,
      pageNumber: number,
      targetWidth: number,
      bucketWidth: number,
      cacheInLru: boolean,
      priority: RenderPriority
    ): Promise<HTMLCanvasElement> => {
      if (cacheInLru && cacheRef.current.has(key)) {
        const hit = cacheRef.current.get(key);
        if (hit) {
          cacheRef.current.delete(key);
          cacheRef.current.set(key, hit);
          return Promise.resolve(hit.canvas);
        }
      }

      return new Promise<HTMLCanvasElement>((resolve, reject) => {
        const active = activeTaskRef.current;
        if (active && active.key === key) {
          active.resolvers.push({ resolve, reject });
          return;
        }

        const existingIdx = queueRef.current.findIndex((item) => item.key === key);
        if (existingIdx >= 0) {
          const existing = queueRef.current[existingIdx];
          existing.resolvers.push({ resolve, reject });
          if (priority === 'high' && existingIdx > 0) {
            queueRef.current.splice(existingIdx, 1);
            queueRef.current.unshift(existing);
          }
          return;
        }

        const entry: RenderTaskEntry = {
          key,
          pageNumber,
          targetWidth,
          bucketWidth,
          cacheInLru,
          resolvers: [{ resolve, reject }],
        };

        if (priority === 'high') {
          queueRef.current.unshift(entry);
        } else {
          queueRef.current.push(entry);
        }

        void drainQueue();
      });
    },
    [drainQueue]
  );

  const requestPageCanvas = useCallback(
    (
      pageNumber: number,
      targetWidth: number,
      priority: RenderPriority = 'high'
    ): Promise<HTMLCanvasElement> => {
      const bucketWidth = getRenderBucketWidth(targetWidth);
      const key = makeCacheKey(pageNumber, bucketWidth);
      return enqueueRenderTask(key, pageNumber, bucketWidth, bucketWidth, true, priority);
    },
    [enqueueRenderTask]
  );

  const schedulePrefetch = useCallback(
    (pageNumbers: number[], targetWidth: number) => {
      if (prefetchTimerRef.current) {
        clearTimeout(prefetchTimerRef.current);
      }
      const bucketWidth = getRenderBucketWidth(targetWidth);
      const uniqueTargets = Array.from(
        new Set(pageNumbers.filter((n) => n >= 1 && n <= numPages))
      );

      prefetchTimerRef.current = setTimeout(() => {
        prefetchTimerRef.current = null;
        for (const pageNumber of uniqueTargets) {
          const key = makeCacheKey(pageNumber, bucketWidth);
          if (cacheRef.current.has(key)) continue;
          void enqueueRenderTask(key, pageNumber, bucketWidth, bucketWidth, true, 'low').catch(
            () => {}
          );
        }
      }, PREFETCH_DELAY_MS);
    },
    [enqueueRenderTask, numPages]
  );

  const renderThumbnailToCanvas = useCallback(
    async (
      pageNumber: number,
      targetCanvas: HTMLCanvasElement,
      targetWidth: number
    ): Promise<void> => {
      const doc = pdfDocRef.current;
      if (!doc || pageNumber < 1 || pageNumber > doc.numPages) return;

      const safeWidth = Math.max(120, Math.round(targetWidth));
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;

      const drawFromSource = (source: HTMLCanvasElement) => {
        const aspect = source.height > 0 ? source.height / source.width : 1 / Math.max(aspectRatio, 0.4);
        const w = Math.max(1, Math.round(safeWidth * dpr));
        const h = Math.max(1, Math.round(w * aspect));
        if (targetCanvas.width !== w) targetCanvas.width = w;
        if (targetCanvas.height !== h) targetCanvas.height = h;
        const ctx = targetCanvas.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.drawImage(source, 0, 0, w, h);
        }
      };

      const cached = getCachedCanvas(pageNumber, safeWidth);
      if (cached) {
        drawFromSource(cached);
        return;
      }

      const thumbWidth = Math.max(200, safeWidth);
      const key = `thumb:${pageNumber}@${thumbWidth}`;
      const offscreen = await enqueueRenderTask(
        key,
        pageNumber,
        thumbWidth,
        thumbWidth,
        false,
        'low'
      );
      drawFromSource(offscreen);
      releaseCanvasMemory(offscreen);
    },
    [aspectRatio, enqueueRenderTask, getCachedCanvas]
  );

  const reload = useCallback(() => {
    setStatus('loading');
    setProgressPercent(0);
    setErrorMessage(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    generationRef.current += 1;
    const myGeneration = generationRef.current;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let loadedDoc: PDFDocumentProxy | null = null;

    clearCacheAndQueue();

    if (!enabled || !pdfUrl) {
      pdfDocRef.current = null;
      return;
    }

    async function loadDocument() {
      try {
        const pdfjs = await import('pdfjs-dist');
        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        loadingTask = pdfjs.getDocument({
          url: pdfUrl,
          cMapPacked: true,
          disableRange: false,
          disableStream: false,
        });

        loadingTask.onProgress = (progress: { loaded: number; total?: number }) => {
          if (cancelled || !progress.total || progress.total <= 0) return;
          const pct = Math.min(99, Math.round((progress.loaded / progress.total) * 100));
          setProgressPercent(pct);
        };

        loadedDoc = await loadingTask.promise;
        if (cancelled || generationRef.current !== myGeneration) {
          void loadedDoc.cleanup();
          return;
        }

        pdfDocRef.current = loadedDoc;
        const firstPage = await loadedDoc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        if (cancelled || generationRef.current !== myGeneration) return;

        // Pre-render Page 1 before setting status=ready so Page 1 appears immediately with zero flash.
        const initialBucket = getRenderBucketWidth(INITIAL_PRERENDER_WIDTH);
        try {
          const firstCanvas = await renderPageToOffscreenCanvas(loadedDoc, 1, initialBucket);
          if (!cancelled && generationRef.current === myGeneration) {
            putCacheEntry(makeCacheKey(1, initialBucket), firstCanvas, initialBucket);
          } else {
            releaseCanvasMemory(firstCanvas);
          }
        } catch {
          // Non-fatal: PageSurface will retry cleanly once mounted.
        }

        if (cancelled || generationRef.current !== myGeneration) return;

        setAspectRatio(vp.height > 0 ? vp.width / vp.height : 0.707);
        setNumPages(loadedDoc.numPages);
        setProgressPercent(100);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        const detail = err instanceof Error ? err.message : '';
        setErrorMessage(
          isEn
            ? `Unable to load PDF document.${detail ? ` (${detail})` : ''}`
            : `Không thể tải tài liệu PDF.${detail ? ` (${detail})` : ''}`
        );
        setStatus('error');
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
      generationRef.current += 1;
      clearCacheAndQueue();
      pdfDocRef.current = null;
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
      if (loadedDoc) {
        void loadedDoc.cleanup();
      }
    };
  }, [clearCacheAndQueue, enabled, isEn, pdfUrl, putCacheEntry, reloadNonce, renderPageToOffscreenCanvas]);

  const effectiveStatus: PdfFlipbookStatus = !enabled || !pdfUrl ? 'idle' : status;

  return {
    status: effectiveStatus,
    progressPercent,
    numPages,
    aspectRatio,
    errorMessage,
    getCachedCanvas,
    requestPageCanvas,
    schedulePrefetch,
    renderThumbnailToCanvas,
    reload,
  };
}
