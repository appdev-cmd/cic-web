#!/usr/bin/env node
/**
 * scripts/restore-supabase-media.mjs
 *
 * Optional DevOps script to upload locally cached `uploads/cms-media/` files into a
 * fresh target Supabase Storage bucket (`cms-media`) when running in hybrid mode
 * (old exported files served from local disk + Supabase Storage ready for new uploads).
 *
 * Usage:
 *   npm run media:restore-supabase
 *   npm run media:restore-supabase -- --upsert
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT_DIR = process.cwd();
const MEDIA_BUCKET = 'cms-media';
const SOURCE_ROOT = path.resolve(ROOT_DIR, 'uploads', MEDIA_BUCKET);

const MIME_BY_EXT = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

async function collectFiles(dir) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (entry.isFile()) {
      if (full === path.join(SOURCE_ROOT, 'manifest.json')) continue;
      files.push(full);
    }
  }
  return files;
}

async function ensureBucket(supabase) {
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw new Error(`Failed to list Supabase buckets: ${error.message}`);
  if (buckets?.some((b) => b.name === MEDIA_BUCKET)) return;

  const { error: createErr } = await supabase.storage.createBucket(MEDIA_BUCKET, {
    public: false,
  });
  if (createErr) throw new Error(`Failed to create bucket "${MEDIA_BUCKET}": ${createErr.message}`);
  console.log(`Created private bucket "${MEDIA_BUCKET}".`);
}

async function main() {
  if (!fs.existsSync(SOURCE_ROOT)) {
    throw new Error(`Local media directory not found: ${SOURCE_ROOT}. Run "npm run media:export-local" first.`);
  }

  const upsert = process.argv.includes('--upsert');
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  await ensureBucket(supabase);
  const files = await collectFiles(SOURCE_ROOT);

  let uploaded = 0;
  let skipped = 0;
  const failed = [];

  for (const absPath of files) {
    const storagePath = path.relative(SOURCE_ROOT, absPath).split(path.sep).join('/');
    const ext = path.extname(absPath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
    const buffer = await fsp.readFile(absPath);

    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(storagePath, buffer, {
      contentType,
      upsert,
    });

    if (!error) {
      uploaded += 1;
    } else if (!upsert && /already exists|duplicate/i.test(error.message)) {
      skipped += 1;
    } else {
      failed.push({ storagePath, error: error.message });
    }
  }

  console.log(
    `\nRestore Local Media -> Supabase Bucket (${MEDIA_BUCKET})\n` +
      `  Total files scanned: ${files.length}\n` +
      `  Uploaded:            ${uploaded}\n` +
      `  Skipped (existing):  ${skipped}\n` +
      `  Failed:              ${failed.length}`,
  );

  if (failed.length > 0) {
    console.error('Failed uploads:', failed);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
