import type { CmsMediaPickerItem } from '../../../../data/MediaPickerDataSource';
import type { PageBuilderEntityType } from '../../pageBuilderTypes';
import { findPageBuilderImage } from '../../PageMediaPickerModal';

export const ENTITY_MODULE_LINKS: Record<PageBuilderEntityType, { label: string; href: string }> = {
  project: { label: 'Quản lý Dự án gốc', href: '/cms/projects' },
  event: { label: 'Quản lý Sự kiện gốc', href: '/cms/events' },
  news: { label: 'Quản lý Tin tức gốc', href: '/cms/news' },
  product: { label: 'Quản lý Sản phẩm gốc', href: '/cms/products' },
  service: { label: 'Quản lý Dịch vụ gốc', href: '/cms/services' },
  partner: { label: 'Quản lý Đối tác gốc', href: '/cms/products' },
};

export const HIDDEN_CONFIG_KEYS = new Set([
  '_referenceSources',
  '_fieldStyles',
  '_visible',
  'tickerMode',
  'tickerLimit',
  'tickerNewsIds',
]);

export function resolvePreviewImageUrl(raw: string, mediaImages: CmsMediaPickerItem[]): string {
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  const foundMedia = mediaImages.find((m) => m.id === raw || m.url === raw);
  if (foundMedia) return foundMedia.thumbnail_url || foundMedia.url;
  const legacy = findPageBuilderImage(raw);
  return legacy?.thumbnail_url || legacy?.url || raw;
}
