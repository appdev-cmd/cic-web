import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

function loadEnvVar(name) {
  if (process.env[name]) return process.env[name];
  for (const fileName of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), fileName);
    if (!fs.existsSync(envPath)) continue;
    const line = fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    if (line) {
      return line.slice(name.length + 1).replace(/^["']|["']$/g, '').trim();
    }
  }
  return '';
}

function loadDefaultHomePartnersFromTs() {
  const tsPath = path.resolve(process.cwd(), 'src', 'shared', 'page-content', 'homePartnersDefaults.ts');
  const source = fs.readFileSync(tsPath, 'utf8');
  const match = source.match(/export const DEFAULT_HOME_PARTNERS_ITEMS[\s\S]*?=\s*\[([\s\S]*?)\];/);
  if (!match) {
    throw new Error('Could not parse DEFAULT_HOME_PARTNERS_ITEMS from homePartnersDefaults.ts');
  }
  const items = [];
  const lineRegex = /\{\s*id:\s*("(?:\\.|[^"\\])*"),\s*name:\s*("(?:\\.|[^"\\])*"),\s*logo:\s*("(?:\\.|[^"\\])*"),\s*imageId:\s*("(?:\\.|[^"\\])*"),\s*group:\s*("(?:\\.|[^"\\])*")\s*\}/g;
  let m;
  while ((m = lineRegex.exec(match[1])) !== null) {
    items.push({
      id: JSON.parse(m[1]),
      name: JSON.parse(m[2]),
      logo: JSON.parse(m[3]),
      imageId: JSON.parse(m[4]),
      group: JSON.parse(m[5]),
    });
  }
  if (items.length === 0) {
    throw new Error('Parsed 0 items from DEFAULT_HOME_PARTNERS_ITEMS.');
  }
  return items;
}

const COPY = {
  vi: {
    title: 'Đối tác chiến lược & Khách hàng tiêu biểu',
    subtitle:
      'Hợp tác cùng hơn 100 hãng công nghệ hàng đầu thế giới và đồng hành với 4.000+ doanh nghiệp, tổ chức tại Việt Nam',
  },
  en: {
    title: 'Strategic Partners & Key Clients',
    subtitle:
      'Partnering with 100+ global technology leaders and trusted by 4,000+ enterprises and institutions across Vietnam',
  },
};

async function main() {
  const databaseUrl = loadEnvVar('DATABASE_URL');
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing.');
  }

  const items = loadDefaultHomePartnersFromTs();
  const partnerCount = items.filter((i) => i.group === 'partner').length;
  const clientCount = items.filter((i) => i.group === 'client').length;
  console.log(`Loaded ${items.length} default items (${partnerCount} partners, ${clientCount} clients/VC Group).`);

  const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });
  try {
    const [{ search_path: sp }] = await sql`SHOW search_path`;
    console.log('Connected search_path:', sp);

    const pages = await sql`
      SELECT id, workspace, code, draft_revision_id, published_revision_id
      FROM cic_content_pages
      WHERE code = 'home' AND workspace IN ('vi', 'en')
      ORDER BY workspace
    `;

    if (pages.length === 0) {
      throw new Error('No home pages found in cic_content_pages.');
    }

    for (const page of pages) {
      const ws = page.workspace === 'en' ? 'en' : 'vi';
      const copy = COPY[ws];
      const nextConfig = {
        title: copy.title,
        subtitle: copy.subtitle,
        items,
      };
      const revIds = [page.draft_revision_id, page.published_revision_id].filter(Boolean);
      const uniqueRevIds = [...new Set(revIds)];

      const updated = await sql`
        UPDATE cic_content_page_sections
        SET config = ${sql.json(nextConfig)}
        WHERE revision_id = ANY(${uniqueRevIds}::bigint[])
          AND section_key = 'home.partners'
        RETURNING id, revision_id, section_key, jsonb_array_length(config->'items') AS item_count
      `;

      console.log(`Workspace ${ws} (page ${page.id}, revisions ${uniqueRevIds.join(', ')}): updated ${updated.length} section rows`, updated);
    }

    // Verify final state
    const verified = await sql`
      SELECT p.workspace,
             r.id AS revision_id,
             r.state,
             s.config->>'title' AS title,
             jsonb_array_length(COALESCE(s.config->'items', '[]'::jsonb)) AS total_items,
             (
               SELECT count(*)::int
               FROM jsonb_array_elements(COALESCE(s.config->'items', '[]'::jsonb)) elem
               WHERE elem->>'group' = 'partner'
             ) AS partner_count,
             (
               SELECT count(*)::int
               FROM jsonb_array_elements(COALESCE(s.config->'items', '[]'::jsonb)) elem
               WHERE elem->>'group' = 'client'
             ) AS client_count
      FROM cic_content_pages p
      JOIN cic_content_page_revisions r ON r.id IN (p.draft_revision_id, p.published_revision_id)
      JOIN cic_content_page_sections s ON s.revision_id = r.id AND s.section_key = 'home.partners'
      WHERE p.code = 'home'
      ORDER BY p.workspace, r.id
    `;
    console.table(verified);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error('sync-home-partners-db failed:', err);
  process.exit(1);
});
