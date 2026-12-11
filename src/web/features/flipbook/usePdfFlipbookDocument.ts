'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from 'pdfjs-dist/types/src/display/api';

export type FlipbookLoadStatus = 'loading' | 'ready' | 'error';

export interface UsePdfFlipbookResult {
  status: FlipbookLoadStatus;
  loadProgress: number;
  numPages: number;
  aspectRatio: number;
  errorMessage: string | null;
  renderPageToImageUrl: (pageNumber: number, targetWidth: number) => Promise<string | null>;
  renderThumbnailToCanvas: (
    pageNumber: number,
    canvas: HTMLCanvasElement,
    targetWidth: number,
  ) => Promise<void>;
}

const DEFAULT_A4_RATIO = 210 / 297;

export function usePdfFlipbookDocument(pdfUrl: string): UsePdfFlipbookResult {
  const [status, setStatus] = useState<FlipbookLoadStatus>('loading');
  const [loadProgress, setLoadProgress] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(DEFAULT_A4_RATIO);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightImageRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const thumbTasksRef = useRef<Map<HTMLCanvasElement, RenderTask>>(new Map());

  const revokeAllCachedUrls = useCallback(() => {
    for (const url of blobUrlCacheRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    blobUrlCacheRef.current.clear();
    inFlightImageRef.current.clear();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;

    setStatus('loading');
    setLoadProgress(0);
    setNumPages(0);
    setErrorMessage(null);
    revokeAllCachedUrls();

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const task = pdfjs.getDocument({
          url: pdfUrl,
          cMapPacked: true,
          disableAutoFetch: false,
          disableStream: false,
        });
        loadingTask = task;

        task.onProgress = ({ loaded, total }: { loaded: number; total?: number }) => {
          if (cancelled) return;
          if (total && total > 0) {
            const pct = Math.min(100, Math.round((loaded / total) * 100));
            setLoadProgress(pct);
          }
        };

        const doc = await task.promise;
        if (cancelled) {
          await doc.cleanup();
          await task.destroy();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);

        try {
          const firstPage = await doc.getPage(1);
          if (!cancelled) {
            const viewport = firstPage.getViewport({ scale: 1 });
            if (viewport.width > 0 && viewport.height > 0) {
              const ratio = viewport.width / viewport.height;
              setAspectRatio(Math.min(2, Math.max(0.5, ratio)));
            }
          }
        } catch {
          // Keep default A4 ratio if page 1 metadata inspection fails
        }

        if (!cancelled) {
          setLoadProgress(100);
          setStatus('ready');
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Không thể tải tài liệu PDF.';
        setErrorMessage(msg);
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      for (const renderTask of thumbTasksRef.current.values()) {
        renderTask.cancel();
      }
      thumbTasksRef.current.clear();
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup().catch(() => {});
        pdfDocRef.current = null;
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
      revokeAllCachedUrls();
    };
  }, [pdfUrl, revokeAllCachedUrls]);

  const renderPageToImageUrl = useCallback(
    async (pageNumber: number, targetWidth: number): Promise<string | null> => {
      const doc = pdfDocRef.current;
      if (!doc || pageNumber < 1 || pageNumber > doc.numPages) return null;

      const bucketWidth = Math.max(360, Math.round(targetWidth / 120) * 120);
      const cacheKey = `${pageNumber}@${bucketWidth}`;
      const cached = blobUrlCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const existing = inFlightImageRef.current.get(cacheKey);
      if (existing) return existing;

      const promise = (async (): Promise<string | null> => {
        try {
          const page = await doc.getPage(pageNumber);
          if (pdfDocRef.current !== doc) return null;

          const baseViewport = page.getViewport({ scale: 1 });
          const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
          const scale = (bucketWidth / baseViewport.width) * dpr;
          const viewport = page.getViewport({ scale });

          const offscreen = document.createElement('canvas');
          offscreen.width = Math.max(1, Math.floor(viewport.width));
          offscreen.height = Math.max(1, Math.floor(viewport.height));

          const ctx = offscreen.getContext('2d');
          if (!ctx) return null;

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, offscreen.width, offscreen.height);

          await page.render({ canvasContext: ctx, viewport, canvas: offscreen }).promise;
          if (pdfDocRef.current !== doc) return null;

          const blob = await new Promise<Blob | null>((resolve) =>
            offscreen.toBlob((result) => resolve(result), 'image/jpeg', 0.92),
          );
          if (!blob || pdfDocRef.current !== doc) return null;

          const objectUrl = URL.createObjectURL(blob);
          blobUrlCacheRef.current.set(cacheKey, objectUrl);
          return objectUrl;
        } catch {
          return null;
        } finally {
          inFlightImageRef.current.delete(cacheKey);
        }
      })();

      inFlightImageRef.current.set(cacheKey, promise);
      return promise;
    },
    [],
  );

  const renderThumbnailToCanvas = useCallback(
    async (pageNumber: number, canvas: HTMLCanvasElement, targetWidth: number): Promise<void> => {
      const doc = pdfDocRef.current;
      if (!doc || pageNumber < 1 || pageNumber > doc.numPages) return;

      const prevTask = thumbTasksRef.current.get(canvas);
      if (prevTask) {
        prevTask.cancel();
        thumbTasksRef.current.delete(canvas);
      }

      try {
        const page = await doc.getPage(pageNumber);
        if (pdfDocRef.current !== doc) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        thumbTasksRef.current.set(canvas, task);
        await task.promise;
        if (thumbTasksRef.current.get(canvas) === task) {
          thumbTasksRef.current.delete(canvas);
        }
      } catch {
        // Ignore cancelled thumbnail render tasks
      }
    },
    [],
  );

  return {
    status,
    loadProgress,
    numPages,
    aspectRatio,
    errorMessage,
    renderPageToImageUrl,
    renderThumbnailToCanvas,
  };
}
