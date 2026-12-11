import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    if (!process.env[key]) {
      process.env[key] = match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
}

loadEnvLocal();

const DATABASE_URL = process.env.DATABASE_URL;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const sql = postgres(DATABASE_URL, { max: 1, prepare: false });
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const MEDIA_BUCKET = 'cms-media';

const LEGACY_PDFS = [
  {
    key: 'profile',
    filename: 'CICProfile2024Final.pdf',
    sourceUrl: 'https://www.cic.com.vn/flipbooks/CICProfile2024Final.pdf',
    titleVi: 'Hồ sơ năng lực CIC (Company Profile)',
    titleEn: 'CIC Company Capability Profile',
    altVi: 'Tài liệu PDF Hồ sơ năng lực Công ty Cổ phần Công nghệ và Tư vấn CIC',
    altEn: 'CIC Technology & Consultancy Company Profile PDF',
  },
  {
    key: 'bim',
    filename: 'bim.pdf',
    sourceUrl: 'https://www.cic.com.vn/flipbooks/bim.pdf',
    titleVi: 'Hồ sơ năng lực BIM CIC',
    titleEn: 'CIC BIM Capability Profile',
    altVi: 'Tài liệu PDF Hồ sơ năng lực tư vấn và triển khai BIM của CIC',
    altEn: 'CIC BIM Capability Profile PDF',
  },
];

async function ensurePdfAsset(def, actorUserId, folderIds) {
  const existing = await sql`
    SELECT id, storage_path, file_size_bytes
    FROM cic_media_assets
    WHERE filename = ${def.filename} AND deleted_at IS NULL
    ORDER BY id ASC
    LIMIT 1
  `;
  if (existing.length > 0) {
    const id = Number(existing[0].id);
    console.log(`[SKIP UPLOAD] Existing asset #${id} for ${def.filename} (${existing[0].file_size_bytes} bytes)`);
    return id;
  }

  console.log(`[FETCH] Downloading ${def.sourceUrl} ...`);
  const res = await fetch(def.sourceUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${def.sourceUrl}: HTTP ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error(`Downloaded payload for ${def.filename} is not a valid PDF header`);
  }

  const storagePath = `vi/2026-12/${randomUUID()}-${def.filename}`;
  console.log(`[UPLOAD] Uploading ${(buffer.length / (1024 * 1024)).toFixed(2)} MB to ${MEDIA_BUCKET}/${storagePath} ...`);
  const { error: uploadErr } = await supabase.storage.from(MEDIA_BUCKET).upload(storagePath, buffer, {
    contentType: 'application/pdf',
    upsert: false,
    cacheControl: '3600',
  });
  if (uploadErr) {
    throw new Error(`Supabase upload failed for ${def.filename}: ${uploadErr.message}`);
  }

  const [inserted] = await sql`
    INSERT INTO cic_media_assets (
      filename, media_type, mime_type, storage_path, file_size_bytes, workflow_status, created_by
    )
    VALUES (
      ${def.filename}, 'document', 'application/pdf', ${storagePath}, ${buffer.length}, 'ready', ${actorUserId}
    )
    RETURNING id
  `;
  const assetId = Number(inserted.id);

  await sql`
    INSERT INTO cic_media_asset_translations (asset_id, locale, title, alt_text, updated_by)
    VALUES
      (${assetId}, 'vi', ${def.titleVi}, ${def.altVi}, ${actorUserId}),
      (${assetId}, 'en', ${def.titleEn}, ${def.altEn}, ${actorUserId})
    ON CONFLICT (asset_id, locale) DO UPDATE
      SET title = excluded.title, alt_text = excluded.alt_text, updated_at = now()
  `;

  for (const folderId of folderIds) {
    await sql`
      INSERT INTO cic_media_folder_assets (folder_id, asset_id, ordering)
      SELECT ${folderId}, ${assetId}, coalesce(max(ordering), -1) + 1
      FROM cic_media_folder_assets
      WHERE folder_id = ${folderId}
      ON CONFLICT DO NOTHING
    `.catch(async () => {
      const existsInFolder = await sql`
        SELECT 1 FROM cic_media_folder_assets WHERE folder_id = ${folderId} AND asset_id = ${assetId} LIMIT 1
      `;
      if (existsInFolder.length === 0) {
        await sql`
          INSERT INTO cic_media_folder_assets (folder_id, asset_id, ordering)
          SELECT ${folderId}, ${assetId}, coalesce(max(ordering), -1) + 1
          FROM cic_media_folder_assets
          WHERE folder_id = ${folderId}
        `;
      }
    });
  }

  console.log(`[CREATED] Asset #${assetId} (${def.filename})`);
  return assetId;
}

async function main() {
  const [adminRow] = await sql`SELECT id FROM cic_users ORDER BY id ASC LIMIT 1`;
  const actorUserId = Number(adminRow?.id ?? 1);

  const folders = await sql`
    SELECT id FROM cic_media_folders
    WHERE alias IN ('banner-trang-tinh', 'banners-pages')
  `;
  const folderIds = folders.map((f) => Number(f.id));

  const assetMap = {};
  for (const def of LEGACY_PDFS) {
    assetMap[def.key] = await ensurePdfAsset(def, actorUserId, folderIds);
  }

  // Rewire CMS CTAs using native JSONB objects (sql.json avoids double-encoded string scalars)
  await sql`
    UPDATE cic_ctas
    SET action_type = 'redirect_internal',
        action_config = ${sql.json({
          type: 'redirect_internal',
          url: '/flipbook/ho-so-nang-luc',
          openInNewTab: true,
        })},
        media_asset_id = ${assetMap.profile},
        updated_at = now()
    WHERE code = 'cta_profile_download' AND workspace = 'vi' AND deleted_at IS NULL
  `;
  await sql`
    UPDATE cic_ctas
    SET action_type = 'redirect_internal',
        action_config = ${sql.json({
          type: 'redirect_internal',
          url: '/en/flipbook/company-profile',
          openInNewTab: true,
        })},
        media_asset_id = ${assetMap.profile},
        updated_at = now()
    WHERE code = 'cta_profile_download' AND workspace = 'en' AND deleted_at IS NULL
  `;
  await sql`
    UPDATE cic_ctas
    SET action_type = 'redirect_internal',
        action_config = ${sql.json({
          type: 'redirect_internal',
          url: '/flipbook/ho-so-nang-luc-bim',
          openInNewTab: true,
        })},
        media_asset_id = ${assetMap.bim},
        updated_at = now()
    WHERE code = 'ho_so_nang_luc_bim' AND workspace = 'vi' AND deleted_at IS NULL
  `;
  console.log('[UPDATED] cic_ctas rows for cta_profile_download (vi/en) & ho_so_nang_luc_bim');

  // Rewire page builder sections referencing legacy cic.com.vn/flipbooks and unwrap any stringified JSONB scalars
  const legacySections = await sql`
    SELECT s.id, p.workspace, s.config
    FROM cic_content_page_sections s
    JOIN cic_content_page_revisions r ON r.id = s.revision_id
    JOIN cic_content_pages p ON p.id = r.page_id
    WHERE s.config::text ILIKE '%cic.com.vn/flipbooks%' OR jsonb_typeof(s.config) = 'string'
  `;

  let updatedSectionCount = 0;
  for (const row of legacySections) {
    let parsedConfig = row.config;
    while (typeof parsedConfig === 'string') {
      parsedConfig = JSON.parse(parsedConfig);
    }
    const replacement =
      row.workspace === 'en' ? '/en/flipbook/company-profile' : '/flipbook/ho-so-nang-luc';
    const nextText = JSON.stringify(parsedConfig)
      .replace(/https?:\/\/(?:www\.)?cic\.com\.vn\/flipbooks\/index\.html\?pdf=CICProfile2024Final\.pdf/gi, replacement)
      .replace(/https?:\/\/(?:www\.)?cic\.com\.vn\/flipbooks\/index\.html\?pdf=bim\.pdf/gi, '/flipbook/ho-so-nang-luc-bim');
    const nextObj = JSON.parse(nextText);
    await sql`
      UPDATE cic_content_page_sections
      SET config = ${sql.json(nextObj)}
      WHERE id = ${row.id}
    `;
    updatedSectionCount += 1;
  }
  console.log(`[UPDATED] ${updatedSectionCount} cic_content_page_sections rows`);

  const ctasCheck = await sql`
    SELECT id, workspace, code, action_type, jsonb_typeof(action_config) AS cfg_type, action_config, media_asset_id
    FROM cic_ctas
    WHERE code IN ('cta_profile_download', 'ho_so_nang_luc_bim') AND deleted_at IS NULL
    ORDER BY workspace, code
  `;
  const [nonObjectSections] = await sql`
    SELECT count(*)::int AS cnt FROM cic_content_page_sections WHERE jsonb_typeof(config) <> 'object'
  `;
  console.log('=== Verified CTAs ===');
  console.log(JSON.stringify(ctasCheck, null, 2));
  console.log('Non-object section configs remaining:', nonObjectSections.cnt);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => sql.end());
