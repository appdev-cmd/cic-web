#!/usr/bin/env node
/**
 * scripts/sync-legacy-mysql-delta.mjs
 *
 * Idempotent delta sync from the latest Plesk MySQL dump (`db_migrate/cic14005_cic_fs.sql`)
 * into PostgreSQL schema `cic_web` (preserving all CMS Page Builder, forms, CTAs, users,
 * email logs, cleaned HTML, downloads, and prices). Also downloads new/referenced images
 * from `https://www.cic.com.vn/` into local `images/` and `upload_images/`.
 *
 * Usage:
 *   node --env-file=.env.local scripts/sync-legacy-mysql-delta.mjs --dry-run
 *   node --env-file=.env.local scripts/sync-legacy-mysql-delta.mjs
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import { resolveDirectPostgresUrl, resolvePostgresSslOption } from './lib/pg-connection.mjs';

const ROOT_DIR = process.cwd();
const DUMP_PATH = path.resolve(ROOT_DIR, 'db_migrate/cic14005_cic_fs.sql');
const LEGACY_ORIGIN = 'https://www.cic.com.vn';

const REAL_STRUCTURAL_HTML_TAG_RE =
  /<(?:p|div|article|section|h[1-6]|ul|ol|li|table|figure|blockquote|img|iframe)\b/i;
const ENCODED_HTML_DOCUMENT_TAG_RE =
  /&lt;\/?(?:p|div|span|article|section|h[1-6]|ul|ol|li|table|img|strong|b|br|a|iframe|style)\b[\s\S]*?&gt;/i;

function decodeEntityEncodedHtml(html) {
  if (!html) return '';
  let current = String(html);
  for (let pass = 0; pass < 2; pass++) {
    const trimmed = current.trim();
    if (!trimmed) break;
    if (REAL_STRUCTURAL_HTML_TAG_RE.test(trimmed)) break;
    if (!ENCODED_HTML_DOCUMENT_TAG_RE.test(trimmed)) break;
    const decoded = current
      .replace(/&amp;lt;/gi, '&lt;')
      .replace(/&amp;gt;/gi, '&gt;')
      .replace(/&amp;quot;/gi, '&quot;')
      .replace(/&amp;#34;/g, '&#34;')
      .replace(/&amp;#39;/g, '&#39;')
      .replace(/&amp;apos;/gi, '&apos;')
      .replace(/&amp;nbsp;/gi, '&nbsp;')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;|&#34;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");
    if (decoded === current) break;
    current = decoded;
  }
  return current;
}

function parseCreateColumns(dump, table) {
  const match = dump.match(new RegExp(`CREATE TABLE \`${table}\` \\(([\\s\\S]*?)\\) ENGINE=`));
  if (!match) throw new Error(`Table schema \`${table}\` not found in dump.`);
  const cols = [];
  for (const line of match[1].split(/\r?\n/)) {
    const cm = line.match(/^\s*`([^`]+)`/);
    if (cm) cols.push(cm[1]);
  }
  return cols;
}

function parseMysqlInserts(dump, table) {
  const cols = parseCreateColumns(dump, table);
  const rows = [];
  const prefix = `INSERT INTO \`${table}\` VALUES `;
  let idx = 0;

  while (true) {
    const start = dump.indexOf(prefix, idx);
    if (start === -1) break;
    let i = start + prefix.length;
    const len = dump.length;

    while (i < len) {
      while (i < len && /[\s,]/.test(dump[i])) i++;
      if (dump[i] === ';') {
        i++;
        break;
      }
      if (dump[i] !== '(') break;
      i++; // skip '('

      const values = [];
      while (i < len) {
        while (i < len && /\s/.test(dump[i])) i++;
        if (dump[i] === "'") {
          i++;
          let s = '';
          while (i < len) {
            const ch = dump[i];
            if (ch === '\\') {
              const nxt = dump[i + 1];
              if (nxt === 'n') s += '\n';
              else if (nxt === 'r') s += '\r';
              else if (nxt === 't') s += '\t';
              else if (nxt === '0') s += '\0';
              else s += nxt ?? '';
              i += 2;
            } else if (ch === "'") {
              if (dump[i + 1] === "'") {
                s += "'";
                i += 2;
              } else {
                i++;
                break;
              }
            } else {
              s += ch;
              i++;
            }
          }
          values.push(s);
        } else {
          let raw = '';
          while (i < len && dump[i] !== ',' && dump[i] !== ')') {
            raw += dump[i];
            i++;
          }
          raw = raw.trim();
          if (raw === 'NULL') values.push(null);
          else if (/^-?\d+(\.\d+)?$/.test(raw)) values.push(Number(raw));
          else values.push(raw);
        }

        while (i < len && /\s/.test(dump[i])) i++;
        if (dump[i] === ',') {
          i++;
          continue;
        }
        if (dump[i] === ')') {
          i++;
          break;
        }
      }

      const obj = {};
      for (let k = 0; k < cols.length; k++) {
        obj[cols[k]] = values[k] ?? null;
      }
      rows.push(obj);
    }
    idx = i;
  }

  return rows;
}

function toPgTimestamp(mysqlDatetime) {
  if (!mysqlDatetime) return null;
  const s = String(mysqlDatetime).trim();
  if (!s || s.startsWith('0000-00-00')) return null;
  if (/[+-]\d{2}(:?\d{2})?$|Z$/i.test(s)) return s;
  return `${s.replace(' ', 'T')}+07:00`;
}

function toBool(val, fallback = false) {
  if (val === null || val === undefined) return fallback;
  return Number(val) === 1 || val === true || val === '1' || val === 'true';
}

function normalizePrice(val) {
  if (val === null || val === undefined) return null;
  const trimmed = String(val).trim();
  if (!trimmed || /^0+(?:\.0+)?$/.test(trimmed)) return null;
  return trimmed;
}

function clampVarchar(val, maxLen = 255) {
  if (val === null || val === undefined) return null;
  const s = String(val);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function sanitizeOtherLanguages(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (!s || /<script\b/i.test(s)) return null;
  return clampVarchar(s, 255);
}

function parseCategoryIds(rawCategoryId) {
  if (!rawCategoryId) return [];
  return String(rawCategoryId)
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((num) => Number.isInteger(num) && num > 0);
}

function normalizeLegacyRelativeMediaPath(rawPath) {
  if (!rawPath) return null;
  let clean = String(rawPath).trim();
  if (!clean) return null;
  clean = clean
    .replace(/^https?:\/\/(?:www\.)?cic\.com\.vn\//i, '')
    .replace(/^\/+/, '');
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Keep as-is if malformed URI sequence
  }
  if (/^(?:images|upload_images)\//i.test(clean)) {
    return clean;
  }
  return null;
}

function collectMediaPathsFromHtml(html, targetSet) {
  if (!html) return;
  const str = String(html);
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(str)) !== null) {
    const rel = normalizeLegacyRelativeMediaPath(m[1]);
    if (rel && /\.(?:png|jpe?g|webp|gif|svg|avif|pdf)$/i.test(rel)) {
      targetSet.add(rel);
    }
  }
}

function encodeUrlPathSegments(relPath) {
  return relPath
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function downloadMissingMedia(relativePaths, dryRun) {
  let downloaded = 0;
  let existing = 0;
  const failed = [];

  for (const rel of Array.from(relativePaths).sort()) {
    const normalizedRel = rel.replace(/^\/+/, '');
    const destPath = path.resolve(ROOT_DIR, ...normalizedRel.split('/'));
    if (!destPath.startsWith(`${ROOT_DIR}${path.sep}`)) {
      failed.push({ path: rel, error: 'Unsafe destination path' });
      continue;
    }

    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
      existing += 1;
      continue;
    }

    if (dryRun) {
      console.log(`[dry-run] Would download ${LEGACY_ORIGIN}/${encodeUrlPathSegments(normalizedRel)} -> ${normalizedRel}`);
      downloaded += 1;
      continue;
    }

    const remoteUrl = `${LEGACY_ORIGIN}/${encodeUrlPathSegments(normalizedRel)}`;
    try {
      const res = await fetch(remoteUrl);
      if (!res.ok) {
        failed.push({ path: rel, error: `HTTP ${res.status}` });
        continue;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length === 0) {
        failed.push({ path: rel, error: 'Empty response body' });
        continue;
      }
      await fsp.mkdir(path.dirname(destPath), { recursive: true });
      await fsp.writeFile(destPath, buffer);
      downloaded += 1;
    } catch (err) {
      failed.push({ path: rel, error: err instanceof Error ? err.message : String(err) });
    }
  }

  return { total: relativePaths.size, downloaded, existing, failed };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (!fs.existsSync(DUMP_PATH)) {
    throw new Error(`MySQL dump not found at ${DUMP_PATH}`);
  }
  const rawDbUrl = process.env.DATABASE_URL?.trim();
  if (!rawDbUrl) {
    throw new Error('DATABASE_URL is required.');
  }
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';

  console.log(`Reading MySQL dump: ${DUMP_PATH} (${dryRun ? 'DRY RUN' : 'LIVE APPLY'})...`);
  const dump = fs.readFileSync(DUMP_PATH, 'utf8');

  const mysqlNews = parseMysqlInserts(dump, 'fs_news');
  const mysqlProducts = parseMysqlInserts(dump, 'fs_products');
  const mysqlProductImages = parseMysqlInserts(dump, 'fs_products_images');
  const mysqlEventsEn = parseMysqlInserts(dump, 'fs_event_en');
  const mysqlContacts = parseMysqlInserts(dump, 'fs_contact');

  const newsToUpdate = mysqlNews.filter((r) => r.id === 1783 || r.id === 1784);
  const newsToInsert = mysqlNews.filter((r) => r.id >= 1787 && r.id <= 1794).sort((a, b) => a.id - b.id);
  const dafangProduct = mysqlProducts.find((r) => r.id === 449);
  const dafangImages = mysqlProductImages
    .filter((r) => r.record_id === 449)
    .sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  const decWebinarEn = mysqlEventsEn.find((r) => r.id === 23);
  const contactsToInsert = mysqlContacts.filter((r) => r.id >= 315 && r.id <= 319).sort((a, b) => a.id - b.id);

  const mediaToDownload = new Set();

  for (const row of [...newsToUpdate, ...newsToInsert]) {
    const imgRel = normalizeLegacyRelativeMediaPath(row.image);
    if (imgRel) mediaToDownload.add(imgRel);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(row.summary), mediaToDownload);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(row.content), mediaToDownload);
  }
  if (dafangProduct) {
    const imgRel = normalizeLegacyRelativeMediaPath(dafangProduct.image);
    if (imgRel) mediaToDownload.add(imgRel);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(dafangProduct.summary), mediaToDownload);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(dafangProduct.description), mediaToDownload);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(dafangProduct.feature_details), mediaToDownload);
  }
  for (const img of dafangImages) {
    const imgRel = normalizeLegacyRelativeMediaPath(img.image);
    if (imgRel) mediaToDownload.add(imgRel);
  }
  if (decWebinarEn) {
    const imgRel = normalizeLegacyRelativeMediaPath(decWebinarEn.image);
    if (imgRel) mediaToDownload.add(imgRel);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(decWebinarEn.summary), mediaToDownload);
    collectMediaPathsFromHtml(decodeEntityEncodedHtml(decWebinarEn.content), mediaToDownload);
  }

  const sql = postgres(resolveDirectPostgresUrl(rawDbUrl), {
    ssl: resolvePostgresSslOption(rawDbUrl),
    max: 1,
    connection: { search_path: `${dbSchema},public` },
  });

  const stats = {
    newsUpdated: 0,
    newsInserted: 0,
    newsSkipped: 0,
    productInsertedId: null,
    productSkipped: false,
    productImagesInserted: 0,
    productCategoriesLinked: 0,
    eventEnUpdated: false,
    contactsInserted: 0,
    contactsSkipped: 0,
  };

  try {
    const catRows = await sql`SELECT id, name, alias FROM cic_news_categories`;
    const newsCatMap = new Map(catRows.map((c) => [c.id, c]));

    await sql.begin(async (tx) => {
      // 1. Update Dec 8 articles (fs_news #1783, #1784) matched by alias
      for (const row of newsToUpdate) {
        const existing = await tx`
          SELECT id FROM cic_news WHERE alias = ${row.alias} LIMIT 1
        `;
        if (existing.length === 0) {
          console.warn(`! Warning: Expected PG cic_news for alias "${row.alias}" not found; skipping update.`);
          continue;
        }
        const pgId = existing[0].id;
        await tx`
          UPDATE cic_news
          SET
            published = ${toBool(row.published, true)},
            title = ${row.title},
            summary = ${decodeEntityEncodedHtml(row.summary)},
            content = ${decodeEntityEncodedHtml(row.content)},
            image = ${row.image || ''},
            updated_time = ${toPgTimestamp(row.updated_time)}
          WHERE id = ${pgId}
        `;
        stats.newsUpdated += 1;
        console.log(`Updated cic_news #${pgId} from fs_news #${row.id} ("${row.title}")`);
      }

      // 2. Insert 8 new articles (fs_news #1787..1794)
      for (const row of newsToInsert) {
        const existing = await tx`
          SELECT id FROM cic_news WHERE alias = ${row.alias} LIMIT 1
        `;
        if (existing.length > 0) {
          stats.newsSkipped += 1;
          console.log(`Skipped existing cic_news #${existing[0].id} (alias="${row.alias}")`);
          continue;
        }
        const cat = newsCatMap.get(row.category_id);
        const inserted = await tx`
          INSERT INTO cic_news (
            title, alias, summary, content, tags,
            category_id, category_alias, category_name,
            image, video, created_time, updated_time,
            show_in_homepage, hits, published, ordering,
            display_title, seo_title, seo_keyword, seo_description,
            keywords, is_new, is_hot, products_related, news_related,
            author, author_last, start_time, end_time,
            author_id, author_last_id, file_upload, other_languages1, tawk_to
          ) VALUES (
            ${row.title},
            ${row.alias},
            ${decodeEntityEncodedHtml(row.summary)},
            ${decodeEntityEncodedHtml(row.content)},
            ${row.tags ?? null},
            ${row.category_id ?? null},
            ${cat?.alias ?? row.category_alias ?? null},
            ${cat?.name ?? row.category_name ?? null},
            ${row.image ?? null},
            ${row.video ?? null},
            ${toPgTimestamp(row.created_time)},
            ${toPgTimestamp(row.updated_time)},
            false,
            ${Number(row.hits ?? 0)},
            ${toBool(row.published, true)},
            ${row.ordering ?? null},
            ${toBool(row.display_title, true)},
            ${row.seo_title ?? null},
            ${row.seo_keyword ?? null},
            ${row.seo_description ?? null},
            ${row.keywords ?? null},
            ${toBool(row.is_new, false)},
            false,
            ${row.products_related ?? null},
            ${row.news_related ?? null},
            ${row.author ?? null},
            ${row.author_last ?? null},
            ${toPgTimestamp(row.start_time)},
            ${toPgTimestamp(row.end_time)},
            ${row.author_id ?? null},
            ${row.author_last_id ?? null},
            ${row.file_upload ?? null},
            ${row.other_languages1 ?? null},
            ${row.tawk_to ?? null}
          )
          RETURNING id
        `;
        stats.newsInserted += 1;
        console.log(`Inserted cic_news #${inserted[0].id} from fs_news #${row.id} ("${row.title}")`);
      }

      // 3. Insert DafangAI product (fs_products #449) with new sequence ID (NEVER overwrite existing #449!)
      if (dafangProduct) {
        const existingProd = await tx`
          SELECT id FROM cic_products WHERE alias = ${dafangProduct.alias} LIMIT 1
        `;
        let targetProductId;
        if (existingProd.length > 0) {
          targetProductId = existingProd[0].id;
          stats.productSkipped = true;
          console.log(`Skipped existing cic_products #${targetProductId} ("${dafangProduct.name}")`);
        } else {
          await tx`
            SELECT setval(
              pg_get_serial_sequence(${`${dbSchema}.cic_products`}, 'id'),
              GREATEST(COALESCE((SELECT MAX(id) FROM cic_products), 1), 449),
              true
            )
          `;
          const insertedProd = await tx`
            INSERT INTO cic_products (
              code, category_id, category_name, name, alias, title,
              summary, description, feature_details, image, video, link_video,
              manufactory, manufactory_name, price, price_old,
              created_time, edited_time, published, ordering, hits, tags,
              types, types_id, status, show_in_home, is_sell, is_hot, rating_count, is_new,
              username, icon, application, file_price, file_driver, file_driver_name, link_driver,
              file_catalogue, link_catalogue, products_relates,
              file_name1, file_download1, link_download1,
              file_name2, file_download2, link_download2,
              file_name3, file_download3, link_download3,
              file_name4, file_download4, link_download4,
              file_name5, file_download5, link_download5,
              file_name6, file_download6, link_download6,
              teamview, seo_title, seo_keyword, seo_description,
              landing_page, tawk_to, other_languages1
            ) VALUES (
              ${dafangProduct.code ?? null},
              ${dafangProduct.category_id ?? null},
              ${dafangProduct.category_name ?? null},
              ${dafangProduct.name},
              ${dafangProduct.alias},
              ${dafangProduct.title ?? dafangProduct.name},
              ${decodeEntityEncodedHtml(dafangProduct.summary)},
              ${decodeEntityEncodedHtml(dafangProduct.description)},
              ${decodeEntityEncodedHtml(dafangProduct.feature_details)},
              ${dafangProduct.image ?? null},
              ${dafangProduct.video ?? null},
              ${dafangProduct.link_video ?? null},
              ${dafangProduct.manufactory ?? null},
              ${dafangProduct.manufactory_name ?? null},
              ${normalizePrice(dafangProduct.price)},
              ${normalizePrice(dafangProduct.price_old)},
              ${toPgTimestamp(dafangProduct.created_time)},
              ${toPgTimestamp(dafangProduct.edited_time)},
              ${toBool(dafangProduct.published, false)},
              ${dafangProduct.ordering ?? null},
              ${Number(dafangProduct.hits ?? 0)},
              ${dafangProduct.tags ?? null},
              ${dafangProduct.types ?? null},
              ${dafangProduct.types_id ?? null},
              ${dafangProduct.status ?? null},
              ${toBool(dafangProduct.show_in_home, false)},
              ${toBool(dafangProduct.is_sell, false)},
              ${toBool(dafangProduct.is_hot, false)},
              ${Number(dafangProduct.rating_count ?? 0)},
              ${toBool(dafangProduct.is_new, false)},
              ${dafangProduct.username ?? null},
              ${dafangProduct.icon ?? null},
              ${dafangProduct.application ?? null},
              ${dafangProduct.file_price ?? null},
              ${dafangProduct.file_driver ?? null},
              ${dafangProduct.file_driver_name ?? null},
              ${dafangProduct.link_driver ?? null},
              ${dafangProduct.file_catalogue ?? null},
              ${dafangProduct.link_catalogue ?? null},
              ${dafangProduct.products_relates ?? null},
              ${dafangProduct.file_name1 ?? null},
              ${dafangProduct.file_download1 ?? null},
              ${dafangProduct.link_download1 ?? null},
              ${dafangProduct.file_name2 ?? null},
              ${dafangProduct.file_download2 ?? null},
              ${dafangProduct.link_download2 ?? null},
              ${dafangProduct.file_name3 ?? null},
              ${dafangProduct.file_download3 ?? null},
              ${dafangProduct.link_download3 ?? null},
              ${dafangProduct.file_name4 ?? null},
              ${dafangProduct.file_download4 ?? null},
              ${dafangProduct.link_download4 ?? null},
              ${dafangProduct.file_name5 ?? null},
              ${dafangProduct.file_download5 ?? null},
              ${dafangProduct.link_download5 ?? null},
              ${dafangProduct.file_name6 ?? null},
              ${dafangProduct.file_download6 ?? null},
              ${dafangProduct.link_download6 ?? null},
              ${toBool(dafangProduct.teamview, false)},
              ${clampVarchar(dafangProduct.seo_title, 255)},
              ${clampVarchar(dafangProduct.seo_keyword, 255)},
              ${dafangProduct.seo_description ?? null},
              ${clampVarchar(dafangProduct.landing_page, 255)},
              ${dafangProduct.tawk_to ?? null},
              ${sanitizeOtherLanguages(dafangProduct.other_languages1)}
            )
            RETURNING id
          `;
          targetProductId = insertedProd[0].id;
          stats.productInsertedId = targetProductId;
          console.log(`Inserted cic_products #${targetProductId} from fs_products #449 ("${dafangProduct.name}")`);
        }

        // Gallery images for DafangAI
        for (const img of dafangImages) {
          const existsImg = await tx`
            SELECT id FROM cic_products_images
            WHERE record_id = ${targetProductId} AND image = ${img.image}
            LIMIT 1
          `;
          if (existsImg.length > 0) continue;
          await tx`
            INSERT INTO cic_products_images (record_id, image, ordering, title)
            VALUES (${targetProductId}, ${img.image}, ${img.ordering ?? null}, ${img.title ?? null})
          `;
          stats.productImagesInserted += 1;
        }

        // Category links for DafangAI
        for (const catId of parseCategoryIds(dafangProduct.category_id)) {
          const catExists = await tx`SELECT 1 FROM cic_products_categories WHERE id = ${catId} LIMIT 1`;
          if (catExists.length === 0) continue;
          const relExists = await tx`
            SELECT 1 FROM cic_products_categories_rel
            WHERE product_id = ${targetProductId} AND category_id = ${catId}
            LIMIT 1
          `;
          if (relExists.length === 0) {
            await tx`
              INSERT INTO cic_products_categories_rel (product_id, category_id)
              VALUES (${targetProductId}, ${catId})
            `;
            stats.productCategoriesLinked += 1;
          }
        }
      }

      // 4. Merge EN December Webinar (fs_event_en #23 -> cic_event #46)
      if (decWebinarEn) {
        const updatedEvent = await tx`
          UPDATE cic_event
          SET
            title_en = ${decWebinarEn.title},
            alias_en = ${decWebinarEn.alias},
            chu_de_en = ${decWebinarEn.chu_de ?? null},
            place_en = ${decWebinarEn.place ?? null},
            summary_en = ${decodeEntityEncodedHtml(decWebinarEn.summary)},
            content_en = ${decodeEntityEncodedHtml(decWebinarEn.content)},
            seo_title_en = ${decWebinarEn.seo_title ?? null},
            seo_keyword_en = ${decWebinarEn.seo_keyword ?? null},
            seo_description_en = ${decWebinarEn.seo_description ?? null}
          WHERE id = 46
            AND NULLIF(btrim(COALESCE(title_en, '')), '') IS NULL
          RETURNING id
        `;
        if (updatedEvent.length > 0) {
          stats.eventEnUpdated = true;
          console.log(`Merged fs_event_en #23 into cic_event #46 ("${decWebinarEn.title}")`);
        } else {
          console.log('Skipped cic_event #46 EN merge (title_en already populated or #46 missing).');
        }
      }

      // 5. Insert 5 new contacts (fs_contact #315..319)
      for (const row of contactsToInsert) {
        const ct = toPgTimestamp(row.created_time);
        const dup = await tx`
          SELECT id FROM cic_contact
          WHERE email = ${row.email} AND created_time = ${ct}::timestamptz
          LIMIT 1
        `;
        if (dup.length > 0) {
          stats.contactsSkipped += 1;
          continue;
        }
        const insertedContact = await tx`
          INSERT INTO cic_contact (
            email, fullname, address, telephone, subject, content,
            edited_time, created_time, published, parts_email, ordering,
            website, title, message, locale
          ) VALUES (
            ${row.email},
            ${row.fullname ?? null},
            ${row.address ?? null},
            ${row.telephone ?? null},
            ${row.subject ?? null},
            ${row.content ?? null},
            ${toPgTimestamp(row.edited_time)},
            ${ct},
            ${toBool(row.published, true)},
            ${row.parts_email ?? null},
            ${row.ordering ?? null},
            ${row.website ?? null},
            ${row.title ?? null},
            ${row.message ?? null},
            'vi'
          )
          RETURNING id
        `;
        stats.contactsInserted += 1;
        console.log(`Inserted cic_contact #${insertedContact[0].id} from fs_contact #${row.id} (${row.email})`);
      }

      // Sync modified sequences
      for (const tbl of ['cic_news', 'cic_products', 'cic_products_images', 'cic_contact']) {
        await tx.unsafe(
          `SELECT setval(pg_get_serial_sequence('${dbSchema}.${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${dbSchema}.${tbl}), 1), true)`
        );
      }

      if (dryRun) {
        throw new Error('__DRY_RUN_ROLLBACK__');
      }
    });
  } catch (err) {
    if (err instanceof Error && err.message === '__DRY_RUN_ROLLBACK__') {
      console.log('\n[dry-run] Rolled back DB transaction cleanly.');
    } else {
      throw err;
    }
  } finally {
    await sql.end();
  }

  console.log('\nDownloading referenced Dec 8-14 media files...');
  const mediaResult = await downloadMissingMedia(mediaToDownload, dryRun);

  console.log('\n=== DELTA SYNC SUMMARY ===');
  console.log(JSON.stringify({ stats, mediaResult }, null, 2));

  if (mediaResult.failed.length > 0) {
    console.warn('\nWarning: Some media files failed to download:', mediaResult.failed);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
