const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const SCHEDULE_GRACE_MS = 30 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseTimestampMs(raw?: string | null): number | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;

  // If the string is a bare datetime-local value ("YYYY-MM-DDTHH:mm" or "YYYY-MM-DD HH:mm[:ss]"),
  // interpret it in Vietnam Standard Time (UTC+7).
  const normalized = value.replace(' ', 'T');
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const candidate = hasTimezone
    ? normalized
    : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)
    ? `${normalized}:00+07:00`
    : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(normalized)
    ? `${normalized}+07:00`
    : normalized;

  const ms = Date.parse(candidate);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Formats an ISO timestamp (or current time when omitted) as `YYYY-MM-DDTHH:mm`
 * in Vietnam Standard Time (UTC+7) for `<input type="datetime-local">`.
 */
export function toVietnamDateTimeLocalValue(raw?: string | null): string {
  const ms = parseTimestampMs(raw) ?? Date.now();
  const vn = new Date(ms + VN_OFFSET_MS);
  return `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}T${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`;
}

/**
 * Converts a `<input type="datetime-local">` value (Vietnam time) into an
 * unambiguous ISO-8601 timestamp with `+07:00` offset for Postgres `timestamptz`.
 */
export function toVietnamIsoTimestamp(localOrIso?: string | null): string {
  const value = String(localOrIso ?? '').trim();
  if (!value) return new Date().toISOString();
  const normalized = value.replace(' ', 'T');
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)) {
    return normalized;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    return `${normalized}:00+07:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(normalized)) {
    return `${normalized}+07:00`;
  }
  const ms = parseTimestampMs(value);
  return ms === null ? new Date().toISOString() : new Date(ms).toISOString();
}

/**
 * Returns true when a published article is scheduled for future auto-publication.
 */
export function isNewsScheduled(
  published: boolean | undefined,
  startTime?: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!published) return false;
  const targetMs = parseTimestampMs(startTime);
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
  const targetMs = parseTimestampMs(localInputValue);
  if (targetMs === null) return false;
  return targetMs > nowMs + SCHEDULE_GRACE_MS;
}

/**
 * Formats a scheduled timestamp cleanly in Vietnam time: `HH:mm DD/MM/YYYY`.
 */
export function formatVietnamScheduleLabel(raw?: string | null): string {
  const ms = parseTimestampMs(raw);
  if (ms === null) return '';
  const vn = new Date(ms + VN_OFFSET_MS);
  return `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())} ${pad2(vn.getUTCDate())}/${pad2(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
}
