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

const SYSTEM_FOLDER_ALIAS_SET = new Set<string>(
  Object.values(MEDIA_FOLDER_ALIASES).flatMap((aliases) => aliases.map((alias) => alias.toLowerCase()))
);

/**
 * Returns true if the given folder alias belongs to one of the 7 protected system default folders.
 */
export function isSystemDefaultMediaFolderAlias(alias: string | null | undefined): boolean {
  if (!alias) return false;
  return SYSTEM_FOLDER_ALIAS_SET.has(alias.trim().toLowerCase());
}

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
