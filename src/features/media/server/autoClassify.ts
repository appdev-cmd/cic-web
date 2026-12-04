import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { MediaLocale } from '../constants';
import { MEDIA_FOLDER_ALIASES, type MediaDefaultFolderKey } from '../folderAliases';
import type { ScopeUsageRef } from '../types';
import { ensureDefaultMediaFolders } from './defaultFolders';
import { resolveMediaUsageMap } from './mediaUsageTracker';

const API_MEDIA_ID_REGEX = /\/api\/media\/(\d+)(?=$|[^0-9])/g;
const STORAGE_PATH_REGEX = /(?:vi|en)\/\d{4}-\d{2}\/[0-9a-f-]{8,}[^\s"'<>)]+/gi;

function extractMediaSignals(inputs: Array<string | null | undefined>): {
  assetIds: number[];
  storagePaths: string[];
} {
  const assetIdSet = new Set<number>();
  const pathSet = new Set<string>();

  for (const raw of inputs) {
    if (!raw || typeof raw !== 'string') continue;

    API_MEDIA_ID_REGEX.lastIndex = 0;
    let idMatch: RegExpExecArray | null;
    while ((idMatch = API_MEDIA_ID_REGEX.exec(raw)) !== null) {
      const parsed = Number(idMatch[1]);
      if (Number.isInteger(parsed) && parsed > 0) {
        assetIdSet.add(parsed);
      }
    }

    STORAGE_PATH_REGEX.lastIndex = 0;
    let pathMatch: RegExpExecArray | null;
    while ((pathMatch = STORAGE_PATH_REGEX.exec(raw)) !== null) {
      const cleaned = decodeURIComponent(pathMatch[0]).replace(/[)"']+$/, '');
      if (cleaned) pathSet.add(cleaned);
    }
  }

  return {
    assetIds: Array.from(assetIdSet),
    storagePaths: Array.from(pathSet),
  };
}

export async function resolveFolderIdByKey(
  locale: MediaLocale,
  folderKey: MediaDefaultFolderKey
): Promise<number | null> {
  await ensureDefaultMediaFolders(locale);
  const sql = getPostgresClient();
  const aliases = [...MEDIA_FOLDER_ALIASES[folderKey]];
  const rows = await sql<{ id: number }[]>`
    SELECT id
    FROM cic_media_folders
    WHERE workspace = ${locale}
      AND alias = ANY(${aliases}::text[])
    ORDER BY ordering ASC, id ASC
    LIMIT 1
  `;
  return rows[0]?.id ? Number(rows[0].id) : null;
}

/**
 * Automatically assigns any currently uncategorized Media assets referenced in `mediaInputs`
 * into the canonical folder matching `folderKey` (never overwriting existing manual folders).
 * Safe best-effort helper — errors are logged rather than blocking content saves.
 */
export async function assignUncategorizedMediaToFolder(
  mediaInputs: Array<string | null | undefined>,
  folderKey: MediaDefaultFolderKey,
  preferredLocale: MediaLocale = 'vi'
): Promise<number> {
  try {
    const { assetIds, storagePaths } = extractMediaSignals(mediaInputs);
    if (assetIds.length === 0 && storagePaths.length === 0) return 0;

    await Promise.all([ensureDefaultMediaFolders('vi'), ensureDefaultMediaFolders('en')]);
    const sql = getPostgresClient();

    const matchedAssets = await sql<{ id: number; storage_path: string }[]>`
      SELECT a.id, a.storage_path
      FROM cic_media_assets a
      WHERE a.deleted_at IS NULL
        AND NOT EXISTS (
          SELECT 1
          FROM cic_media_folder_assets fa
          WHERE fa.asset_id = a.id
        )
        AND (
          (cardinality(${assetIds}::bigint[]) > 0 AND a.id = ANY(${assetIds}::bigint[]))
          OR (cardinality(${storagePaths}::text[]) > 0 AND a.storage_path = ANY(${storagePaths}::text[]))
        )
    `;

    if (matchedAssets.length === 0) return 0;

    const [viFolderId, enFolderId] = await Promise.all([
      resolveFolderIdByKey('vi', folderKey),
      resolveFolderIdByKey('en', folderKey),
    ]);

    let assignedCount = 0;
    for (const asset of matchedAssets) {
      const assetWorkspace: MediaLocale = String(asset.storage_path || '').startsWith('en/') ? 'en' : 'vi';
      const targetFolderId =
        assetWorkspace === 'en'
          ? (enFolderId ?? viFolderId)
          : (preferredLocale === 'en' ? (viFolderId ?? enFolderId) : (viFolderId ?? enFolderId));
      if (!targetFolderId) continue;

      await sql`
        INSERT INTO cic_media_folder_assets (folder_id, asset_id, ordering)
        SELECT ${targetFolderId}, ${asset.id}, 0
        WHERE NOT EXISTS (
          SELECT 1
          FROM cic_media_folder_assets fa
          WHERE fa.asset_id = ${asset.id}
        )
      `;
      assignedCount += 1;
    }

    if (assignedCount > 0) {
      globalThis.__cicMediaUsageCache = undefined;
    }
    return assignedCount;
  } catch (error) {
    console.warn('[MediaAutoClassify] assignUncategorizedMediaToFolder warning:', error);
    return 0;
  }
}

function mapUsageRefToFolderKey(ref: ScopeUsageRef): MediaDefaultFolderKey | null {
  switch (ref.entity_type) {
    case 'event':
      return 'events';
    case 'news':
      return 'news';
    case 'product':
      return 'products';
    case 'project':
      return 'projects';
    case 'service':
      return 'services';
    case 'static_page':
    case 'cta':
      return 'banners-pages';
    case 'banner':
      return ref.path === '/cms/settings' ? 'logos-partners' : 'banners-pages';
    default:
      return null;
  }
}

function inferFolderKeyFromFilename(filename: string, title?: string): MediaDefaultFolderKey | null {
  const probe = `${filename} ${title ?? ''}`.toLowerCase();
  if (/(?:^|[-_\s])logo(?:[-_\s.]|$)/i.test(probe)) return 'logos-partners';
  if (/(?:hoi[_-]?thao|webinar|su[_-]?kien|event)/i.test(probe)) return 'events';
  if (/(?:banner|hero|slide)/i.test(probe)) return 'banners-pages';
  return null;
}

/**
 * Classifies uncategorized Media assets based on live CMS usage (`resolveMediaUsageMap`)
 * with safe filename heuristics as fallback when an asset has not yet been attached to content.
 */
export async function autoClassifyUncategorizedMediaAssets(): Promise<{
  classifiedCount: number;
  remainingUncategorized: number;
}> {
  await Promise.all([ensureDefaultMediaFolders('vi'), ensureDefaultMediaFolders('en')]);
  const sql = getPostgresClient();

  const uncategorized = await sql<{
    id: string;
    filename: string;
    storage_path: string;
    title: string | null;
  }[]>`
    SELECT a.id::text AS id, a.filename, a.storage_path, t.title
    FROM cic_media_assets a
    LEFT JOIN cic_media_asset_translations t ON t.asset_id = a.id AND t.locale = 'vi'
    WHERE a.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM cic_media_folder_assets fa
        WHERE fa.asset_id = a.id
      )
    ORDER BY a.id ASC
  `;

  if (uncategorized.length === 0) {
    return { classifiedCount: 0, remainingUncategorized: 0 };
  }

  const usageMap = await resolveMediaUsageMap(
    uncategorized.map((row) => ({
      id: String(row.id),
      storagePath: row.storage_path,
      variantPaths: [],
    }))
  );

  const folderCache = new Map<string, number | null>();
  const getFolder = async (loc: MediaLocale, key: MediaDefaultFolderKey) => {
    const cacheKey = `${loc}:${key}`;
    if (folderCache.has(cacheKey)) return folderCache.get(cacheKey) ?? null;
    const id = await resolveFolderIdByKey(loc, key);
    folderCache.set(cacheKey, id);
    return id;
  };

  let classifiedCount = 0;

  for (const asset of uncategorized) {
    const refs = usageMap.get(String(asset.id)) ?? [];
    let resolvedKey: MediaDefaultFolderKey | null = null;
    for (const ref of refs) {
      resolvedKey = mapUsageRefToFolderKey(ref);
      if (resolvedKey) break;
    }
    if (!resolvedKey) {
      resolvedKey = inferFolderKeyFromFilename(asset.filename, asset.title ?? undefined);
    }
    if (!resolvedKey) continue;

    const workspace: MediaLocale = String(asset.storage_path || '').startsWith('en/') ? 'en' : 'vi';
    const folderId =
      (await getFolder(workspace, resolvedKey)) ?? (await getFolder(workspace === 'en' ? 'vi' : 'en', resolvedKey));
    if (!folderId) continue;

    await sql`
      INSERT INTO cic_media_folder_assets (folder_id, asset_id, ordering)
      SELECT ${folderId}, ${Number(asset.id)}, 0
      WHERE NOT EXISTS (
        SELECT 1
        FROM cic_media_folder_assets fa
        WHERE fa.asset_id = ${Number(asset.id)}
      )
    `;
    classifiedCount += 1;
  }

  if (classifiedCount > 0) {
    globalThis.__cicMediaUsageCache = undefined;
  }

  return {
    classifiedCount,
    remainingUncategorized: uncategorized.length - classifiedCount,
  };
}
