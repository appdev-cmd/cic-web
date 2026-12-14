import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { getCurrentCmsPrincipal } from '@/server/auth/guards';
import { getVerifiedThankYouPayloadFromCookies } from '@/server/forms/thankYouGate';
import {
  extractProductDownloadDocuments,
  normalizeProductDownloadUrl,
} from '@/shared/lib/productDownloads';

interface ProtectedRegistry {
  protectedImagePaths: Map<string, Set<number>>;
  protectedMediaAssetIds: Map<string, Set<number>>;
  protectedMediaStoragePaths: Map<string, Set<number>>;
  expiresAt: number;
}

const REGISTRY_TTL_MS = 60_000;
let registryCache: ProtectedRegistry | null = null;
let registryInFlight: Promise<ProtectedRegistry> | null = null;

export function invalidateProtectedProductDownloadCache(): void {
  registryCache = null;
  registryInFlight = null;
}

function addProtectedMapping(map: Map<string, Set<number>>, key: string, productId: number): void {
  const cleanKey = key.trim().toLowerCase();
  if (!cleanKey) return;
  let set = map.get(cleanKey);
  if (!set) {
    set = new Set<number>();
    map.set(cleanKey, set);
  }
  set.add(productId);
}

function mergeProductIdSets(target: Map<string, Set<number>>, key: string, ids: Set<number>): void {
  const cleanKey = key.trim().toLowerCase();
  if (!cleanKey) return;
  let set = target.get(cleanKey);
  if (!set) {
    set = new Set<number>();
    target.set(cleanKey, set);
  }
  for (const id of ids) {
    set.add(id);
  }
}

function collectMediaRefsFromConfigText(raw: string, exemptMediaIds: Set<string>, exemptImagePaths: Set<string>): void {
  const apiMatches = raw.matchAll(/\/api\/media\/(\d+)/gi);
  for (const m of apiMatches) {
    if (m[1]) exemptMediaIds.add(m[1]);
  }
  const imgMatches = raw.matchAll(/\/images\/(upload_file\/[^"'\s?#)]+)/gi);
  for (const m of imgMatches) {
    if (m[1]) exemptImagePaths.add(m[1].toLowerCase());
  }
}

async function buildProtectedRegistry(): Promise<ProtectedRegistry> {
  const sql = getPostgresClient();

  const [productRows, newsRows, configRows] = await Promise.all([
    sql<Record<string, unknown>[]>`
      SELECT id,
        file_catalogue, file_price, link_catalogue,
        file_driver_name, file_driver, link_driver,
        file_name1, file_download1, link_download1,
        file_name2, file_download2, link_download2,
        file_name3, file_download3, link_download3,
        file_name4, file_download4, link_download4,
        file_name5, file_download5, link_download5,
        file_name6, file_download6, link_download6
      FROM cic_products
      WHERE COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
    `,
    sql<{ file_upload: string | null }[]>`
      SELECT file_upload
      FROM cic_news
      WHERE NULLIF(btrim(file_upload), '') IS NOT NULL
        AND COALESCE(title, '') NOT ILIKE '[Du lieu da bi xoa%'
    `,
    sql<{ value: unknown }[]>`
      SELECT value
      FROM cic_config
      WHERE name ~* '(flipbook|profile|brochure)'
    `.catch(() => []),
  ]);

  // Exempt files explicitly published as shareholder/news attachments or corporate flipbooks
  const exemptImagePaths = new Set<string>();
  const exemptMediaIds = new Set<string>();

  for (const row of newsRows) {
    const normalized = normalizeProductDownloadUrl(row.file_upload);
    if (!normalized) continue;
    if (normalized.startsWith('/images/')) {
      exemptImagePaths.add(normalized.slice('/images/'.length).split('?')[0].toLowerCase());
    } else if (normalized.startsWith('/api/media/')) {
      const id = decodeURIComponent(normalized.slice('/api/media/'.length).split('?')[0]).trim();
      if (id) exemptMediaIds.add(id);
    }
  }

  for (const row of configRows) {
    if (row.value != null) {
      const text = typeof row.value === 'string' ? row.value : JSON.stringify(row.value);
      collectMediaRefsFromConfigText(text, exemptMediaIds, exemptImagePaths);
    }
  }

  const protectedImagePaths = new Map<string, Set<number>>();
  const protectedMediaAssetIds = new Map<string, Set<number>>();
  const protectedMediaStoragePaths = new Map<string, Set<number>>();

  for (const row of productRows) {
    const productId = Number(row.id);
    if (!Number.isInteger(productId) || productId <= 0) continue;

    const docs = extractProductDownloadDocuments(row, 'vi');
    for (const doc of docs) {
      if (doc.url.startsWith('/images/')) {
        const rel = doc.url.slice('/images/'.length).split('?')[0].toLowerCase();
        if (rel && !exemptImagePaths.has(rel)) {
          addProtectedMapping(protectedImagePaths, rel, productId);
        }
      } else if (doc.url.startsWith('/api/media/')) {
        const assetId = decodeURIComponent(doc.url.slice('/api/media/'.length).split('?')[0]).trim();
        if (assetId && !exemptMediaIds.has(assetId)) {
          addProtectedMapping(protectedMediaAssetIds, assetId, productId);
        }
      } else if (doc.url.startsWith('/uploads/cms-media/')) {
        const storagePath = doc.url.slice('/uploads/cms-media/'.length).split('?')[0].toLowerCase();
        if (storagePath) {
          addProtectedMapping(protectedMediaStoragePaths, storagePath, productId);
        }
      }
    }
  }

  if (protectedMediaAssetIds.size > 0) {
    const keys = Array.from(protectedMediaAssetIds.keys());
    const mediaRows = await sql<{ id: number; storage_path: string | null }[]>`
      SELECT id, storage_path
      FROM cic_media_assets
      WHERE deleted_at IS NULL
        AND (id::text = ANY(${keys}) OR lower(storage_path) = ANY(${keys}))
    `;
    for (const m of mediaRows) {
      const sp = String(m.storage_path ?? '').trim().replace(/^\/+/, '').toLowerCase();
      if (!sp) continue;
      const byId = protectedMediaAssetIds.get(String(m.id).toLowerCase());
      if (byId) mergeProductIdSets(protectedMediaStoragePaths, sp, byId);
      const bySp = protectedMediaAssetIds.get(sp);
      if (bySp) mergeProductIdSets(protectedMediaStoragePaths, sp, bySp);
    }
  }

  return {
    protectedImagePaths,
    protectedMediaAssetIds,
    protectedMediaStoragePaths,
    expiresAt: Date.now() + REGISTRY_TTL_MS,
  };
}

async function getProtectedRegistry(): Promise<ProtectedRegistry> {
  if (registryCache && registryCache.expiresAt > Date.now()) {
    return registryCache;
  }
  if (!registryInFlight) {
    registryInFlight = buildProtectedRegistry()
      .then((res) => {
        registryCache = res;
        return res;
      })
      .finally(() => {
        registryInFlight = null;
      });
  }
  return registryInFlight;
}

export async function getProtectedProductIdsForImagePath(
  posixRelPath: string,
): Promise<Set<number> | null> {
  const cleanKey = posixRelPath.split('?')[0].replace(/^\/+/, '').toLowerCase();
  if (!cleanKey) return null;

  const registry = await getProtectedRegistry();
  const matched = registry.protectedImagePaths.get(cleanKey);
  if (matched) return matched;

  // All files under legacy_tienich/ are exclusively product guides/installers
  if (cleanKey.startsWith('upload_file/legacy_tienich/')) {
    return new Set<number>();
  }
  return null;
}

export async function getProtectedProductIdsForMediaAsset(
  assetIdOrStoragePath: string,
): Promise<Set<number> | null> {
  const cleanKey = assetIdOrStoragePath.split('?')[0].trim().toLowerCase();
  if (!cleanKey) return null;

  const registry = await getProtectedRegistry();
  return (
    registry.protectedMediaAssetIds.get(cleanKey) ??
    registry.protectedMediaStoragePaths.get(cleanKey.replace(/^\/+/, '')) ??
    null
  );
}

export async function getProtectedProductIdsForUploadStoragePath(
  storagePath: string,
): Promise<Set<number> | null> {
  const cleanKey = storagePath.split('?')[0].replace(/^\/+/, '').toLowerCase();
  if (!cleanKey) return null;

  const registry = await getProtectedRegistry();
  return registry.protectedMediaStoragePaths.get(cleanKey) ?? null;
}

export async function isRequestAuthorizedForProtectedProductIds(
  productIds: Set<number>,
): Promise<boolean> {
  const payload = await getVerifiedThankYouPayloadFromCookies();
  if (payload && payload.leadType === 'download') {
    const pid = Number(payload.productId);
    if (Number.isInteger(pid) && pid > 0 && (productIds.size === 0 || productIds.has(pid))) {
      return true;
    }
  }

  const admin = await getCurrentCmsPrincipal().catch(() => null);
  return Boolean(admin);
}
