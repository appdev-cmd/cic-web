import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import {
  parseEntityRefId,
  parsePublicEntityPath,
  stripVietnameseDiacritics,
  type ChatbotCitedItem,
  type ChatbotEntityType,
  type ChatbotHistoryTurn,
  type ChatbotLocale,
  type ChatbotRequest,
} from '../domain/chatbotContract';

export interface ChatbotProductRecord {
  refId: string;
  id: number;
  name: string;
  brand: string;
  category: string;
  summary: string;
  featureDetails: string;
  price: string;
  url: string;
  tags: string;
  pinned: boolean;
}

export interface ChatbotServiceRecord {
  refId: string;
  id: number;
  title: string;
  category: string;
  summary: string;
  url: string;
  pinned: boolean;
}

export interface ChatbotProjectRecord {
  refId: string;
  id: number;
  title: string;
  sector: string;
  solution: string;
  customer: string;
  location: string;
  summary: string;
  url: string;
  pinned: boolean;
}

export interface ChatbotEventRecord {
  refId: string;
  id: number;
  title: string;
  place: string;
  specificTime: string;
  summary: string;
  url: string;
  pinned: boolean;
}

export interface ChatbotContactInfo {
  hotline: string;
  email: string;
  addressVi: string;
  addressEn: string;
}

export interface MasterBrandEntry {
  id: number;
  name: string;
  nameEn: string;
  alias: string;
}

export interface MasterServiceEntry {
  id: number;
  titleVi: string;
  titleEn: string;
  slugVi: string;
  slugEn: string;
  summaryVi: string;
  summaryEn: string;
  category: string;
}

export interface ChatbotMasterCacheData {
  brands: MasterBrandEntry[];
  services: MasterServiceEntry[];
  contact: ChatbotContactInfo;
  configBlacklist: string[];
}

export interface RetrievedChatbotContext {
  locale: ChatbotLocale;
  contact: ChatbotContactInfo;
  authorizedBrands: string[];
  matchedBrands: string[];
  competitorBlacklist: string[];
  currentPageRefId: string | null;
  products: ChatbotProductRecord[];
  services: ChatbotServiceRecord[];
  projects: ChatbotProjectRecord[];
  events: ChatbotEventRecord[];
  entityIndex: Map<string, ChatbotCitedItem>;
}

const MASTER_CACHE_TTL_MS = 5 * 60 * 1000;

declare global {
  var __cicChatbotMasterCache:
    | { data: ChatbotMasterCacheData; expiresAt: number }
    | undefined;
}

const STOP_WORDS = new Set([
  'la', 'gi', 'nao', 'co', 'khong', 'cua', 'cho', 'ben', 'minh', 'toi', 'em', 'anh', 'chi',
  'ban', 'cic', 'duoc', 'voi', 'cac', 'nhung', 'nay', 'do', 'kia', 've', 'phan', 'mem',
  'giai', 'phap', 'cong', 'ty', 'tu', 'van', 'ho', 'tro', 'xin', 'hon', 'dung', 'nhat',
  'tot', 'kem', 'ngoai', 'thi', 'truong', 'hang', 'san', 'pham', 'the', 'what', 'which',
  'how', 'does', 'do', 'for', 'and', 'with', 'are', 'you', 'your', 'this', 'that', 'any',
  'about', 'software', 'solution', 'solutions', 'can', 'is', 'in', 'on', 'to', 'of', 'better',
]);

function stripHtmlAndCompact(value: string | null | undefined, maxLen: number): string {
  if (!value) return '';
  const plain = value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trim()}...`;
}

function buildPublicEntityUrl(
  type: ChatbotEntityType,
  locale: ChatbotLocale,
  slug: string,
  fallbackId: number
): string {
  const safeSlug = encodeURIComponent(slug.trim() || String(fallbackId));
  const prefix = locale === 'en' ? '/en' : '';
  const segmentMap: Record<ChatbotEntityType, string> = {
    product: 'products',
    service: 'services',
    project: 'projects',
    event: 'events',
  };
  return `${prefix}/${segmentMap[type]}/${safeSlug}`;
}

function parseBlacklistConfig(rawValue: string | null | undefined): string[] {
  if (!rawValue) return [];
  const trimmed = rawValue.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v).trim()).filter(Boolean);
      }
    } catch {
      // Fall back to delimiter split when JSON parsing fails.
    }
  }
  return trimmed
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Loads lightweight master tables (brands, 8 services, contact & config blacklist)
 * with 5-minute RAM cache to protect Postgres pool under public traffic.
 */
export async function getChatbotMasterContext(): Promise<ChatbotMasterCacheData> {
  const cached = globalThis.__cicChatbotMasterCache;
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const sql = getPostgresClient();

  const [brandRows, serviceRows, configRows] = await Promise.all([
    sql<{ id: number; name: string | null; name_en: string | null; alias: string | null }[]>`
      SELECT id, name, name_en, alias
      FROM cic_manufactories
      WHERE published = true
      ORDER BY ordering, name
    `,
    sql<{
      id: number;
      title: string | null;
      title_en: string | null;
      alias: string | null;
      alias_en: string | null;
      summary: string | null;
      summary_en: string | null;
      category_name: string | null;
    }[]>`
      SELECT id, title, title_en, alias, alias_en, summary, summary_en, category_name
      FROM cic_services
      WHERE published = 1
      ORDER BY ordering, id
    `,
    sql<{ name: string; value: string | null; value_en: string | null }[]>`
      SELECT name, value, value_en
      FROM cic_config
      WHERE published = true
        AND name IN ('tel', 'public_email', 'admin_email', 'address')
    `,
  ]);

  const configMap = new Map<string, { value: string; valueEn: string }>();
  for (const row of configRows) {
    configMap.set(row.name, {
      value: String(row.value || '').trim(),
      valueEn: String(row.value_en || '').trim(),
    });
  }

  const data: ChatbotMasterCacheData = {
    brands: brandRows
      .map((row) => ({
        id: Number(row.id),
        name: String(row.name || '').trim(),
        nameEn: String(row.name_en || '').trim(),
        alias: String(row.alias || '').trim(),
      }))
      .filter((item) => Boolean(item.name)),
    services: serviceRows.map((row) => ({
      id: Number(row.id),
      titleVi: String(row.title || '').trim(),
      titleEn: String(row.title_en || '').trim(),
      slugVi: String(row.alias || row.id).trim(),
      slugEn: String(row.alias_en || row.alias || row.id).trim(),
      summaryVi: stripHtmlAndCompact(row.summary, 280),
      summaryEn: stripHtmlAndCompact(row.summary_en, 280),
      category: String(row.category_name || '').trim(),
    })),
    contact: {
      hotline: configMap.get('tel')?.value || '024 3976 1381',
      email: configMap.get('public_email')?.value || configMap.get('admin_email')?.value || 'info@cic.com.vn',
      addressVi:
        configMap.get('address')?.value || 'Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Thanh Xuân, Hà Nội',
      addressEn:
        configMap.get('address')?.valueEn ||
        '4th Floor, VG Building, 235 Nguyen Trai, Thanh Xuan, Hanoi',
    },
    configBlacklist: parseBlacklistConfig(process.env.CHATBOT_COMPETITOR_BLACKLIST),
  };

  globalThis.__cicChatbotMasterCache = {
    data,
    expiresAt: Date.now() + MASTER_CACHE_TTL_MS,
  };

  return data;
}

interface SearchSignals {
  keywords: string[];
  slugTerms: string[];
  matchedBrands: string[];
  wantsProjects: boolean;
  wantsEvents: boolean;
}

function isFollowUpMessage(message: string): boolean {
  const ascii = stripVietnameseDiacritics(message);
  if (ascii.length <= 35) return true;
  return /\b(ban nay|san pham nay|cai nay|con nay|con dau tien|con thu|phan mem nay|goi nay|dich vu nay|du an nay|su kien nay|no|gia sao|bao gia|this|that|it|first one|price|quote|licensing)\b/i.test(
    ascii
  );
}

function buildSearchSignals(
  message: string,
  history: ChatbotHistoryTurn[],
  brands: MasterBrandEntry[]
): SearchSignals {
  const recentUserTurns = isFollowUpMessage(message)
    ? history
        .filter((turn) => turn.role === 'user')
        .slice(-2)
        .map((turn) => turn.text)
    : [];

  const combinedText = [message, ...recentUserTurns].join(' ').trim();
  const combinedAscii = stripVietnameseDiacritics(combinedText);

  const matchedBrands: string[] = [];
  for (const brand of brands) {
    const brandAscii = stripVietnameseDiacritics(brand.name);
    if (brandAscii.length >= 2 && combinedAscii.includes(brandAscii)) {
      matchedBrands.push(brand.name);
    }
  }

  const rawTokens = combinedText
    .toLowerCase()
    .split(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(stripVietnameseDiacritics(t)));

  const keywordSet = new Set<string>();
  const slugSet = new Set<string>();

  for (const tok of rawTokens) {
    keywordSet.add(tok);
    const ascii = stripVietnameseDiacritics(tok);
    if (ascii.length >= 2 && !STOP_WORDS.has(ascii)) {
      keywordSet.add(ascii);
      slugSet.add(ascii);
    }
  }

  // Keep domain-meaningful bigram phrases in ASCII form so slug matching (`alias ILIKE '%ket-cau%'`) hits cleanly
  const asciiWords = combinedAscii
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  for (let i = 0; i < asciiWords.length - 1 && slugSet.size < 10; i++) {
    slugSet.add(`${asciiWords[i]}-${asciiWords[i + 1]}`);
  }

  return {
    keywords: Array.from(keywordSet).slice(0, 8),
    slugTerms: Array.from(slugSet).slice(0, 8),
    matchedBrands: matchedBrands.slice(0, 4),
    wantsProjects: /\b(du an|cong trinh|project|projects|case study|kinh nghiem|da lam|trien khai)\b/i.test(
      combinedAscii
    ),
    wantsEvents: /\b(su kien|hoi thao|webinar|dao tao|event|events|workshop|seminar)\b/i.test(
      combinedAscii
    ),
  };
}

interface ProductRow {
  id: number;
  name: string | null;
  name_en: string | null;
  alias: string | null;
  alias_en: string | null;
  summary: string | null;
  summary_en: string | null;
  feature_details: string | null;
  feature_details_en: string | null;
  description: string | null;
  description_en: string | null;
  manufactory_name: string | null;
  category_name: string | null;
  tags: string | null;
  price: string | null;
}

function mapProductRow(row: ProductRow, locale: ChatbotLocale, pinned: boolean): ChatbotProductRecord | null {
  const id = Number(row.id);
  const name =
    locale === 'en' ? String(row.name_en || '').trim() : String(row.name || '').trim();
  if (!name) return null;

  const slug =
    locale === 'en'
      ? String(row.alias_en || row.alias || id).trim()
      : String(row.alias || id).trim();

  const rawSummary =
    locale === 'en'
      ? row.summary_en || row.description_en
      : row.summary || row.description;
  const rawFeatures =
    locale === 'en'
      ? row.feature_details_en
      : row.feature_details;

  return {
    refId: `product:${id}`,
    id,
    name,
    brand: String(row.manufactory_name || '').trim(),
    category: String(row.category_name || '').trim(),
    summary: stripHtmlAndCompact(rawSummary, pinned ? 360 : 240),
    featureDetails: stripHtmlAndCompact(rawFeatures, pinned ? 500 : 280),
    price: String(row.price || '').trim(),
    url: buildPublicEntityUrl('product', locale, slug, id),
    tags: String(row.tags || '').trim(),
    pinned,
  };
}

interface ProjectRow {
  id: number;
  title: string | null;
  title_en: string | null;
  alias: string | null;
  alias_en: string | null;
  summary: string | null;
  summary_en: string | null;
  sector: string | null;
  sector_en: string | null;
  solution: string | null;
  solution_en: string | null;
  customer_name: string | null;
  location: string | null;
  location_en: string | null;
}

function mapProjectRow(row: ProjectRow, locale: ChatbotLocale, pinned: boolean): ChatbotProjectRecord | null {
  const id = Number(row.id);
  const title =
    locale === 'en' ? String(row.title_en || '').trim() : String(row.title || '').trim();
  if (!title) return null;
  const slug =
    locale === 'en'
      ? String(row.alias_en || row.alias || id).trim()
      : String(row.alias || id).trim();

  return {
    refId: `project:${id}`,
    id,
    title,
    sector: String((locale === 'en' ? row.sector_en : row.sector) || '').trim(),
    solution: String((locale === 'en' ? row.solution_en : row.solution) || '').trim(),
    customer: String(row.customer_name || '').trim(),
    location: String((locale === 'en' ? row.location_en : row.location) || '').trim(),
    summary: stripHtmlAndCompact(locale === 'en' ? row.summary_en : row.summary, 240),
    url: buildPublicEntityUrl('project', locale, slug, id),
    pinned,
  };
}

interface EventRow {
  id: number;
  title: string | null;
  title_en: string | null;
  alias: string | null;
  alias_en: string | null;
  summary: string | null;
  summary_en: string | null;
  place: string | null;
  place_en: string | null;
  specific_time: string | null;
}

function mapEventRow(row: EventRow, locale: ChatbotLocale, pinned: boolean): ChatbotEventRecord | null {
  const id = Number(row.id);
  const title =
    locale === 'en' ? String(row.title_en || '').trim() : String(row.title || '').trim();
  if (!title) return null;
  const slug =
    locale === 'en'
      ? String(row.alias_en || row.alias || id).trim()
      : String(row.alias || id).trim();

  return {
    refId: `event:${id}`,
    id,
    title,
    place: String((locale === 'en' ? row.place_en : row.place) || '').trim(),
    specificTime: String(row.specific_time || '').trim(),
    summary: stripHtmlAndCompact(locale === 'en' ? row.summary_en : row.summary, 220),
    url: buildPublicEntityUrl('event', locale, slug, id),
    pinned,
  };
}

async function fetchPinnedEntities(
  locale: ChatbotLocale,
  currentPath: string | undefined,
  lastCitedIds: string[]
): Promise<{
  currentPageRefId: string | null;
  products: ChatbotProductRecord[];
  projects: ChatbotProjectRecord[];
  events: ChatbotEventRecord[];
  pinnedServiceIds: Set<number>;
}> {
  const sql = getPostgresClient();
  const pageTarget = parsePublicEntityPath(currentPath);

  const productIds = new Set<number>();
  const serviceIds = new Set<number>();
  const projectIds = new Set<number>();
  const eventIds = new Set<number>();

  for (const ref of lastCitedIds) {
    const parsed = parseEntityRefId(ref);
    if (!parsed) continue;
    if (parsed.type === 'product') productIds.add(parsed.id);
    if (parsed.type === 'service') serviceIds.add(parsed.id);
    if (parsed.type === 'project') projectIds.add(parsed.id);
    if (parsed.type === 'event') eventIds.add(parsed.id);
  }

  let currentPageRefId: string | null = null;
  const products: ChatbotProductRecord[] = [];
  const projects: ChatbotProjectRecord[] = [];
  const events: ChatbotEventRecord[] = [];

  if (pageTarget) {
    if (pageTarget.type === 'product') {
      const rows = await sql<ProductRow[]>`
        SELECT id, name, name_en, alias, alias_en, summary, summary_en,
               feature_details, feature_details_en, description, description_en,
               manufactory_name, category_name, tags, price
        FROM cic_products
        WHERE published = true
          AND name NOT ILIKE '[Du lieu da bi xoa%'
          AND (lower(btrim(alias)) = lower(btrim(${pageTarget.slug})) OR lower(btrim(alias_en)) = lower(btrim(${pageTarget.slug})))
        LIMIT 1
      `;
      if (rows[0]) {
        const mapped = mapProductRow(rows[0], locale, true);
        if (mapped) {
          currentPageRefId = mapped.refId;
          products.push(mapped);
          productIds.delete(mapped.id);
        }
      }
    } else if (pageTarget.type === 'service') {
      const rows = await sql<{ id: number }[]>`
        SELECT id FROM cic_services
        WHERE published = 1
          AND (lower(btrim(alias)) = lower(btrim(${pageTarget.slug})) OR lower(btrim(alias_en)) = lower(btrim(${pageTarget.slug})))
        LIMIT 1
      `;
      if (rows[0]) {
        const id = Number(rows[0].id);
        currentPageRefId = `service:${id}`;
        serviceIds.add(id);
      }
    } else if (pageTarget.type === 'project') {
      const rows = await sql<ProjectRow[]>`
        SELECT id, title, title_en, alias, alias_en, summary, summary_en,
               sector, sector_en, solution, solution_en, customer_name, location, location_en
        FROM cic_projects
        WHERE published = true
          AND (lower(btrim(alias)) = lower(btrim(${pageTarget.slug})) OR lower(btrim(alias_en)) = lower(btrim(${pageTarget.slug})))
        LIMIT 1
      `;
      if (rows[0]) {
        const mapped = mapProjectRow(rows[0], locale, true);
        if (mapped) {
          currentPageRefId = mapped.refId;
          projects.push(mapped);
          projectIds.delete(mapped.id);
        }
      }
    } else if (pageTarget.type === 'event') {
      const rows = await sql<EventRow[]>`
        SELECT id, title, title_en, alias, alias_en, summary, summary_en, place, place_en, specific_time
        FROM cic_event
        WHERE published = true
          AND (lower(btrim(alias)) = lower(btrim(${pageTarget.slug})) OR lower(btrim(alias_en)) = lower(btrim(${pageTarget.slug})))
        LIMIT 1
      `;
      if (rows[0]) {
        const mapped = mapEventRow(rows[0], locale, true);
        if (mapped) {
          currentPageRefId = mapped.refId;
          events.push(mapped);
          eventIds.delete(mapped.id);
        }
      }
    }
  }

  if (productIds.size > 0) {
    const ids = Array.from(productIds);
    const rows = await sql<ProductRow[]>`
      SELECT id, name, name_en, alias, alias_en, summary, summary_en,
             feature_details, feature_details_en, description, description_en,
             manufactory_name, category_name, tags, price
      FROM cic_products
      WHERE published = true
        AND name NOT ILIKE '[Du lieu da bi xoa%'
        AND id = ANY(${ids}::int[])
    `;
    for (const row of rows) {
      const mapped = mapProductRow(row, locale, true);
      if (mapped) products.push(mapped);
    }
  }

  if (projectIds.size > 0) {
    const ids = Array.from(projectIds);
    const rows = await sql<ProjectRow[]>`
      SELECT id, title, title_en, alias, alias_en, summary, summary_en,
             sector, sector_en, solution, solution_en, customer_name, location, location_en
      FROM cic_projects
      WHERE published = true AND id = ANY(${ids}::bigint[])
    `;
    for (const row of rows) {
      const mapped = mapProjectRow(row, locale, true);
      if (mapped) projects.push(mapped);
    }
  }

  if (eventIds.size > 0) {
    const ids = Array.from(eventIds);
    const rows = await sql<EventRow[]>`
      SELECT id, title, title_en, alias, alias_en, summary, summary_en, place, place_en, specific_time
      FROM cic_event
      WHERE published = true AND id = ANY(${ids}::int[])
    `;
    for (const row of rows) {
      const mapped = mapEventRow(row, locale, true);
      if (mapped) events.push(mapped);
    }
  }

  return { currentPageRefId, products, projects, events, pinnedServiceIds: serviceIds };
}

async function searchProductsBySignals(
  locale: ChatbotLocale,
  signals: SearchSignals
): Promise<ChatbotProductRecord[]> {
  const sql = getPostgresClient();
  const params: string[] = [];
  const clauses: string[] = [];
  const scoreExpressions: string[] = [];

  for (const brand of signals.matchedBrands) {
    params.push(`%${brand}%`);
    const idx = params.length;
    clauses.push(`(manufactory_name ILIKE $${idx} OR name ILIKE $${idx})`);
    scoreExpressions.push(
      `CASE WHEN (manufactory_name ILIKE $${idx} OR name ILIKE $${idx}) THEN 4 ELSE 0 END`
    );
  }

  for (const kw of signals.keywords.slice(0, 6)) {
    params.push(`%${kw}%`);
    const idx = params.length;
    clauses.push(
      `(name ILIKE $${idx} OR COALESCE(name_en,'') ILIKE $${idx} OR COALESCE(category_name,'') ILIKE $${idx} OR COALESCE(tags,'') ILIKE $${idx} OR COALESCE(summary,'') ILIKE $${idx} OR COALESCE(summary_en,'') ILIKE $${idx})`
    );
    scoreExpressions.push(
      `CASE WHEN (name ILIKE $${idx} OR COALESCE(name_en,'') ILIKE $${idx}) THEN 3 ELSE 0 END`,
      `CASE WHEN (COALESCE(category_name,'') ILIKE $${idx} OR COALESCE(tags,'') ILIKE $${idx}) THEN 1 ELSE 0 END`
    );
  }

  for (const slugTerm of signals.slugTerms.slice(0, 6)) {
    params.push(`%${slugTerm}%`);
    const idx = params.length;
    clauses.push(`(COALESCE(alias,'') ILIKE $${idx} OR COALESCE(alias_en,'') ILIKE $${idx})`);
    scoreExpressions.push(
      `CASE WHEN (COALESCE(alias,'') ILIKE $${idx} OR COALESCE(alias_en,'') ILIKE $${idx}) THEN 2 ELSE 0 END`
    );
  }

  const localeGuard = locale === 'en' ? `AND NULLIF(btrim(name_en), '') IS NOT NULL` : '';

  if (clauses.length > 0) {
    const whereMatch = clauses.join(' OR ');
    const rankOrder =
      scoreExpressions.length > 0 ? `(${scoreExpressions.join(' + ')}) DESC,` : '';
    const query = `
      SELECT id, name, name_en, alias, alias_en, summary, summary_en,
             feature_details, feature_details_en, description, description_en,
             manufactory_name, category_name, tags, price
      FROM cic_products
      WHERE published = true
        AND name NOT ILIKE '[Du lieu da bi xoa%'
        ${localeGuard}
        AND (${whereMatch})
      ORDER BY ${rankOrder} is_hot DESC NULLS LAST, ordering ASC NULLS LAST, id DESC
      LIMIT 6
    `;

    const rows = await sql.unsafe<ProductRow[]>(query, params);
    const mapped = rows
      .map((row) => mapProductRow(row, locale, false))
      .filter((item): item is ChatbotProductRecord => Boolean(item));
    if (mapped.length > 0) {
      return mapped;
    }
  }

  // Flagship portfolio fallback when no specific keyword matched (e.g. external comparison queries)
  const flagshipRows = await sql.unsafe<ProductRow[]>(
    `
      SELECT id, name, name_en, alias, alias_en, summary, summary_en,
             feature_details, feature_details_en, description, description_en,
             manufactory_name, category_name, tags, price
      FROM cic_products
      WHERE published = true
        AND name NOT ILIKE '[Du lieu da bi xoa%'
        ${localeGuard}
      ORDER BY is_hot DESC NULLS LAST, ordering ASC NULLS LAST, id DESC
      LIMIT 4
    `
  );
  return flagshipRows
    .map((row) => mapProductRow(row, locale, false))
    .filter((item): item is ChatbotProductRecord => Boolean(item));
}

async function searchProjectsBySignals(
  locale: ChatbotLocale,
  signals: SearchSignals
): Promise<ChatbotProjectRecord[]> {
  if (!signals.wantsProjects && signals.keywords.length === 0) return [];
  const sql = getPostgresClient();
  const localeGuard = locale === 'en' ? `AND NULLIF(btrim(title_en), '') IS NOT NULL` : '';

  const params: string[] = [];
  const clauses: string[] = [];
  for (const kw of signals.keywords.slice(0, 4)) {
    params.push(`%${kw}%`);
    const idx = params.length;
    clauses.push(
      `(title ILIKE $${idx} OR COALESCE(title_en,'') ILIKE $${idx} OR COALESCE(sector,'') ILIKE $${idx} OR COALESCE(solution,'') ILIKE $${idx} OR COALESCE(summary,'') ILIKE $${idx})`
    );
  }
  for (const slugTerm of signals.slugTerms.slice(0, 4)) {
    params.push(`%${slugTerm}%`);
    const idx = params.length;
    clauses.push(`(COALESCE(alias,'') ILIKE $${idx} OR COALESCE(alias_en,'') ILIKE $${idx})`);
  }

  const matchSql = clauses.length > 0 && !signals.wantsProjects ? `AND (${clauses.join(' OR ')})` : '';
  const limit = signals.wantsProjects ? 4 : 2;
  const query = `
    SELECT id, title, title_en, alias, alias_en, summary, summary_en,
           sector, sector_en, solution, solution_en, customer_name, location, location_en
    FROM cic_projects
    WHERE published = true
      ${localeGuard}
      ${matchSql}
    ORDER BY is_featured DESC NULLS LAST, ordering ASC NULLS LAST, id DESC
    LIMIT ${limit}
  `;

  const rows = await sql.unsafe<ProjectRow[]>(query, matchSql ? params : []);
  return rows
    .map((row) => mapProjectRow(row, locale, false))
    .filter((item): item is ChatbotProjectRecord => Boolean(item));
}

async function searchRecentEvents(
  locale: ChatbotLocale,
  signals: SearchSignals
): Promise<ChatbotEventRecord[]> {
  if (!signals.wantsEvents) return [];
  const sql = getPostgresClient();
  const localeGuard = locale === 'en' ? `AND NULLIF(btrim(title_en), '') IS NOT NULL` : '';

  const rows = await sql.unsafe<EventRow[]>(
    `
      SELECT id, title, title_en, alias, alias_en, summary, summary_en, place, place_en, specific_time
      FROM cic_event
      WHERE published = true
        ${localeGuard}
        AND (end_time >= NOW() - INTERVAL '90 days' OR time_event >= NOW() - INTERVAL '90 days')
      ORDER BY time_event DESC NULLS LAST, id DESC
      LIMIT 3
    `
  );

  return rows
    .map((row) => mapEventRow(row, locale, false))
    .filter((item): item is ChatbotEventRecord => Boolean(item));
}

/**
 * Retrieves grounded, published-only CIC catalog context from Postgres
 * (products, services, projects, recent events, brands, config). Strictly excludes cic_news.
 */
export async function retrieveChatbotContext(
  input: ChatbotRequest
): Promise<RetrievedChatbotContext> {
  const master = await getChatbotMasterContext();
  const signals = buildSearchSignals(input.message, input.history, master.brands);

  const [pinned, matchedProducts, matchedProjects, recentEvents] = await Promise.all([
    fetchPinnedEntities(input.locale, input.currentPath, input.lastCitedIds),
    searchProductsBySignals(input.locale, signals),
    searchProjectsBySignals(input.locale, signals),
    searchRecentEvents(input.locale, signals),
  ]);

  const productMap = new Map<string, ChatbotProductRecord>();
  for (const item of [...pinned.products, ...matchedProducts]) {
    if (!productMap.has(item.refId) && productMap.size < 8) {
      productMap.set(item.refId, item);
    }
  }

  const projectMap = new Map<string, ChatbotProjectRecord>();
  for (const item of [...pinned.projects, ...matchedProjects]) {
    if (!projectMap.has(item.refId) && projectMap.size < 4) {
      projectMap.set(item.refId, item);
    }
  }

  const eventMap = new Map<string, ChatbotEventRecord>();
  for (const item of [...pinned.events, ...recentEvents]) {
    if (!eventMap.has(item.refId) && eventMap.size < 4) {
      eventMap.set(item.refId, item);
    }
  }

  const services: ChatbotServiceRecord[] = master.services
    .filter((svc) => (input.locale === 'en' ? Boolean(svc.titleEn) : Boolean(svc.titleVi)))
    .map((svc) => ({
      refId: `service:${svc.id}`,
      id: svc.id,
      title: input.locale === 'en' ? svc.titleEn : svc.titleVi,
      category: svc.category,
      summary: input.locale === 'en' ? svc.summaryEn : svc.summaryVi,
      url: buildPublicEntityUrl(
        'service',
        input.locale,
        input.locale === 'en' ? svc.slugEn : svc.slugVi,
        svc.id
      ),
      pinned: pinned.pinnedServiceIds.has(svc.id),
    }));

  const entityIndex = new Map<string, ChatbotCitedItem>();
  for (const p of productMap.values()) {
    entityIndex.set(p.refId, {
      refId: p.refId,
      type: 'product',
      id: p.id,
      title: p.name,
      url: p.url,
      brand: p.brand || undefined,
    });
  }
  for (const s of services) {
    entityIndex.set(s.refId, {
      refId: s.refId,
      type: 'service',
      id: s.id,
      title: s.title,
      url: s.url,
    });
  }
  for (const prj of projectMap.values()) {
    entityIndex.set(prj.refId, {
      refId: prj.refId,
      type: 'project',
      id: prj.id,
      title: prj.title,
      url: prj.url,
    });
  }
  for (const ev of eventMap.values()) {
    entityIndex.set(ev.refId, {
      refId: ev.refId,
      type: 'event',
      id: ev.id,
      title: ev.title,
      url: ev.url,
    });
  }

  return {
    locale: input.locale,
    contact: master.contact,
    authorizedBrands: master.brands.map((b) => b.name),
    matchedBrands: signals.matchedBrands,
    competitorBlacklist: master.configBlacklist,
    currentPageRefId: pinned.currentPageRefId,
    products: Array.from(productMap.values()),
    services,
    projects: Array.from(projectMap.values()),
    events: Array.from(eventMap.values()),
    entityIndex,
  };
}
