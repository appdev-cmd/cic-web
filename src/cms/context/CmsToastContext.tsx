'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface CmsToastContextValue {
  toast: {
    show: (message: string, duration?: number) => void;
    success: (message: string, duration?: number) => void;
    error: (message: string, duration?: number) => void;
    info: (message: string, duration?: number) => void;
    warning: (message: string, duration?: number) => void;
  };
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  dismissToast: (id: string) => void;
}

const CmsToastContext = createContext<CmsToastContextValue | null>(null);

const TOAST_STYLES: Record<
  ToastType,
  { container: string; iconWrap: string; icon: React.ReactNode }
> = {
  success: {
    container:
      'border-emerald-200 bg-white text-slate-800 shadow-[0_12px_32px_-8px_rgba(16,185,129,0.22)] dark:border-emerald-800/70 dark:bg-slate-800 dark:text-slate-100',
    iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    icon: <CheckCircle2 className="size-4 shrink-0" />,
  },
  error: {
    container:
      'border-rose-200 bg-white text-slate-800 shadow-[0_12px_32px_-8px_rgba(244,63,94,0.22)] dark:border-rose-800/70 dark:bg-slate-800 dark:text-slate-100',
    iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    icon: <AlertCircle className="size-4 shrink-0" />,
  },
  warning: {
    container:
      'border-amber-200 bg-white text-slate-800 shadow-[0_12px_32px_-8px_rgba(245,158,11,0.22)] dark:border-amber-800/70 dark:bg-slate-800 dark:text-slate-100',
    iconWrap: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    icon: <AlertTriangle className="size-4 shrink-0" />,
  },
  info: {
    container:
      'border-orange-200 bg-white text-slate-800 shadow-[0_12px_32px_-8px_rgba(249,115,22,0.18)] dark:border-orange-800/70 dark:bg-slate-800 dark:text-slate-100',
    iconWrap: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    icon: <Info className="size-4 shrink-0" />,
  },
};

function inferToastType(message: string): ToastType {
  const lower = message.trim().toLowerCase();
  if (
    lower.startsWith('lỗi') ||
    lower.startsWith('không thể') ||
    lower.startsWith('bạn không có quyền') ||
    lower.includes('thất bại') ||
    lower.includes('có lỗi xảy ra')
  ) {
    return 'error';
  }
  if (
    lower.startsWith('vui lòng') ||
    lower.startsWith('chỉ ') ||
    lower.startsWith('cần ') ||
    lower.includes('không hợp lệ') ||
    lower.includes('đã tồn tại')
  ) {
    return 'warning';
  }
  return 'success';
}

export function CmsToastProvider({ children }: { children: React.ReactNode }) {
  // Prevent nested providers from ever rendering duplicate viewports
  const existingParent = useContext(CmsToastContext);
  if (existingParent) {
    return <>{children}</>;
  }

  return <CmsToastRoot>{children}</CmsToastRoot>;
}

function CmsToastRoot({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const recentRef = useRef<{ message: string; at: number } | null>(null);

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type?: ToastType, duration = 3800) => {
      const normalized = message.trim();
      if (!normalized) return;

      const now = Date.now();
      if (recentRef.current && recentRef.current.message === normalized && now - recentRef.current.at < 1200) {
        return;
      }
      recentRef.current = { message: normalized, at: now };

      const resolvedType = type ?? inferToastType(normalized);
      const id = `toast_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const newItem: ToastItem = { id, type: resolvedType, message: normalized, duration };

      setToasts((prev) => {
        // Deduplicate any visible toast with the exact same message
        const filtered = prev.filter((item) => item.message !== normalized);
        return [...filtered.slice(-2), newItem];
      });

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
    },
    [dismissToast]
  );

  const toast = useMemo(
    () => ({
      show: (msg: string, dur?: number) => showToast(msg, undefined, dur),
      success: (msg: string, dur?: number) => showToast(msg, 'success', dur),
      error: (msg: string, dur?: number) => showToast(msg, 'error', dur),
      info: (msg: string, dur?: number) => showToast(msg, 'info', dur),
      warning: (msg: string, dur?: number) => showToast(msg, 'warning', dur),
    }),
    [showToast]
  );

  const contextValue = useMemo(
    () => ({
      toast,
      showToast,
      dismissToast,
    }),
    [toast, showToast, dismissToast]
  );

  return (
    <CmsToastContext.Provider value={contextValue}>
      {children}
      {/* Unified CMS Toast Viewport — single source of truth, light surface, zero black */}
      <aside
        aria-label="Thông báo hệ thống"
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-[9999] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5 sm:w-full"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type];
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs font-semibold backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200 ${style.container}`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}>
                  {style.icon}
                </span>
                <span className="break-words leading-snug">{item.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Đóng thông báo"
                className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </aside>
    </CmsToastContext.Provider>
  );
}

export function useCmsToast() {
  const ctx = useContext(CmsToastContext);
  if (!ctx) {
    throw new Error('useCmsToast must be used within a CmsToastProvider');
  }
  return ctx;
}
