'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const DWELL_DELAY_MS = 600;
const TRACK_ENDPOINT = '/api/analytics/pageview';

/**
 * Lightweight First-Party page view tracker mounted ONLY in the public layout.
 * Hardening guarantees:
 * - Never fires inside iframes (e.g. CMS responsive preview frames)
 * - Never fires on 404 Not Found pages (`[data-cic-not-found="true"]`)
 * - Waits until tab is visible + 600ms dwell time (filters instant link previews & prefetches)
 * - Sends only canonical pathname (no query strings / PII) via `navigator.sendBeacon`
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const lastSentRef = useRef<{ path: string; at: number } | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith('/cms')) return;
    if (typeof window === 'undefined' || window.self !== window.top) return;

    let timerId: number | null = null;
    let cancelled = false;

    const sendBeaconNow = () => {
      if (cancelled) return;
      if (document.visibilityState !== 'visible') return;
      if (document.querySelector('[data-cic-not-found="true"]')) return;
      if (document.querySelector('[data-cic-no-track="true"]')) return;

      const now = Date.now();
      const prev = lastSentRef.current;
      if (prev && prev.path === pathname && now - prev.at < 30_000) {
        return;
      }
      lastSentRef.current = { path: pathname, at: now };

      const payload = JSON.stringify({ path: pathname });
      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(TRACK_ENDPOINT, blob);
      } else {
        void fetch(TRACK_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => undefined);
      }
    };

    const scheduleSend = () => {
      if (cancelled || timerId !== null) return;
      if (document.visibilityState !== 'visible') return;
      timerId = window.setTimeout(() => {
        timerId = null;
        sendBeaconNow();
      }, DWELL_DELAY_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleSend();
      } else if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    scheduleSend();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pathname]);

  return null;
}
