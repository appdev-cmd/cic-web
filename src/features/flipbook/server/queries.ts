import 'server-only';
import { createMediaSignedUrls } from '@/features/media/server/storage';
import { getPostgresClient } from '@/server/db/postgres';
import type { AppLocale } from '@/shared/i18n/config';
import {
  FLIPBOOK_PRESET_CTA_MAP,
  FLIPBOOK_PRESET_FALLBACK_FILENAME,
  type FlipbookDocumentModel,
} from '../domain/flipbookContract';

interface ResolvedAssetRow {
  id: number | string;
  filename: string;
  storage_path: string;
  file_size_bytes: number | string | null;
  mime_type: string | null;
  title: string | null;
}

function extractAssetIdFromCtaUrl(rawUrl: unknown): number | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  const match = rawUrl.match(/\/(?:api\/media|flipbook)\/(\d+)(?=$|[/?#])/);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

async function resolveAssetId(slugOrId: string, locale: AppLocale): Promise<number | null> {
  const clean = decodeURIComponent(slugOrId).trim();
  if (!clean) return null;

  if (/^\d+$/.test(clean)) {
    const id = Number(clean);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  const normalizedSlug = clean.toLowerCase();
  const ctaCode = FLIPBOOK_PRESET_CTA_MAP[normalizedSlug] ?? normalizedSlug;
  const sql = getPostgresClient();

  const ctaRows = await sql<
    Array<{
      workspace: string;
      media_asset_id: number | string | null;
      action_config: Record<string, unknown> | null;
    }>
  >`
    SELECT workspace, media_asset_id, action_config
    FROM cic_ctas
    WHERE lower(btrim(code)) = ${ctaCode}
      AND deleted_at IS NULL
      AND status = 'active'
    ORDER BY CASE WHEN workspace = ${locale} THEN 0 WHEN workspace = 'vi' THEN 1 ELSE 2 END ASC, id ASC
    LIMIT 3
  `;

  for (const row of ctaRows) {
    if (row.media_asset_id !== null && row.media_asset_id !== undefined) {
      const id = Number(row.media_asset_id);
      if (Number.isInteger(id) && id > 0) return id;
    }
    const urlId = extractAssetIdFromCtaUrl(row.action_config?.url);
    if (urlId) return urlId;
  }

  const fallbackFilename = FLIPBOOK_PRESET_FALLBACK_FILENAME[normalizedSlug];
  if (fallbackFilename) {
    const assetRows = await sql<Array<{ id: number | string }>>`
      SELECT id
      FROM cic_media_assets
      WHERE lower(btrim(filename)) = lower(${fallbackFilename})
        AND deleted_at IS NULL
        AND lower(mime_type) = 'application/pdf'
      ORDER BY id ASC
      LIMIT 1
    `;
    if (assetRows[0]) {
      const id = Number(assetRows[0].id);
      if (Number.isInteger(id) && id > 0) return id;
    }
  }

  return null;
}

export async function resolveFlipbookDocument(
  slugOrId: string,
  locale: AppLocale,
): Promise<FlipbookDocumentModel | null> {
  const assetId = await resolveAssetId(slugOrId, locale);
  if (!assetId) return null;

  const sql = getPostgresClient();
  const rows = await sql<ResolvedAssetRow[]>`
    SELECT
      a.id,
      a.filename,
      a.storage_path,
      a.file_size_bytes,
      a.mime_type,
      COALESCE(
        NULLIF(btrim(t_loc.title), ''),
        NULLIF(btrim(t_vi.title), ''),
        a.filename
      ) AS title
    FROM cic_media_assets a
    LEFT JOIN cic_media_asset_translations t_loc
      ON t_loc.asset_id = a.id AND t_loc.locale = ${locale}
    LEFT JOIN cic_media_asset_translations t_vi
      ON t_vi.asset_id = a.id AND t_vi.locale = 'vi'
    WHERE a.id = ${assetId}
      AND a.deleted_at IS NULL
      AND lower(coalesce(a.mime_type, '')) = 'application/pdf'
    LIMIT 1
  `;

  const row = rows[0];
  if (!row) return null;

  const numericId = String(row.id);
  let pdfUrl = `/api/media/${numericId}`;
  try {
    const signedMap = await createMediaSignedUrls([row.storage_path], 7200);
    const signed = signedMap.get(row.storage_path);
    if (signed) {
      pdfUrl = signed;
    }
  } catch {
    // Fallback to /api/media/[id] when local-only storage mode is used
  }

  return {
    assetId: numericId,
    title: String(row.title || row.filename || 'CIC Profile'),
    filename: String(row.filename),
    fileSizeBytes: Number(row.file_size_bytes ?? 0),
    pdfUrl,
    downloadUrl: `/api/media/${numericId}?download=1`,
    locale,
    backHref: locale === 'en' ? '/en' : '/',
  };
}
