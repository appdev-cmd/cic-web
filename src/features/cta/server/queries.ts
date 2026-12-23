import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { getCtaPlacements } from '@/features/customer-interaction/placements';
import {
  loadDynamicCustomerInteractionUsage,
  mergeUsageLocations,
  type DynamicInteractionUsageIndex,
} from '@/features/customer-interaction/server/usageAndMetrics';
import type { CtaEntity, CtaFilterParams, CtaWorkspace } from '../types';

interface RawCtaRow {
  id: number | string;
  workspace: string;
  code: string;
  is_system: boolean;
  admin_name: string;
  display_text: string;
  description: string | null;
  icon: string | null;
  style_variant: string;
  action_type: string;
  action_config: any;
  form_id: number | string | null;
  media_asset_id: number | string | null;
  email_template_id: number | string | null;
  status: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  creator_name?: string | null;
}

function mapRowToCtaEntity(
  row: RawCtaRow,
  usageIndex?: DynamicInteractionUsageIndex,
): CtaEntity {
  const isSystem = Boolean(row.is_system);
  const actionConfig = typeof row.action_config === 'object' && row.action_config !== null
    ? { ...row.action_config }
    : {};

  if (!actionConfig.type && row.action_type) {
    actionConfig.type = row.action_type;
  }
  if (row.form_id != null) actionConfig.formId = String(row.form_id);
  if (row.media_asset_id != null) actionConfig.fileId = String(row.media_asset_id);
  if (row.email_template_id != null) actionConfig.emailTemplateId = String(row.email_template_id);

  const rowIdStr = String(row.id);
  const usedByPages = mergeUsageLocations(getCtaPlacements(row.code, row.workspace), [
    usageIndex?.ctaByRef.get(rowIdStr),
    usageIndex?.ctaByRef.get(row.code.trim().toLowerCase()),
  ]);

  return {
    id: rowIdStr,
    workspace: row.workspace as CtaWorkspace,
    code: row.code,
    isSystem,
    adminName: row.admin_name,
    displayText: row.display_text,
    description: row.description ?? undefined,
    icon: row.icon ?? undefined,
    styleVariant: (row.style_variant as any) || 'primary',
    actionType: row.action_type as any,
    actionConfig,
    formId: row.form_id != null ? String(row.form_id) : null,
    mediaAssetId: row.media_asset_id != null ? String(row.media_asset_id) : null,
    emailTemplateId: row.email_template_id != null ? String(row.email_template_id) : null,
    status: (row.status as any) || 'draft',
    createdBy: row.creator_name || (isSystem ? 'Hệ thống' : 'Người dùng'),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : null,
    usedByCount: usedByPages.length,
    usedByPages,
    analytics: {
      impressions: 0,
      clicks: 0,
      ctr: 0,
    },
    governance: {
      origin: isSystem ? 'system' : 'custom',
      allowedPlacements: isSystem ? ['fixed_section'] : ['rich_text'],
      fixedPlacementKeys: isSystem ? [`cta.${row.code}`] : undefined,
    },
  };
}

export async function listCtas(params: CtaFilterParams): Promise<CtaEntity[]> {
  const sql = getPostgresClient();
  const workspace = params.workspace || 'vi';

  const [rows, usageIndex] = await Promise.all([
    sql<RawCtaRow[]>`
      SELECT 
        c.*,
        COALESCE(u.full_name, u.username) AS creator_name
      FROM cic_ctas c
      LEFT JOIN cic_users u ON u.id = c.created_by
      WHERE c.workspace = ${workspace}
        AND c.deleted_at IS NULL
        ${params.status ? sql`AND c.status = ${params.status}` : sql``}
        ${params.actionType ? sql`AND c.action_type = ${params.actionType}` : sql``}
        ${params.search ? sql`AND (
          lower(c.admin_name) LIKE lower(${`%${params.search}%`})
          OR lower(c.display_text) LIKE lower(${`%${params.search}%`})
          OR lower(c.code) LIKE lower(${`%${params.search}%`})
        )` : sql``}
        ${params.dateFrom ? sql`AND c.created_at >= ${params.dateFrom}::timestamptz` : sql``}
        ${params.dateTo ? sql`AND c.created_at <= ${`${params.dateTo} 23:59:59`}::timestamptz` : sql``}
      ORDER BY 
        ${params.sortBy === 'oldest' ? sql`c.created_at ASC` :
          params.sortBy === 'name' ? sql`c.admin_name ASC` :
          sql`c.updated_at DESC`}
    `,
    loadDynamicCustomerInteractionUsage(workspace === 'en' ? 'en' : 'vi'),
  ]);

  return rows.map((row) => mapRowToCtaEntity(row, usageIndex));
}

export async function getCtaById(id: string | number): Promise<CtaEntity | null> {
  const sql = getPostgresClient();
  const numId = Number(id);
  if (!Number.isSafeInteger(numId) || numId <= 0) return null;

  const [row] = await sql<RawCtaRow[]>`
    SELECT 
      c.*,
      COALESCE(u.full_name, u.username) AS creator_name
    FROM cic_ctas c
    LEFT JOIN cic_users u ON u.id = c.created_by
    WHERE c.id = ${numId} AND c.deleted_at IS NULL
    LIMIT 1
  `;

  if (!row) return null;
  const usageIndex = await loadDynamicCustomerInteractionUsage(row.workspace === 'en' ? 'en' : 'vi');
  return mapRowToCtaEntity(row, usageIndex);
}

export async function getCtaByCode(workspace: CtaWorkspace, codeOrId: string): Promise<CtaEntity | null> {
  const sql = getPostgresClient();
  const normalized = codeOrId.trim();
  if (!normalized) return null;

  const isNumericId = /^\d+$/.test(normalized);
  const rows = await sql<RawCtaRow[]>`
    SELECT
      c.*,
      COALESCE(u.full_name, u.username) AS creator_name
    FROM cic_ctas c
    LEFT JOIN cic_users u ON u.id = c.created_by
    WHERE c.deleted_at IS NULL
      AND (
        LOWER(TRIM(c.code)) = LOWER(${normalized})
        ${isNumericId ? sql`OR c.id = ${Number(normalized)}` : sql``}
      )
    ORDER BY
      CASE WHEN c.workspace = ${workspace} THEN 0 ELSE 1 END ASC,
      CASE WHEN c.status = 'active' THEN 0 ELSE 1 END ASC,
      c.id ASC
    LIMIT 1
  `;

  if (!rows[0]) return null;
  return mapRowToCtaEntity(rows[0]);
}

export interface EmbedFormUsageMatch {
  id: string;
  code: string;
  adminName: string;
  workspace: CtaWorkspace;
  status: string;
}

/**
 * Finds all non-deleted CTAs (across both VI and EN workspaces) that already reference
 * the given `embedFormKey` so CMS editors see a clear reuse notice.
 */
export async function findCtasUsingEmbedFormKey(
  embedFormKey: string,
  excludeCtaId?: string | number | null,
): Promise<EmbedFormUsageMatch[]> {
  const normalized = embedFormKey.trim().toLowerCase();
  if (!normalized) return [];

  const excludeId =
    excludeCtaId != null && /^\d+$/.test(String(excludeCtaId).trim())
      ? Number(excludeCtaId)
      : null;

  const sql = getPostgresClient();
  const rows = await sql<
    { id: number | string; code: string; admin_name: string; workspace: string; status: string }[]
  >`
    SELECT id, code, admin_name, workspace, status
    FROM cic_ctas
    WHERE deleted_at IS NULL
      AND action_type = 'embed_form_page'
      AND LOWER(TRIM(COALESCE(action_config->>'embedFormKey', ''))) = ${normalized}
      ${excludeId ? sql`AND id <> ${excludeId}` : sql``}
    ORDER BY
      CASE WHEN status = 'active' THEN 0 ELSE 1 END ASC,
      workspace ASC,
      id DESC
    LIMIT 20
  `;

  return rows.map((row) => ({
    id: String(row.id),
    code: row.code,
    adminName: row.admin_name,
    workspace: row.workspace === 'en' ? 'en' : 'vi',
    status: row.status,
  }));
}

export interface KnownEmbedFormOption {
  key: string;
  ctaCount: number;
  workspaces: CtaWorkspace[];
  sampleName: string;
  sampleCode: string;
  latestUpdatedAt: string;
}

/**
 * Returns distinct `embedFormKey` values currently saved on non-deleted CTAs
 * so CMS editors can pick previously used keys from a searchable dropdown
 * without memorizing them.
 */
export async function listKnownEmbedFormKeys(): Promise<KnownEmbedFormOption[]> {
  const sql = getPostgresClient();
  const rows = await sql<
    {
      embed_key: string;
      cta_count: number;
      workspaces: string[];
      sample_name: string;
      sample_code: string;
      latest_updated_at: string;
    }[]
  >`
    SELECT
      LOWER(TRIM(action_config->>'embedFormKey')) AS embed_key,
      COUNT(*)::int AS cta_count,
      ARRAY_AGG(DISTINCT workspace ORDER BY workspace) AS workspaces,
      (ARRAY_AGG(admin_name ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, updated_at DESC))[1] AS sample_name,
      (ARRAY_AGG(code ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, updated_at DESC))[1] AS sample_code,
      MAX(updated_at) AS latest_updated_at
    FROM cic_ctas
    WHERE deleted_at IS NULL
      AND action_type = 'embed_form_page'
      AND NULLIF(TRIM(COALESCE(action_config->>'embedFormKey', '')), '') IS NOT NULL
    GROUP BY LOWER(TRIM(action_config->>'embedFormKey'))
    ORDER BY cta_count DESC, latest_updated_at DESC
    LIMIT 100
  `;

  return rows.map((row) => ({
    key: row.embed_key,
    ctaCount: Number(row.cta_count ?? 0),
    workspaces: Array.isArray(row.workspaces)
      ? row.workspaces.map((w) => (w === 'en' ? 'en' : 'vi'))
      : [],
    sampleName: row.sample_name || row.embed_key,
    sampleCode: row.sample_code || '',
    latestUpdatedAt: row.latest_updated_at
      ? new Date(row.latest_updated_at).toISOString()
      : new Date(0).toISOString(),
  }));
}
