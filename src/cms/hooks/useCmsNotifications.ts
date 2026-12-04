'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getCmsNotificationsAction,
  markNotificationAsReadAction,
  markAllNotificationsAsReadAction,
} from '@/server/notifications/actions';
import type { CmsNotificationItem, GetNotificationsResult } from '@/server/notifications/types';
import { playNotificationSound } from '../utils/soundAlert';

const SOUND_STORAGE_KEY = 'cic_cms_notification_sound_enabled';
const POLLING_INTERVAL_MS = 120_000;
const CLIENT_DEDUPE_TTL_MS = 15_000;

let sharedNotificationsInFlight: Promise<GetNotificationsResult> | null = null;
let sharedNotificationsCache: { data: GetNotificationsResult; fetchedAt: number } | null = null;

function fetchNotificationsShared(force = false): Promise<GetNotificationsResult> {
  if (
    !force &&
    sharedNotificationsCache &&
    Date.now() - sharedNotificationsCache.fetchedAt < CLIENT_DEDUPE_TTL_MS
  ) {
    return Promise.resolve(sharedNotificationsCache.data);
  }
  if (!force && sharedNotificationsInFlight) {
    return sharedNotificationsInFlight;
  }
  const req = getCmsNotificationsAction({ limit: 15 })
    .then((res) => {
      sharedNotificationsCache = { data: res, fetchedAt: Date.now() };
      return res;
    })
    .finally(() => {
      if (sharedNotificationsInFlight === req) {
        sharedNotificationsInFlight = null;
      }
    });
  sharedNotificationsInFlight = req;
  return req;
}

export interface UseCmsNotificationsReturn {
  notifications: CmsNotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  markAsRead: (id: string | number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useCmsNotifications(): UseCmsNotificationsReturn {
  const [notifications, setNotifications] = useState<CmsNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const prevLatestIdRef = useRef<string | null>(null);
  const isMountedRef = useRef<boolean>(false);
  const consecutiveFailuresRef = useRef<number>(0);

  // Initialize sound preference safely after mount
  useEffect(() => {
    isMountedRef.current = true;
    try {
      const stored = localStorage.getItem(SOUND_STORAGE_KEY);
      if (stored !== null) {
        setSoundEnabled(stored === 'true');
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const fetchNotifications = useCallback(async (isBackground = false, force = false) => {
    if (isBackground && consecutiveFailuresRef.current >= 3) {
      return;
    }
    if (!isBackground) setIsLoading(true);
    try {
      const res = await fetchNotificationsShared(force);
      consecutiveFailuresRef.current = 0;
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);

      // Detect new arrival
      if (res.notifications.length > 0) {
        const latestId = res.notifications[0].id;
        if (
          prevLatestIdRef.current !== null &&
          latestId !== prevLatestIdRef.current &&
          res.unreadCount > 0
        ) {
          // Play chime if enabled
          const sound = localStorage.getItem(SOUND_STORAGE_KEY) !== 'false';
          if (sound) {
            playNotificationSound();
          }
        }
        prevLatestIdRef.current = latestId;
      }
    } catch (error) {
      consecutiveFailuresRef.current += 1;
      // Avoid noisy console errors when a long-idle tab encounters a transient timeout or deployment skew
      if (!isBackground || consecutiveFailuresRef.current === 1) {
        console.warn('[useCmsNotifications] Tạm thời không thể đồng bộ thông báo:', error instanceof Error ? error.message : error);
      }
    } finally {
      if (!isBackground) setIsLoading(false);
    }
  }, []);

  // Initial fetch and SWR Polling
  useEffect(() => {
    void fetchNotifications(false);

    const intervalTimer = setInterval(() => {
      // Only poll when tab is visible
      if (typeof document !== 'undefined' && !document.hidden) {
        void fetchNotifications(true, true);
      }
    }, POLLING_INTERVAL_MS);

    return () => {
      clearInterval(intervalTimer);
    };
  }, [fetchNotifications]);

  const markAsRead = useCallback(async (id: string | number) => {
    const numId = Number(id);
    if (isNaN(numId)) return;

    // Optimistic update
    setNotifications((prev) =>
      prev.map((item) => (item.id === String(id) ? { ...item, unread: false } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await markNotificationAsReadAction(numId);
      sharedNotificationsCache = null;
    } catch (err) {
      console.error('[markAsRead Error]:', err);
      // Revert if error
      void fetchNotifications(true, true);
    }
  }, [fetchNotifications]);

  const markAllAsRead = useCallback(async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
    setUnreadCount(0);

    try {
      await markAllNotificationsAsReadAction();
      sharedNotificationsCache = null;
    } catch (err) {
      console.error('[markAllAsRead Error]:', err);
      void fetchNotifications(true, true);
    }
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    soundEnabled,
    toggleSound,
    markAsRead,
    markAllAsRead,
    refresh: () => fetchNotifications(false, true),
  };
}
