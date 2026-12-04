/**
 * Canonical module folder keys shared between CMS UI pickers and server-side
 * automatic Media folder classification.
 */
export const MEDIA_DEFAULT_FOLDER_KEYS = [
  'news',
  'products',
  'events',
  'projects',
  'services',
  'banners-pages',
  'logos-partners',
] as const;

export type MediaDefaultFolderKey = (typeof MEDIA_DEFAULT_FOLDER_KEYS)[number];

export const MEDIA_FOLDER_ALIASES: Record<MediaDefaultFolderKey, readonly string[]> = {
  news: ['tin-tuc', 'news'],
  products: ['san-pham', 'products'],
  events: ['su-kien', 'events'],
  projects: ['du-an', 'projects'],
  services: ['dich-vu', 'services'],
  'banners-pages': ['banner-trang-tinh', 'banners-pages'],
  'logos-partners': ['logo-doi-tac', 'logos-partners'],
};

const VALID_FOLDER_KEY_SET = new Set<string>(MEDIA_DEFAULT_FOLDER_KEYS);

export function parseMediaFolderKey(raw: unknown): MediaDefaultFolderKey | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return VALID_FOLDER_KEY_SET.has(trimmed) ? (trimmed as MediaDefaultFolderKey) : null;
}

export function matchesDefaultMediaFolderAlias(
  folderAlias: string | undefined,
  key: MediaDefaultFolderKey | undefined
): boolean {
  if (!folderAlias || !key) return false;
  return MEDIA_FOLDER_ALIASES[key].includes(folderAlias);
}
