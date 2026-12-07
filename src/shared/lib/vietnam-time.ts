const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parses an ISO string or bare `YYYY-MM-DDTHH:mm` / `YYYY-MM-DD HH:mm[:ss]` timestamp,
 * interpreting timezone-less values in Vietnam Standard Time (Asia/Ho_Chi_Minh, UTC+7).
 */
export function parseVietnamTimestampMs(raw?: string | null): number | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;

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
 * Formats an ISO/local timestamp (or current time when omitted) as `YYYY-MM-DDTHH:mm`
 * in Vietnam Standard Time (UTC+7) for `<input type="datetime-local">`.
 */
export function toVietnamDateTimeLocalValue(raw?: string | null): string {
  const ms = parseVietnamTimestampMs(raw) ?? Date.now();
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
  const ms = parseVietnamTimestampMs(value);
  return ms === null ? new Date().toISOString() : new Date(ms).toISOString();
}

export interface VietnamDateTimeParts {
  day: string;
  monthIndex: number; // 0..11
  year: number;
  date: string; // DD/MM/YYYY
  time: string; // HH:mm
  dateTime: string; // DD/MM/YYYY HH:mm
}

/**
 * Formats an ISO/local timestamp into deterministic Vietnam Standard Time (`UTC+7`)
 * components across both server (UTC Vercel) and browser timezones.
 */
export function formatVietnamDateTimeParts(raw?: string | null): VietnamDateTimeParts | null {
  const ms = parseVietnamTimestampMs(raw);
  if (ms === null) return null;
  const vn = new Date(ms + VN_OFFSET_MS);
  const day = pad2(vn.getUTCDate());
  const monthIndex = vn.getUTCMonth();
  const month = pad2(monthIndex + 1);
  const year = vn.getUTCFullYear();
  const time = `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`;
  const date = `${day}/${month}/${year}`;
  return {
    day,
    monthIndex,
    year,
    date,
    time,
    dateTime: `${date} ${time}`,
  };
}

/**
 * Formats a timestamp cleanly in Vietnam time: `HH:mm DD/MM/YYYY`.
 */
export function formatVietnamScheduleLabel(raw?: string | null): string {
  const parts = formatVietnamDateTimeParts(raw);
  return parts ? `${parts.time} ${parts.date}` : '';
}

/**
 * Formats a Date or timestamp string as `YYYY-MM-DD HH:mm:ss` in Vietnam Standard Time (`UTC+7`),
 * preserving deterministic chronological sorting and timezone-safe display across UTC servers and browsers.
 */
export function formatVietnamSqlDateTime(raw?: Date | string | null): string {
  if (!raw) return '';
  const ms = raw instanceof Date ? raw.getTime() : parseVietnamTimestampMs(raw);
  if (ms === null || Number.isNaN(ms)) return String(raw);
  const vn = new Date(ms + VN_OFFSET_MS);
  return `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())} ${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}:${pad2(vn.getUTCSeconds())}`;
}

/**
 * Formats a hydration-safe relative timestamp string.
 * When `nowMs` is `null` (SSR & initial client hydration), returns deterministic `DD/MM HH:mm` in Vietnam time;
 * after mount, passing `Date.now()` upgrades to relative phrases without UTC/GMT+7 drift.
 */
export function formatVietnamRelativeTime(
  raw: string | undefined | null,
  nowMs: number | null,
  locale: 'vi' | 'en' = 'vi'
): string {
  if (!raw) return '';
  const ms = parseVietnamTimestampMs(raw);
  const parts = formatVietnamDateTimeParts(raw);
  if (ms === null || !parts) return raw;

  const isEn = locale === 'en';
  const shortDate = `${parts.day}/${pad2(parts.monthIndex + 1)}`;
  const shortDateTime = `${shortDate} ${parts.time}`;

  if (nowMs === null) {
    return shortDateTime;
  }

  const diffMs = Math.max(0, nowMs - ms);
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return isEn ? 'Just now' : 'Vừa xong';
  if (diffMinutes < 60) return isEn ? `${diffMinutes}m ago` : `${diffMinutes} phút trước`;
  if (diffHours < 24) return isEn ? `${diffHours}h ago` : `${diffHours} giờ trước`;
  if (diffDays === 1) return isEn ? 'Yesterday' : 'Hôm qua';
  if (diffDays < 7) return isEn ? `${diffDays}d ago` : `${diffDays} ngày trước`;
  return shortDate;
}
