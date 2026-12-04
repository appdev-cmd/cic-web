import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { MediaLocale } from '../constants';

interface DefaultMediaFolderSeed {
  name: string;
  alias: string;
  icon: string;
}

const DEFAULT_MEDIA_FOLDERS: Record<MediaLocale, readonly DefaultMediaFolderSeed[]> = {
  vi: [
    { name: 'Tin tức', alias: 'tin-tuc', icon: 'Newspaper' },
    { name: 'Sản phẩm', alias: 'san-pham', icon: 'Box' },
    { name: 'Sự kiện', alias: 'su-kien', icon: 'Calendar' },
    { name: 'Dự án', alias: 'du-an', icon: 'Building2' },
    { name: 'Dịch vụ', alias: 'dich-vu', icon: 'Briefcase' },
    { name: 'Banner & Trang tĩnh', alias: 'banner-trang-tinh', icon: 'LayoutTemplate' },
    { name: 'Logo & Đối tác', alias: 'logo-doi-tac', icon: 'Award' },
  ],
  en: [
    { name: 'News', alias: 'news', icon: 'Newspaper' },
    { name: 'Products', alias: 'products', icon: 'Box' },
    { name: 'Events', alias: 'events', icon: 'Calendar' },
    { name: 'Projects', alias: 'projects', icon: 'Building2' },
    { name: 'Services', alias: 'services', icon: 'Briefcase' },
    { name: 'Banners & Pages', alias: 'banners-pages', icon: 'LayoutTemplate' },
    { name: 'Logos & Partners', alias: 'logos-partners', icon: 'Award' },
  ],
};

declare global {
  var __cicSeededMediaWorkspaces: Set<MediaLocale> | undefined;
}

const seededWorkspaces =
  globalThis.__cicSeededMediaWorkspaces ??
  (globalThis.__cicSeededMediaWorkspaces = new Set<MediaLocale>());

/**
 * Seeds default Media folders once per empty workspace so editors start
 * with structured categories instead of a flat, unorganized asset list.
 */
export async function ensureDefaultMediaFolders(locale: MediaLocale): Promise<void> {
  if (seededWorkspaces.has(locale)) return;

  const sql = getPostgresClient();
  const [existing] = await sql<{ total: number }[]>`
    SELECT count(*)::int AS total
    FROM cic_media_folders
    WHERE workspace = ${locale}
  `;

  if ((existing?.total ?? 0) > 0) {
    seededWorkspaces.add(locale);
    return;
  }

  const seeds = DEFAULT_MEDIA_FOLDERS[locale];
  for (const [index, folder] of seeds.entries()) {
    await sql`
      INSERT INTO cic_media_folders (workspace, name, alias, icon, ordering)
      SELECT ${locale}, ${folder.name}, ${folder.alias}, ${folder.icon}, ${index}
      WHERE NOT EXISTS (
        SELECT 1
        FROM cic_media_folders
        WHERE workspace = ${locale} AND alias = ${folder.alias}
      )
    `;
  }

  seededWorkspaces.add(locale);
}
