#!/usr/bin/env node
/**
 * scripts/sync-legacy-download-files.mjs
 *
 * Downloads the 7 verified legacy product installer/manual files from www.cic.com.vn
 * into `images/upload_file/legacy_tienich/` so local & seeded production environments
 * serve them directly from disk without relying on dead `/tienich/...` URLs.
 *
 * Usage:
 *   node scripts/sync-legacy-download-files.mjs
 *   node scripts/sync-legacy-download-files.mjs --force
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const TARGET_DIR = path.resolve(process.cwd(), 'images', 'upload_file', 'legacy_tienich');

const LEGACY_FILES = [
  {
    filename: 'CaiDatKhoa.exe',
    url: 'https://www.cic.com.vn/download/TienIch/KhoaCung/CaiDatKhoa.exe',
  },
  {
    filename: 'MBW-GUIDE.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/MBW-GUIDE.pdf',
  },
  {
    filename: 'MCW_HDSD.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/MCW_HDSD.pdf',
  },
  {
    filename: 'VinaSASHD1.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/VinaSASHD1.pdf',
  },
  {
    filename: 'HDSD-stCAD-4.1.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/HDSD%20stCAD%204.1.pdf',
  },
  {
    filename: 'Huong-dan-su-dung-VNS.doc',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/Huong%20dan%20su%20dung%20VNS.doc',
  },
  {
    filename: 'Escon15_HDSD.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/Escon15_HDSD.pdf',
  },
  {
    filename: 'Huong-dan-KIW2005.pdf',
    url: 'https://www.cic.com.vn/download/TienIch/Huongdansudung/Huong%20dan%20KIW2005.pdf',
  },
  {
    filename: 'rdwdemov6setup.exe',
    url: 'https://www.cic.com.vn/sites/default/files/rdwdemov6setup.exe',
  },
];

async function downloadFile(url) {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while downloading ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength === 0) {
    throw new Error(`Empty response body from ${url}`);
  }
  return buffer;
}

async function main() {
  const force = process.argv.includes('--force');
  await fsp.mkdir(TARGET_DIR, { recursive: true });

  let downloaded = 0;
  let skipped = 0;

  for (const item of LEGACY_FILES) {
    const destPath = path.join(TARGET_DIR, item.filename);
    if (!force && fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
      const size = fs.statSync(destPath).size;
      console.log(`[SKIP] ${item.filename} (${size} bytes already on disk)`);
      skipped += 1;
      continue;
    }

    const buffer = await downloadFile(item.url);
    await fsp.writeFile(destPath, buffer);
    console.log(`[OK]   ${item.filename} <- ${item.url} (${buffer.byteLength} bytes)`);
    downloaded += 1;
  }

  console.log(`\nSync complete: ${downloaded} downloaded, ${skipped} already present in ${TARGET_DIR}`);
}

main().catch((err) => {
  console.error('Failed to sync legacy download files:', err);
  process.exit(1);
});
