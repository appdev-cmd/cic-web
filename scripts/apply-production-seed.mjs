#!/usr/bin/env node
/**
 * scripts/apply-production-seed.mjs
 *
 * Applies `db_migrate/production_seed_full.sql` to the target PostgreSQL / Supabase
 * database specified by `DATABASE_URL` using `psql` in a single atomic transaction.
 * Supports both Supabase pooler/direct URLs and local/Docker vanilla PostgreSQL.
 *
 * Usage:
 *   npm run db:seed-production
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveDirectPostgresUrl } from './lib/pg-connection.mjs';

const SEED_FILE = path.resolve(process.cwd(), 'db_migrate/production_seed_full.sql');

function resolvePsqlBinary() {
  const probe = spawnSync('psql', ['--version'], { stdio: 'ignore' });
  if (probe.status === 0) return 'psql';

  if (process.platform === 'win32') {
    for (const ver of ['18', '17', '16', '15']) {
      const candidate = `C:\\Program Files\\PostgreSQL\\${ver}\\bin\\psql.exe`;
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  throw new Error('Could not locate `psql` binary in PATH or standard PostgreSQL directories.');
}

function main() {
  if (!fs.existsSync(SEED_FILE)) {
    throw new Error(`Seed file not found: ${SEED_FILE}. Run "npm run db:export-seed" first.`);
  }
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is required.');
  }

  const ddlUrl = resolveDirectPostgresUrl(rawUrl);
  const psqlBin = resolvePsqlBinary();
  console.log(
    `Applying production seed (${(fs.statSync(SEED_FILE).size / 1024 / 1024).toFixed(2)} MB) via ${psqlBin}...`
  );

  const res = spawnSync(
    psqlBin,
    [ddlUrl, '--single-transaction', '-v', 'ON_ERROR_STOP=1', '-f', SEED_FILE],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        PGCLIENTENCODING: 'UTF8',
      },
    }
  );

  if (res.status !== 0) {
    throw new Error(`psql exited with status ${res.status}`);
  }
  console.log('Production seed applied successfully to schema cic_web!');
}

main();
