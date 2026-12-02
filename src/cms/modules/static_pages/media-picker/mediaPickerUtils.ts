import type { CmsMediaPickerItem, MediaAsset } from '@/features/media/types';
import { resolveAllowedVideoEmbedSrc } from '@/shared/lib/rich-text-embeds';

export type MediaSortBy = 'newest' | 'name' | 'size';

export const MEDIA_FOLDER_ALL = 'f_all';
export const MEDIA_FOLDER_UNASSIGNED = '__unassigned__';
export const DIRECT_VIDEO_REGEX = /\.(mp4|webm|ogg)(\?.*)?$/i;

export const legacyMockImageAliases: Record<string, string> = {
  media_home_social: 'ast_08',
  media_hero_01: 'ast_01',
  media_hero_02: 'ast_04',
  media_home_intro: 'ast_12',
  media_about_hero: 'ast_03',
  media_about_overview: 'ast_12',
  media_award_01: 'ast_06',
  media_award_02: 'ast_08',
  media_award_03: 'ast_10',
};

/** Compatibility default for modules not migrated to an injected Media data source yet. */
export const pageBuilderImages: CmsMediaPickerItem[] = [];

export function findPageBuilderImage(id: string, images: CmsMediaPickerItem[] = pageBuilderImages) {
  if (!id) return undefined;
  if (id.startsWith('data:image/')) {
    return { id, filename: 'Ảnh tải từ máy', title: 'Ảnh tải từ máy', url: id };
  }
  if (id.startsWith('/api/media/')) {
    const assetId = id.replace('/api/media/', '').split('?')[0];
    const match = images.find((asset) => asset.id === assetId);
    if (match) return { ...match, url: id };
    return { id, filename: 'Ảnh Media', title: 'Ảnh Media', url: id };
  }
  if (id.startsWith('/') || id.startsWith('http://') || id.startsWith('https://')) {
    const filename = id.split('/').pop()?.split('?')[0] || id;
    return { id, filename, title: filename, url: id };
  }
  const resolvedId = legacyMockImageAliases[id] ?? id;
  return images.find((asset) => asset.id === resolvedId || asset.url === resolvedId);
}

export function isCustomExternalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('/api/media/')) return true;
  return false;
}

export function parseInitialMediaSelection(currentId: string): { assetId: string; variantId: string } {
  const trimmed = (currentId || '').trim();
  if (!trimmed) return { assetId: '', variantId: 'original' };

  if (trimmed.startsWith('/api/media/')) {
    const [pathPart, queryPart = ''] = trimmed.replace('/api/media/', '').split('?');
    const params = new URLSearchParams(queryPart);
    const variant = params.get('variant')?.trim() || 'original';
    return { assetId: pathPart, variantId: variant };
  }

  return {
    assetId: legacyMockImageAliases[trimmed] ?? trimmed,
    variantId: 'original',
  };
}

export function getSelectedMediaValue(
  asset: Pick<CmsMediaPickerItem, 'id' | 'url'>,
  returnValue: 'id' | 'url',
  variantId = 'original'
): string {
  if (variantId && variantId !== 'original' && !asset.id.startsWith('uploaded_')) {
    return `/api/media/${asset.id}?variant=${variantId}`;
  }
  if (returnValue === 'id' && !asset.id.startsWith('uploaded_')) {
    return asset.id;
  }
  if (asset.id.startsWith('uploaded_') || asset.url.startsWith('data:')) {
    return asset.url;
  }
  return `/api/media/${asset.id}`;
}

export function validateMediaLink(
  raw: string
): { ok: true; value: string; error?: string } | { ok: false; error: string; value?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Vui lòng dán đường dẫn ảnh hoặc video YouTube.' };
  }
  if (/^(javascript|vbscript|data:text\/html):/i.test(trimmed)) {
    return { ok: false, error: 'Đường dẫn không hợp lệ hoặc không an toàn.' };
  }
  const embedSrc = resolveAllowedVideoEmbedSrc(trimmed);
  if (embedSrc) {
    return { ok: true, value: trimmed };
  }
  if (/^(https?:\/\/|\/)/i.test(trimmed)) {
    return { ok: true, value: trimmed };
  }
  return {
    ok: false,
    error: 'Đường dẫn phải bắt đầu bằng https://, http:// hoặc / (ví dụ: https://... hoặc link YouTube).',
  };
}

export function slugifyFolderAlias(name: string): string {
  const ascii = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return ascii || `folder-${Date.now().toString(36)}`;
}

export function formatMediaFileSize(kb: number): string {
  if (!Number.isFinite(kb) || kb <= 0) return '0 KB';
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

export function filterAndSortMediaAssets(
  assets: MediaAsset[],
  options: { folderId: string; query: string; sortBy: MediaSortBy }
): MediaAsset[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  const filtered = assets.filter((asset) => {
    if (options.folderId === MEDIA_FOLDER_UNASSIGNED) {
      if (asset.folder_id) return false;
    } else if (options.folderId !== MEDIA_FOLDER_ALL) {
      if (asset.folder_id !== options.folderId) return false;
    }

    if (!normalizedQuery) return true;
    return (
      asset.title.toLowerCase().includes(normalizedQuery) ||
      asset.filename.toLowerCase().includes(normalizedQuery) ||
      asset.alt_text.toLowerCase().includes(normalizedQuery)
    );
  });

  const sorted = [...filtered];
  if (options.sortBy === 'name') {
    sorted.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  } else if (options.sortBy === 'size') {
    sorted.sort((a, b) => b.file_size_kb - a.file_size_kb);
  } else {
    sorted.sort((a, b) => {
      const timeDiff = new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      return Number.isFinite(timeDiff) && timeDiff !== 0 ? timeDiff : Number(b.id) - Number(a.id);
    });
  }

  return sorted;
}
