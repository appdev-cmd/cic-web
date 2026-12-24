import type { HomeEcosystemItemModel } from './models';

export function parseEcosystemStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
      .filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,|\n]/)
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return [];
}

export interface NormalizeEcosystemItemOptions {
  normalizeImage?: (value: unknown) => string;
}

export function normalizeHomeEcosystemItem(
  item: Record<string, unknown>,
  index: number,
  options?: NormalizeEcosystemItemOptions,
): HomeEcosystemItemModel {
  const desc =
    typeof item.desc === 'string' && item.desc
      ? item.desc
      : typeof item.description === 'string'
        ? item.description
        : '';
  const badge =
    typeof item.badge === 'string' && item.badge
      ? item.badge
      : typeof item.tag === 'string' && item.tag
        ? item.tag
        : 'Công nghệ';
  const rawImg = item.image || item.imageId || item.img || '';
  const image = options?.normalizeImage
    ? options.normalizeImage(rawImg)
    : typeof rawImg === 'string'
      ? rawImg
      : '';
  const imageId =
    typeof item.imageId === 'string' && item.imageId
      ? item.imageId
      : typeof item.image === 'string' && item.image
        ? item.image
        : undefined;

  const capabilities = parseEcosystemStringList(item.capabilities);
  const relatedIds = parseEcosystemStringList(item.relatedIds);

  return {
    id: String(item.id || `eco-${index + 1}`),
    title: typeof item.title === 'string' ? item.title : '',
    desc,
    tag: badge,
    badge,
    link: typeof item.link === 'string' ? item.link : '',
    image,
    imageId,
    view: item.view === 'services' ? 'services' : 'products',
    activeLink: item.activeLink === 'Dịch vụ' ? 'Dịch vụ' : 'Sản phẩm',
    serviceId:
      typeof item.serviceId === 'string'
        ? item.serviceId
        : item.serviceId === null
          ? null
          : undefined,
    ...(capabilities.length > 0 ? { capabilities } : {}),
    ...(relatedIds.length > 0 ? { relatedIds } : {}),
  };
}
