#!/usr/bin/env node
/**
 * scripts/verify-local-downloads.mjs
 *
 * Audits all published download/attachment paths in `cic_products` and `cic_news`
 * and verifies every internal asset (`/images/...`, `/uploads/...`, `/api/media/[id]`)
 * exists as a non-empty file on local disk (`images/`, `upload_images/`, `uploads/cms-media/`).
 *
 * Usage:
 *   node scripts/verify-local-downloads.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

const ROOT_DIR = process.cwd();

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }
  const envPath = path.join(ROOT_DIR, '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    if (match) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  throw new Error('DATABASE_URL not found in environment or .env.local');
}

function classifyAndNormalizeInternal(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;

  if (/^https?:\/\/(?:www\.)?cic\.com\.vn\/images\//i.test(s)) {
    return s.replace(/^https?:\/\/(?:www\.)?cic\.com\.vn/i, '');
  }
  if (/^\/?(?:images|uploads|upload_images)\//i.test(s)) {
    return `/${s.replace(/^\/+/, '')}`;
  }
  if (/^\/?api\/media\//i.test(s)) {
    return `/${s.replace(/^\/+/, '')}`;
  }
  return null;
}

function checkLocalStaticCandidates(relSegments, roots) {
  for (const root of roots) {
    const target = path.resolve(root, ...relSegments);
    if (target !== root && !target.startsWith(`${root}${path.sep}`)) continue;
    if (fs.existsSync(target) && fs.statSync(target).size > 0) {
      return target;
    }
  }
  return null;
}

async function main() {
  const dbUrl = resolveDatabaseUrl();
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';
  const sql = postgres(dbUrl, {
    prepare: false,
    connection: { search_path: `${dbSchema},public` },
  });

  const mediaCache = new Map();
  async function resolveMediaAssetPath(rawApiPath) {
    const clean = rawApiPath.split('?')[0].replace(/^\/api\/media\//, '');
    const idOrPath = decodeURIComponent(clean).trim();
    if (!idOrPath) return null;
    if (mediaCache.has(idOrPath)) return mediaCache.get(idOrPath);

    const rows = await sql`
      SELECT storage_path
      FROM cic_media_assets
      WHERE (id::text = ${idOrPath} OR storage_path = ${idOrPath})
        AND deleted_at IS NULL
      LIMIT 1
    `;
    const storagePath = rows[0]?.storage_path ? String(rows[0].storage_path).trim() : null;
    mediaCache.set(idOrPath, storagePath);
    return storagePath;
  }

  let productInternalChecked = 0;
  let newsInternalChecked = 0;
  const missing = [];

  async function verifyInternalRef(sourceLabel, rawValue) {
    const normalized = classifyAndNormalizeInternal(rawValue);
    if (!normalized) return false;

    if (normalized.startsWith('/api/media/')) {
      const storagePath = await resolveMediaAssetPath(normalized);
      if (!storagePath) {
        missing.push({ source: sourceLabel, ref: rawValue, reason: 'No active cic_media_assets row' });
        return true;
      }
      const segments = storagePath.replace(/^\/+/, '').split('/').filter(Boolean);
      const found = checkLocalStaticCandidates(segments, [
        path.join(ROOT_DIR, 'public', 'uploads', 'cms-media'),
        path.join(ROOT_DIR, 'uploads', 'cms-media'),
      ]);
      if (!found) {
        missing.push({
          source: sourceLabel,
          ref: `${normalized} -> ${storagePath}`,
          reason: 'Missing on disk under uploads/cms-media/',
        });
      }
      return true;
    }

    const cleanNoQuery = normalized.split('?')[0];
    const segments = cleanNoQuery.replace(/^\/+/, '').split('/').filter(Boolean);
    const top = segments[0]?.toLowerCase();
    const rest = segments.slice(1);

    let roots = [];
    if (top === 'images') {
      roots = [path.join(ROOT_DIR, 'public', 'images'), path.join(ROOT_DIR, 'images')];
    } else if (top === 'uploads') {
      roots = [path.join(ROOT_DIR, 'public', 'uploads'), path.join(ROOT_DIR, 'uploads')];
    } else if (top === 'upload_images') {
      roots = [path.join(ROOT_DIR, 'public', 'upload_images'), path.join(ROOT_DIR, 'upload_images')];
    }

    const found = checkLocalStaticCandidates(rest, roots);
    if (!found) {
      missing.push({
        source: sourceLabel,
        ref: normalized,
        reason: `Missing on disk under ${top}/`,
      });
    }
    return true;
  }

  try {
    const productRows = await sql`
      SELECT id, alias,
        file_price, link_catalogue,
        file_driver, link_driver,
        file_download1, link_download1,
        file_download2, link_download2,
        file_download3, link_download3,
        file_download4, link_download4,
        file_download5, link_download5,
        file_download6, link_download6
      FROM cic_products
      WHERE published = true
        AND COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
      ORDER BY id ASC
    `;

    const prodCols = [
      'file_price',
      'link_catalogue',
      'file_driver',
      'link_driver',
      'file_download1',
      'link_download1',
      'file_download2',
      'link_download2',
      'file_download3',
      'link_download3',
      'file_download4',
      'link_download4',
      'file_download5',
      'link_download5',
      'file_download6',
      'link_download6',
    ];

    for (const row of productRows) {
      for (const col of prodCols) {
        const val = row[col];
        if (!val || !String(val).trim()) continue;
        const checked = await verifyInternalRef(`cic_products#${row.id} (${row.alias}).${col}`, val);
        if (checked) productInternalChecked += 1;
      }
    }

    const newsRows = await sql`
      SELECT id, alias, file_upload
      FROM cic_news
      WHERE published = true
        AND NULLIF(btrim(file_upload), '') IS NOT NULL
      ORDER BY id ASC
    `;

    for (const row of newsRows) {
      const checked = await verifyInternalRef(`cic_news#${row.id} (${row.alias}).file_upload`, row.file_upload);
      if (checked) newsInternalChecked += 1;
    }

    console.log('\nLocal Download Integrity Verification');
    console.log(`  Published products internal files checked: ${productInternalChecked}`);
    console.log(`  Published news attachments checked:      ${newsInternalChecked}`);
    console.log(`  Missing internal files:                  ${missing.length}`);

    if (missing.length > 0) {
      console.error('\nMissing internal files detected:');
      for (const item of missing) {
        console.error(`  - ${item.source}: ${item.ref} (${item.reason})`);
      }
      process.exit(1);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error('verify-local-downloads failed:', err);
  process.exit(1);
});
