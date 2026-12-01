#!/usr/bin/env node
/**
 * scripts/apply-production-seed.mjs
 *
 * Applies `db_migrate/production_seed_full.sql` to the target PostgreSQL / Supabase
 * database specified by `DATABASE_URL` using `psql` in a single atomic transaction.
 *
 * Usage:
 *   npm run db:seed-production
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SEED_FILE = path.resolve(process.cwd(), 'db_migrate/production_seed_full.sql');

function main() {
  if (!fs.existsSync(SEED_FILE)) {
    throw new Error(`Seed file not found: ${SEED_FILE}. Run "npm run db:export-seed" first.`);
  }
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is required.');
  }
  const ddlUrl = rawUrl.replace(':6543/', ':5432/');
  console.log(`Applying production seed (${(fs.statSync(SEED_FILE).size / 1024 / 1024).toFixed(2)} MB) to target database...`);

  const res = spawnSync('psql', [ddlUrl, '--single-transaction', '-v', 'ON_ERROR_STOP=1', '-f', SEED_FILE], {
    stdio: 'inherit',
  });

  if (res.status !== 0) {
    throw new Error(`psql exited with status ${res.status}`);
  }
  console.log('Production seed applied successfully to schema cic_web!');
}

main();
