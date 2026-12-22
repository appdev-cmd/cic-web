import 'server-only';

export const DEPENDENCY_LIST_LIMIT = 50;

export function buildSearchHref(basePath: string, query?: string | null): string {
  const clean = (query ?? '').trim();
  if (!clean) return basePath;
  return `${basePath}?search=${encodeURIComponent(clean)}`;
}

export function parseNumericId(raw: string | number): number {
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error('ID bản ghi không hợp lệ.');
  }
  return value;
}

export function pickLocalizedText(
  locale: 'vi' | 'en',
  viValue: unknown,
  enValue: unknown,
  fallback: string,
): string {
  const vi = String(viValue ?? '').trim();
  const en = String(enValue ?? '').trim();
  if (locale === 'en' && en) return en;
  if (vi) return vi;
  if (en) return en;
  return fallback;
}

export function formatPublishStatus(raw: unknown): string {
  if (raw === true || raw === 1 || raw === '1' || raw === 'active' || raw === 'published') {
    return 'Đang hiển thị';
  }
  if (raw === 'draft') return 'Bản nháp';
  if (raw === 'archived' || raw === 'inactive') return 'Đã ẩn';
  return 'Bản nháp';
}

export function resolveEmbedOwnerHref(ownerType: unknown, ownerLabel?: string): string {
  const type = String(ownerType ?? '').toLowerCase();
  if (type.includes('product')) return buildSearchHref('/cms/products', ownerLabel);
  if (type.includes('service')) return buildSearchHref('/cms/services', ownerLabel);
  if (type.includes('project')) return buildSearchHref('/cms/projects', ownerLabel);
  if (type.includes('news') || type.includes('article')) return buildSearchHref('/cms/news', ownerLabel);
  if (type.includes('event')) return buildSearchHref('/cms/events', ownerLabel);
  if (type.includes('page') || type.includes('static')) return '/cms/static-pages';
  return '/cms/static-pages';
}

export function resolveEmbedOwnerTypeLabel(ownerType: unknown): string {
  const type = String(ownerType ?? '').toLowerCase();
  if (type.includes('product')) return 'Sản phẩm';
  if (type.includes('service')) return 'Dịch vụ';
  if (type.includes('project')) return 'Dự án';
  if (type.includes('news') || type.includes('article')) return 'Bài viết';
  if (type.includes('event')) return 'Sự kiện';
  if (type.includes('page') || type.includes('static')) return 'Trang tĩnh';
  return 'Nội dung';
}

export const SALES_OWNER_SLOTS = [
  { column: 'lienhe', label: 'Liên hệ chính' },
  { column: 'lienhe_kd', label: 'Kinh doanh' },
  { column: 'lienhe_kt', label: 'Kỹ thuật' },
  { column: 'lienhe_kdmb', label: 'Kinh doanh miền Bắc' },
  { column: 'lienhe_kdmn', label: 'Kinh doanh miền Nam' },
] as const;

export function parseCsvNumericIds(raw: unknown): number[] {
  return String(raw ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map((part) => Number(part))
    .filter((id) => Number.isSafeInteger(id) && id > 0);
}
