import {
  formatVietnamScheduleLabel,
  parseVietnamTimestampMs,
  toVietnamDateTimeLocalValue,
  toVietnamIsoTimestamp,
} from '@/shared/lib/vietnam-time';

const SCHEDULE_GRACE_MS = 30 * 1000;

export { formatVietnamScheduleLabel, toVietnamDateTimeLocalValue, toVietnamIsoTimestamp };

/**
 * Returns true when a published article is scheduled for future auto-publication.
 */
export function isNewsScheduled(
  published: boolean | undefined,
  startTime?: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!published) return false;
  const targetMs = parseVietnamTimestampMs(startTime);
  if (targetMs === null) return false;
  return targetMs > nowMs + SCHEDULE_GRACE_MS;
}

/**
 * Returns true when a datetime-local input value is in the future (Vietnam time).
 */
export function isLocalDateTimeInFuture(
  localInputValue?: string | null,
  nowMs: number = Date.now()
): boolean {
  const targetMs = parseVietnamTimestampMs(localInputValue);
  if (targetMs === null) return false;
  return targetMs > nowMs + SCHEDULE_GRACE_MS;
}
