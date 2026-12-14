#!/usr/bin/env node
/**
 * scripts/export-supabase-media.mjs
 *
 * Exports all active media assets (and variants/versions) from Supabase Storage
 * bucket `cms-media` into the local `uploads/cms-media/` directory so that
 * `/api/media/[id]` and `/uploads/cms-media/...` serve directly from local disk
 * (even after resetting or switching PostgreSQL/Supabase environments).
 *
 * Usage:
 *   npm run media:export-local
 *   npm run media:export-local -- --force
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';
import { resolveDirectPostgresUrl, resolvePostgresSslOption } from './lib/pg-connection.mjs';

const ROOT_DIR = process.cwd();
const MEDIA_BUCKET = 'cms-media';
const EXPORT_ROOT = path.resolve(ROOT_DIR, 'uploads', MEDIA_BUCKET);
const MANIFEST_PATH = path.join(EXPORT_ROOT, 'manifest.json');

async function main() {
  const force = process.argv.includes('--force');
  const rawDbUrl = process.env.DATABASE_URL?.trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';

  if (!rawDbUrl) throw new Error('DATABASE_URL is required.');
  if (!supabaseUrl || !serviceKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  }

  const sql = postgres(resolveDirectPostgresUrl(rawDbUrl), {
    ssl: resolvePostgresSslOption(rawDbUrl),
    max: 1,
    connection: { search_path: `${dbSchema},public` },
  });

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const [assetRows, variantRows, versionRows] = await Promise.all([
    sql`
      SELECT id, storage_path, mime_type
      FROM cic_media_assets
      WHERE deleted_at IS NULL AND NULLIF(btrim(storage_path), '') IS NOT NULL
      ORDER BY id ASC
    `,
    sql`
      SELECT v.id, v.asset_id, v.storage_path, v.format
      FROM cic_media_variants v
      JOIN cic_media_assets a ON a.id = v.asset_id
      WHERE a.deleted_at IS NULL AND NULLIF(btrim(v.storage_path), '') IS NOT NULL
      ORDER BY v.id ASC
    `,
    sql`
      SELECT ver.id, ver.asset_id, ver.storage_path
      FROM cic_media_versions ver
      JOIN cic_media_assets a ON a.id = ver.asset_id
      WHERE a.deleted_at IS NULL AND NULLIF(btrim(ver.storage_path), '') IS NOT NULL
      ORDER BY ver.id ASC
    `,
  ]);

  const storagePaths = new Set();
  for (const row of [...assetRows, ...variantRows, ...versionRows]) {
    const clean = String(row.storage_path).trim().replace(/^\/+/, '');
    if (clean) storagePaths.add(clean);
  }

  await fsp.mkdir(EXPORT_ROOT, { recursive: true });

  let downloaded = 0;
  let existing = 0;
  const failed = [];
  const exportedEntries = [];

  for (const storagePath of Array.from(storagePaths).sort()) {
    const localTarget = path.resolve(EXPORT_ROOT, ...storagePath.split('/').filter(Boolean));
    if (!localTarget.startsWith(`${EXPORT_ROOT}${path.sep}`)) {
      failed.push({ storagePath, error: 'Unsafe path rejected' });
      continue;
    }

    if (!force && fs.existsSync(localTarget) && fs.statSync(localTarget).size > 0) {
      existing += 1;
      exportedEntries.push({
        storagePath,
        bytes: fs.statSync(localTarget).size,
        status: 'existing',
      });
      continue;
    }

    await fsp.mkdir(path.dirname(localTarget), { recursive: true });
    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).download(storagePath);
    if (error || !data) {
      failed.push({ storagePath, error: error?.message || 'Empty download response' });
      continue;
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    await fsp.writeFile(localTarget, buffer);
    downloaded += 1;
    exportedEntries.push({
      storagePath,
      bytes: buffer.byteLength,
      status: 'downloaded',
    });
  }

  const manifest = {
    exportedAt: new Date().toISOString(),
    bucket: MEDIA_BUCKET,
    schema: dbSchema,
    exportRoot: `uploads/${MEDIA_BUCKET}`,
    counts: {
      total: storagePaths.size,
      downloaded,
      existing,
      failed: failed.length,
    },
    failed,
    entries: exportedEntries,
  };

  await fsp.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  await sql.end();

  console.log(
    `\nSupabase Media Export (${MEDIA_BUCKET}) -> uploads/${MEDIA_BUCKET}/\n` +
      `  Total active files: ${storagePaths.size}\n` +
      `  Downloaded:         ${downloaded}\n` +
      `  Already on disk:    ${existing}\n` +
      `  Failed:             ${failed.length}\n` +
      `  Manifest:           ${MANIFEST_PATH}`,
  );

  if (failed.length > 0) {
    console.error('Failed assets:', failed);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
