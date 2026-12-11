import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import type { ScopeUsageRef } from '../types';

export interface MediaAssetUsageTarget {
  id: string;
  storagePath: string;
  variantPaths: string[];
}

const API_MEDIA_ID_REGEX = /\/(?:api\/media|flipbook)\/(\d+)(?=$|[^0-9])/g;
const MEDIA_TEXT_FILTER_PATTERN = '/api/media/|/flipbook/|cic-media|supabase\\.co/storage/';
const MEDIA_USAGE_CACHE_TAG = 'cms-media-usage';
const MEDIA_USAGE_CACHE_TTL_MS = 30_000;

declare global {
  var __cicMediaUsageCache:
    | { key: string; data: Map<string, ScopeUsageRef[]>; expiresAt: number }
    | undefined;
}

export function invalidateMediaUsageCache(): void {
  globalThis.__cicMediaUsageCache = undefined;
  try {
    revalidateTag(MEDIA_USAGE_CACHE_TAG, 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

function extractMatchedAssetIds(
  text: string,
  validAssetIds: Set<string>,
  storagePathToAssetId: Map<string, string>
): Set<string> {
  const matched = new Set<string>();
  if (!text) return matched;

  API_MEDIA_ID_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = API_MEDIA_ID_REGEX.exec(text)) !== null) {
    const id = match[1];
    if (id && validAssetIds.has(id)) {
      matched.add(id);
    }
  }

  for (const [storagePath, assetId] of storagePathToAssetId.entries()) {
    if (storagePath && text.includes(storagePath)) {
      matched.add(assetId);
    }
  }

  return matched;
}

function addUsageRef(
  usageMap: Map<string, ScopeUsageRef[]>,
  seenKeys: Set<string>,
  assetId: string,
  ref: ScopeUsageRef
): void {
  const dedupeKey = `${assetId}::${ref.entity_type}::${ref.id}`;
  if (seenKeys.has(dedupeKey)) return;
  seenKeys.add(dedupeKey);
  const existing = usageMap.get(assetId);
  if (existing) {
    existing.push(ref);
  } else {
    usageMap.set(assetId, [ref]);
  }
}

function normalizePublicSlug(slug: string, workspace?: string): string {
  const cleaned = slug.trim();
  if (!cleaned || cleaned === '/') return workspace === 'en' ? '/en' : '/';
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  if (workspace === 'en' && !withSlash.startsWith('/en')) {
    return `/en${withSlash}`;
  }
  return withSlash;
}

async function loadMediaUsageRecord(
  _cacheKey: string,
  targets: MediaAssetUsageTarget[]
): Promise<Record<string, ScopeUsageRef[]>> {
  const usageMap = new Map<string, ScopeUsageRef[]>();
  const validAssetIds = new Set(targets.map((t) => t.id));
  const numericIds = targets
    .map((t) => Number(t.id))
    .filter((n) => Number.isInteger(n) && n > 0);

  const storagePathToAssetId = new Map<string, string>();
  for (const target of targets) {
    if (target.storagePath) {
      storagePathToAssetId.set(target.storagePath, target.id);
    }
    for (const variantPath of target.variantPaths) {
      if (variantPath) {
        storagePathToAssetId.set(variantPath, target.id);
      }
    }
  }

  const sql = getPostgresClient();
  const seenKeys = new Set<string>();

  const [
    pageSectionRows,
    newsRows,
    serviceRows,
    productRows,
    productImageRows,
    eventRows,
    projectRows,
    configRows,
    ctaRows,
    formSubmissionRows,
    albumRows,
  ] = await Promise.all([
    sql`
      SELECT p.id, p.workspace, p.name, p.slug, p.updated_at::text AS updated_at, s.config::text AS payload
      FROM cic_content_pages p
      JOIN cic_content_page_sections s
        ON s.revision_id = p.draft_revision_id OR s.revision_id = p.published_revision_id
      WHERE s.config::text ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, title, alias, coalesce(updated_time, created_time)::text AS updated_at,
        concat_ws(' ', image, file_upload, content, content_en) AS payload
      FROM cic_news
      WHERE concat_ws(' ', image, file_upload, content, content_en) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, title, alias, coalesce(updated_time, created_time)::text AS updated_at,
        concat_ws(' ', image, content, content_en) AS payload
      FROM cic_services
      WHERE concat_ws(' ', image, content, content_en) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, name, alias, coalesce(edited_time, created_time)::text AS updated_at,
        concat_ws(' ', image, icon, file_catalogue, file_price, file_driver) AS payload
      FROM cic_products
      WHERE concat_ws(' ', image, icon, file_catalogue, file_price, file_driver) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT pi.record_id AS product_id, p.name, p.alias, coalesce(p.edited_time, p.created_time)::text AS updated_at, pi.image AS payload
      FROM cic_products_images pi
      JOIN cic_products p ON p.id = pi.record_id
      WHERE pi.image ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, title, alias, coalesce(updated_time, created_time)::text AS updated_at,
        concat_ws(' ', image, content, content_en) AS payload
      FROM cic_event
      WHERE concat_ws(' ', image, content, content_en) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, title, alias, coalesce(updated_time, created_time)::text AS updated_at,
        concat_ws(' ', image, content, content_en) AS payload
      FROM cic_projects
      WHERE concat_ws(' ', image, content, content_en) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    sql`
      SELECT id, name, title, concat_ws(' ', value, value_en) AS payload
      FROM cic_config
      WHERE concat_ws(' ', value, value_en) ~ ${MEDIA_TEXT_FILTER_PATTERN}
    `,
    numericIds.length > 0
      ? sql`
          SELECT id, admin_name, media_asset_id, updated_at::text AS updated_at
          FROM cic_ctas
          WHERE media_asset_id = ANY(${numericIds}::bigint[]) AND deleted_at IS NULL
        `
      : Promise.resolve([]),
    numericIds.length > 0
      ? sql`
          SELECT s.id, sv.media_asset_id, coalesce(s.source_path, '/cms/forms') AS source_path, s.submitted_at::text AS updated_at
          FROM cic_form_submission_values sv
          JOIN cic_form_submissions s ON s.id = sv.submission_id
          WHERE sv.media_asset_id = ANY(${numericIds}::bigint[])
        `
      : Promise.resolve([]),
    numericIds.length > 0
      ? sql`
          SELECT DISTINCT a.id, a.title, coalesce(a.cover_asset_id, aa.asset_id) AS asset_id, a.updated_at::text AS updated_at
          FROM cic_media_albums a
          LEFT JOIN cic_media_album_assets aa ON aa.album_id = a.id
          WHERE a.cover_asset_id = ANY(${numericIds}::bigint[])
             OR aa.asset_id = ANY(${numericIds}::bigint[])
        `
      : Promise.resolve([]),
  ]);

  const scanTextRows = (
    rows: Record<string, unknown>[],
    buildRef: (row: Record<string, unknown>) => ScopeUsageRef
  ) => {
    for (const row of rows) {
      const payload = String(row.payload ?? '');
      const matchedIds = extractMatchedAssetIds(payload, validAssetIds, storagePathToAssetId);
      if (matchedIds.size === 0) continue;
      const ref = buildRef(row);
      for (const assetId of matchedIds) {
        addUsageRef(usageMap, seenKeys, assetId, ref);
      }
    }
  };

  scanTextRows(pageSectionRows as Record<string, unknown>[], (row) => {
    const workspace = String(row.workspace ?? 'vi');
    const name = String(row.name ?? 'Trang nội dung');
    return {
      id: `page_${row.id}`,
      entity_type: 'static_page',
      entity_title: workspace === 'en' ? `${name} (EN)` : name,
      path: normalizePublicSlug(String(row.slug ?? '/'), workspace),
      updated_at: String(row.updated_at ?? ''),
    };
  });

  scanTextRows(newsRows as Record<string, unknown>[], (row) => ({
    id: `news_${row.id}`,
    entity_type: 'news',
    entity_title: String(row.title ?? `Bài viết #${row.id}`),
    path: row.alias ? `/news/${row.alias}` : '/cms/news',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(serviceRows as Record<string, unknown>[], (row) => ({
    id: `service_${row.id}`,
    entity_type: 'service',
    entity_title: String(row.title ?? `Dịch vụ #${row.id}`),
    path: row.alias ? `/services/${row.alias}` : '/cms/services',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(productRows as Record<string, unknown>[], (row) => ({
    id: `product_${row.id}`,
    entity_type: 'product',
    entity_title: String(row.name ?? `Sản phẩm #${row.id}`),
    path: row.alias ? `/products/${row.alias}` : '/cms/products',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(productImageRows as Record<string, unknown>[], (row) => ({
    id: `product_${row.product_id}`,
    entity_type: 'product',
    entity_title: String(row.name ?? `Sản phẩm #${row.product_id}`),
    path: row.alias ? `/products/${row.alias}` : '/cms/products',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(eventRows as Record<string, unknown>[], (row) => ({
    id: `event_${row.id}`,
    entity_type: 'event',
    entity_title: String(row.title ?? `Sự kiện #${row.id}`),
    path: row.alias ? `/events/${row.alias}` : '/cms/events',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(projectRows as Record<string, unknown>[], (row) => ({
    id: `project_${row.id}`,
    entity_type: 'project',
    entity_title: String(row.title ?? `Dự án #${row.id}`),
    path: row.alias ? `/projects/${row.alias}` : '/cms/projects',
    updated_at: String(row.updated_at ?? ''),
  }));

  scanTextRows(configRows as Record<string, unknown>[], (row) => ({
    id: `config_${row.id}`,
    entity_type: 'banner',
    entity_title: String(row.title || row.name || 'Cấu hình website'),
    path: '/cms/settings',
    updated_at: '',
  }));

  for (const row of ctaRows as Record<string, unknown>[]) {
    const assetId = String(row.media_asset_id ?? '');
    if (!validAssetIds.has(assetId)) continue;
    addUsageRef(usageMap, seenKeys, assetId, {
      id: `cta_${row.id}`,
      entity_type: 'cta',
      entity_title: String(row.admin_name ?? `CTA #${row.id}`),
      path: '/cms/cta',
      updated_at: String(row.updated_at ?? ''),
    });
  }

  for (const row of formSubmissionRows as Record<string, unknown>[]) {
    const assetId = String(row.media_asset_id ?? '');
    if (!validAssetIds.has(assetId)) continue;
    addUsageRef(usageMap, seenKeys, assetId, {
      id: `submission_${row.id}`,
      entity_type: 'form_submission',
      entity_title: 'Tệp tải lên từ biểu mẫu',
      path: String(row.source_path ?? '/cms/forms'),
      updated_at: String(row.updated_at ?? ''),
    });
  }

  for (const row of albumRows as Record<string, unknown>[]) {
    const assetId = String(row.asset_id ?? '');
    if (!validAssetIds.has(assetId)) continue;
    addUsageRef(usageMap, seenKeys, assetId, {
      id: `album_${row.id}`,
      entity_type: 'album',
      entity_title: String(row.title ?? `Bộ sưu tập #${row.id}`),
      path: '/cms/media',
      updated_at: String(row.updated_at ?? ''),
    });
  }

  return Object.fromEntries(usageMap.entries());
}

const getCachedMediaUsageRecord = unstable_cache(
  async (cacheKey: string, targets: MediaAssetUsageTarget[]) => loadMediaUsageRecord(cacheKey, targets),
  ['cms-media-usage-v1'],
  { revalidate: 60, tags: [MEDIA_USAGE_CACHE_TAG] }
);

/**
 * Resolves all active CMS & public references for the given Media assets
 * across Static Pages, News, Products, Services, Events, Projects, CTAs,
 * Form Submissions, Albums, and Site Settings.
 */
export async function resolveMediaUsageMap(
  targets: MediaAssetUsageTarget[]
): Promise<Map<string, ScopeUsageRef[]>> {
  if (targets.length === 0) return new Map();

  const sortedTargets = [...targets].sort((a, b) => a.id.localeCompare(b.id));
  const cacheKey = sortedTargets.map((t) => `${t.id}:${t.storagePath}`).join(',');
  const cached = globalThis.__cicMediaUsageCache;
  if (cached && cached.key === cacheKey && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const record = await getCachedMediaUsageRecord(cacheKey, sortedTargets);
  const usageMap = new Map<string, ScopeUsageRef[]>(Object.entries(record));

  globalThis.__cicMediaUsageCache = {
    key: cacheKey,
    data: usageMap,
    expiresAt: Date.now() + MEDIA_USAGE_CACHE_TTL_MS,
  };

  return usageMap;
}
