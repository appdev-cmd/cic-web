'use client';

import { useEffect, useRef, useState } from 'react';
import { replaceBrowserQueryString } from './urlFilterSync';

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

interface UseUrlFilterSyncOptions {
  enabled: boolean;
  queryString: string;
  onPopState: (params: URLSearchParams) => void;
}

/**
 * Synchronizes local filter state to the browser query string via history.replaceState
 * without triggering a full reload, and restores state on Back/Forward navigation.
 */
export function useUrlFilterSync({
  enabled,
  queryString,
  onPopState,
}: UseUrlFilterSyncOptions): void {
  const isMountedRef = useRef(false);
  const skipNextWriteRef = useRef(false);
  const onPopStateRef = useRef(onPopState);

  useEffect(() => {
    onPopStateRef.current = onPopState;
  }, [onPopState]);

  useEffect(() => {
    if (!enabled) return;
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    if (skipNextWriteRef.current) {
      skipNextWriteRef.current = false;
      return;
    }
    replaceBrowserQueryString(queryString);
  }, [enabled, queryString]);

  useEffect(() => {
    if (!enabled) return;
    const handlePopState = () => {
      skipNextWriteRef.current = true;
      onPopStateRef.current(new URLSearchParams(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [enabled]);
}
