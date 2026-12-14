#!/usr/bin/env node
/**
 * scripts/export-production-seed.mjs
 *
 * Exports 100% of current data from schema `cic_web` (all 68 tables, including
 * legacy migrated data + CMS pages, projects, forms, CTAs, email templates, email logs,
 * permissions, unified settings, system integrations, First-Party Analytics, and localized `/images/...` asset paths) into:
 *   - db_migrate/production_seed_full.sql (Full Schema DDL + Data + Sequences + RLS)
 *   - db_migrate/production_data_only.sql (Data + Sequences only)
 *
 * Usage:
 *   npm run db:export-seed
 */

import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';
import { resolveDirectPostgresUrl, resolvePostgresSslOption } from './lib/pg-connection.mjs';

const ROOT_DIR = process.cwd();
const SCHEMA_SQL_PATH = path.join(ROOT_DIR, 'db_migrate/cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql');
const OUT_FULL_PATH = path.join(ROOT_DIR, 'db_migrate/production_seed_full.sql');
const OUT_DATA_PATH = path.join(ROOT_DIR, 'db_migrate/production_data_only.sql');

// Deterministic topological order for all 68 tables in cic_web
const TABLE_EXPORT_ORDER = [
  'cic_users',
  'cic_permission_tasks',
  'cic_user_status_history',
  'cic_security_events',
  'cic_roles',
  'cic_role_permissions',
  'cic_user_roles',
  'cic_menus_groups',
  'cic_menus_items',
  'cic_branches',
  'cic_redirects',
  'cic_config',
  'cic_config_modules',
  'cic_news_categories',
  'cic_news',
  'cic_event',
  'cic_products_types',
  'cic_products_categories',
  'cic_manufactories',
  'cic_application',
  'cic_products',
  'cic_products_categories_rel',
  'cic_products_images',
  'cic_products_applications_rel',
  'cic_products_related_rel',
  'cic_product_contact',
  'cic_order',
  'cic_contact',
  'cic_business',
  'cic_services',
  'cic_services_products_rel',
  'cic_media_assets',
  'cic_media_asset_translations',
  'cic_media_folders',
  'cic_media_folder_assets',
  'cic_media_albums',
  'cic_media_album_assets',
  'cic_media_versions',
  'cic_media_variants',
  'cic_projects',
  'cic_projects_products_rel',
  'cic_projects_services_rel',
  'cic_email_templates',
  'cic_email_template_versions',
  'cic_forms',
  'cic_form_fields',
  'cic_form_destinations',
  'cic_ctas',
  'cic_content_embeds',
  'cic_form_submissions',
  'cic_form_submission_values',
  'cic_form_submission_deliveries',
  'cic_content_pages',
  'cic_content_page_revisions',
  'cic_content_page_sections',
  'cic_content_page_section_references',
  'cic_customer_request_states',
  'cic_customer_request_notes',
  'cic_customer_request_events',
  'cic_activity_logs',
  'cic_audit_export_jobs',
  'cic_trash_items',
  'cms_notifications',
  'cms_notification_reads',
  'cic_page_views_hourly',
  'cic_daily_visitors',
  'cic_system_integrations',
  'cic_email_logs',
];

// Circular/self-reference columns deferred to UPDATE after INSERT
const DEFERRED_COLUMNS = {
  cic_menus_items: ['parent_id'],
  cic_news_categories: ['parent_id'],
  cic_products_categories: ['parent_id', 'root_id'],
  cic_email_templates: ['draft_version_id', 'active_version_id'],
  cic_content_pages: ['draft_revision_id', 'published_revision_id'],
};

function toDollarQuoted(str, baseTag = 'seed') {
  let tag = `$${baseTag}$`;
  let idx = 1;
  while (str.includes(tag)) {
    tag = `$${baseTag}${idx++}$`;
  }
  return `${tag}${str}${tag}`;
}

function formatSqlValue(val, colMeta) {
  if (val === null || val === undefined) return 'NULL';
  if (colMeta.data_type === 'jsonb' || colMeta.data_type === 'json') {
    const jsonText = JSON.stringify(val);
    return `${toDollarQuoted(jsonText, 'json')}::${colMeta.data_type}`;
  }
  if (colMeta.data_type === 'ARRAY' && Array.isArray(val)) {
    const items = val.map((v) =>
      v === null || v === undefined
        ? 'NULL'
        : `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
    );
    return toDollarQuoted(`{${items.join(',')}}`, 'arr');
  }
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (val instanceof Date) return `'${val.toISOString()}'`;
  if (typeof val === 'object') {
    return `${toDollarQuoted(JSON.stringify(val), 'json')}::jsonb`;
  }
  const str = String(val);
  if (str.includes("'") || str.includes('\n') || str.includes('\r') || str.includes('\\')) {
    return toDollarQuoted(str, 'seed');
  }
  return `'${str}'`;
}

async function main() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) throw new Error('DATABASE_URL is required.');
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';

  const sql = postgres(resolveDirectPostgresUrl(rawUrl), {
    ssl: resolvePostgresSslOption(rawUrl),
    max: 1,
    connection: { search_path: `${dbSchema},public` },
  });

  const colRows = await sql`
    SELECT table_name, column_name, data_type, udt_name, is_identity, column_default
    FROM information_schema.columns
    WHERE table_schema = ${dbSchema}
    ORDER BY table_name, ordinal_position
  `;
  const colsByTable = {};
  for (const r of colRows) {
    (colsByTable[r.table_name] ||= []).push(r);
  }

  const allLiveTables = Object.keys(colsByTable);
  const missingFromOrder = allLiveTables.filter((t) => !TABLE_EXPORT_ORDER.includes(t));
  if (missingFromOrder.length > 0) {
    throw new Error(
      `TABLE_EXPORT_ORDER is missing ${missingFromOrder.length} table(s) in schema "${dbSchema}": ${missingFromOrder.join(', ')}`
    );
  }
  const orderedTables = [
    ...TABLE_EXPORT_ORDER.filter((t) => allLiveTables.includes(t)),
    ...missingFromOrder,
  ];

  const dataOut = fs.createWriteStream(OUT_DATA_PATH, { encoding: 'utf8' });
  const writeData = (chunk) => dataOut.write(chunk);

  writeData(`-- ============================================================\n`);
  writeData(`-- CIC-WEB Production Data Seed (Schema: ${dbSchema})\n`);
  writeData(`-- Generated: ${new Date().toISOString()}\n`);
  writeData(`-- ============================================================\n\n`);
  writeData(`SET search_path TO "${dbSchema}", public;\n\n`);
  writeData(`-- Temporarily disable news placement limit trigger during bulk seed\n`);
  writeData(`DROP TRIGGER IF EXISTS trg_cic_news_placement_limit ON "${dbSchema}"."cic_news";\n\n`);

  const deferredUpdates = {
    afterSelf: {},
    afterEmailVersions: [],
    afterPageRevisions: [],
  };

  let totalExportedRows = 0;

  for (const table of orderedTables) {
    const cols = colsByTable[table];
    const hasId = cols.some((c) => c.column_name === 'id');
    const orderClause = hasId ? ' ORDER BY "id" ASC' : '';
    const rows = await sql.unsafe(`SELECT * FROM "${dbSchema}"."${table}"${orderClause}`);
    if (rows.length === 0) continue;

    const deferredCols = new Set(DEFERRED_COLUMNS[table] || []);
    const hasIdentity = cols.some((c) => c.is_identity === 'YES');
    const colList = cols.map((c) => `"${c.column_name}"`).join(', ');
    const overrideClause = hasIdentity ? ' OVERRIDING SYSTEM VALUE' : '';

    writeData(`-- Table: ${dbSchema}.${table} (${rows.length} rows)\n`);

    const BATCH = 100;
    for (let i = 0; i < rows.length; i += BATCH) {
      const slice = rows.slice(i, i + BATCH);
      const valueTuples = slice.map((row) => {
        const vals = cols.map((c) => {
          if (deferredCols.has(c.column_name)) return 'NULL';
          return formatSqlValue(row[c.column_name], c);
        });
        return `  (${vals.join(', ')})`;
      });
      writeData(
        `INSERT INTO "${dbSchema}"."${table}" (${colList})${overrideClause} VALUES\n${valueTuples.join(',\n')}\nON CONFLICT DO NOTHING;\n`
      );
    }

    // Collect deferred updates
    if (deferredCols.size > 0 && hasId) {
      for (const row of rows) {
        const setParts = [];
        for (const dCol of deferredCols) {
          if (row[dCol] !== null && row[dCol] !== undefined) {
            const meta = cols.find((c) => c.column_name === dCol);
            setParts.push(`"${dCol}" = ${formatSqlValue(row[dCol], meta)}`);
          }
        }
        if (setParts.length > 0) {
          const stmt = `UPDATE "${dbSchema}"."${table}" SET ${setParts.join(', ')} WHERE "id" = ${formatSqlValue(row.id, { data_type: 'integer' })};\n`;
          if (table === 'cic_email_templates') {
            deferredUpdates.afterEmailVersions.push(stmt);
          } else if (table === 'cic_content_pages') {
            deferredUpdates.afterPageRevisions.push(stmt);
          } else {
            (deferredUpdates.afterSelf[table] ||= []).push(stmt);
          }
        }
      }
    }

    if (deferredUpdates.afterSelf[table]?.length) {
      writeData(`-- Self-reference updates for ${table}\n`);
      for (const stmt of deferredUpdates.afterSelf[table]) writeData(stmt);
    }
    if (table === 'cic_email_template_versions' && deferredUpdates.afterEmailVersions.length) {
      writeData(`-- Circular FK pointers for cic_email_templates\n`);
      for (const stmt of deferredUpdates.afterEmailVersions) writeData(stmt);
    }
    if (table === 'cic_content_page_revisions' && deferredUpdates.afterPageRevisions.length) {
      writeData(`-- Circular FK pointers for cic_content_pages\n`);
      for (const stmt of deferredUpdates.afterPageRevisions) writeData(stmt);
    }

    writeData('\n');
    totalExportedRows += rows.length;
    console.log(`Exported ${dbSchema}.${table}: ${rows.length} rows`);
  }

  // Re-attach news placement trigger and sync all identity/serial sequences
  writeData(`-- Sync all identity & serial sequences in ${dbSchema}\n`);
  for (const [table, cols] of Object.entries(colsByTable)) {
    for (const c of cols) {
      if (c.is_identity === 'YES' || (c.column_default && c.column_default.startsWith('nextval'))) {
        writeData(
          `SELECT setval(pg_get_serial_sequence('"${dbSchema}"."${table}"', '${c.column_name}'), COALESCE((SELECT MAX("${c.column_name}") FROM "${dbSchema}"."${table}"), 1), EXISTS(SELECT 1 FROM "${dbSchema}"."${table}"));\n`
        );
      }
    }
  }
  writeData(
    `\nCREATE TRIGGER trg_cic_news_placement_limit BEFORE INSERT OR UPDATE OF is_hot, show_in_homepage, published ON "${dbSchema}"."cic_news" FOR EACH ROW EXECUTE FUNCTION "${dbSchema}".cic_enforce_news_placement_limit();\n`
  );

  await new Promise((resolve) => dataOut.end(resolve));

  // Build production_seed_full.sql = Schema DDL + Data Seed + RLS Hardening
  const schemaDdl = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');
  const dataDdl = fs.readFileSync(OUT_DATA_PATH, 'utf8');
  const rlsBlock = `
-- ============================================================
-- ROW LEVEL SECURITY & ROLE SEARCH_PATH HARDENING (${dbSchema}, Supabase-only)
-- ============================================================
DO $supabase_rbac_end$
DECLARE
  tbl record;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA "${dbSchema}" TO authenticated, service_role';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA "${dbSchema}" FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA "${dbSchema}" FROM anon';

    FOR tbl IN
      SELECT c.relname AS table_name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = '${dbSchema}' AND c.relkind = 'r'
    LOOP
      EXECUTE format('ALTER TABLE "${dbSchema}".%I ENABLE ROW LEVEL SECURITY', tbl.table_name);
    END LOOP;
  END IF;
END
$supabase_rbac_end$;
`;

  fs.writeFileSync(OUT_FULL_PATH, `${schemaDdl}\n\n${dataDdl}\n${rlsBlock}`, 'utf8');

  const fullSizeMb = (fs.statSync(OUT_FULL_PATH).size / 1024 / 1024).toFixed(2);
  console.log(`\nSuccessfully exported ${totalExportedRows} rows across ${orderedTables.length} tables.`);
  console.log(`  -> Full Production Seed (Schema + Data + RLS): ${OUT_FULL_PATH} (${fullSizeMb} MB)`);
  console.log(`  -> Data-Only Seed:                             ${OUT_DATA_PATH}`);

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
