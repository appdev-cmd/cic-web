import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { UsageLocation } from '@/cms/modules/customer_interaction/shared/types';
import type { FormSubmissionDetail, FormSubmissionValueItem } from '@/features/forms/types';
import { parseRichTextEmbeds } from '@/shared/components/rich-text/parseRichTextEmbeds';
import {
  mergeServicesPageConfig,
  SERVICES_PAGE_CONFIG_KEY,
} from '@/features/services/domain/serviceCatalogContract';
import { SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';

const EMBED_SQL_REGEX = 'data-cms-reference|\\{\\{[[:space:]]*(cta|form)[[:space:]]*:';

const LEGACY_FORM_CODE_ALIASES: Record<string, string> = {
  event_registration: SYSTEM_FORM_IDS.eventRegistration,
  services_consultation: SYSTEM_FORM_IDS.serviceConsultation,
  'product-download': SYSTEM_FORM_IDS.productTrial,
  'product-contact': SYSTEM_FORM_IDS.productQuote,
  'product-buy': SYSTEM_FORM_IDS.productBuy,
  newsletter_subscription: SYSTEM_FORM_IDS.newsletterSubscription,
  contact_request: SYSTEM_FORM_IDS.contactRequest,
  'system-contact-request': SYSTEM_FORM_IDS.contactRequest,
};

export interface DynamicInteractionUsageIndex {
  ctaByRef: Map<string, UsageLocation[]>;
  formByRef: Map<string, UsageLocation[]>;
}

function safeParseJson(raw?: string | null): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function resolveCanonicalFormCodeFromContact(partsEmailRaw: string | null): string | null {
  const parsed = safeParseJson(partsEmailRaw);
  if (!parsed) return null;

  if (parsed.sourceType === 'event_registration') {
    return SYSTEM_FORM_IDS.eventRegistration;
  }

  const rawFormId = typeof parsed.formId === 'string' ? parsed.formId.trim().toLowerCase() : '';
  if (!rawFormId) return null;
  return LEGACY_FORM_CODE_ALIASES[rawFormId] ?? rawFormId;
}

function addLocation(map: Map<string, UsageLocation[]>, refId: string, loc: UsageLocation) {
  const key = refId.trim().toLowerCase();
  if (!key) return;
  const list = map.get(key) ?? [];
  const dedupKey = `${loc.pageId}|${loc.pagePath}|${loc.placementKey}`;
  if (!list.some((item) => `${item.pageId}|${item.pagePath}|${item.placementKey}` === dedupKey)) {
    list.push(loc);
    map.set(key, list);
  }
}

function buildPublicEntityPath(
  prefix: string,
  workspace: 'vi' | 'en',
  alias?: string | null,
  id?: number | string,
): string {
  const slug = (alias ?? '').trim() || String(id ?? '');
  const base = `/${prefix}/${slug}`;
  return workspace === 'en' ? `/en${base}` : base;
}

function normalizePagePath(slug: string | null | undefined, workspace: 'vi' | 'en'): string {
  const cleaned = (slug ?? '').trim();
  if (!cleaned || cleaned === '/') return workspace === 'en' ? '/en' : '/';
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  if (workspace === 'en' && !withSlash.startsWith('/en')) {
    return `/en${withSlash}`;
  }
  return withSlash;
}

/**
 * Merges static system placements and dynamically discovered DB embed placements without duplicates.
 */
export function mergeUsageLocations(
  staticList: UsageLocation[],
  dynamicLists: Array<UsageLocation[] | undefined>,
): UsageLocation[] {
  const merged: UsageLocation[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: UsageLocation) => {
    const key = `${item.pageId}|${item.pagePath}|${item.placementKey}`;
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(item);
  };

  for (const item of staticList) pushUnique(item);
  for (const list of dynamicLists) {
    if (!list) continue;
    for (const item of list) pushUnique(item);
  }
  return merged;
}

/**
 * Scans CMS content tables (`cic_news`, `cic_services`, `cic_projects`, `cic_products`, `cic_event`,
 * `cic_content_page_sections`, and `cic_ctas`) for live CTA and Form references.
 */
export async function loadDynamicCustomerInteractionUsage(
  workspace: 'vi' | 'en',
): Promise<DynamicInteractionUsageIndex> {
  const sql = getPostgresClient();
  const isEn = workspace === 'en';
  const ctaByRef = new Map<string, UsageLocation[]>();
  const formByRef = new Map<string, UsageLocation[]>();

  const [
    newsRows,
    serviceRows,
    projectRows,
    productRows,
    eventRows,
    pageSectionRows,
    ctaFormRows,
    servicesConfigRows,
  ] = await Promise.all([
    sql<Array<{ id: number; title: string; alias: string; html: string }>>`
      SELECT id,
        ${isEn ? sql`COALESCE(NULLIF(btrim(title_en), ''), title)` : sql`title`} AS title,
        ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
        ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} AS html
      FROM cic_news
      WHERE ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ id: number; title: string; alias: string; html: string }>>`
      SELECT id,
        ${isEn ? sql`COALESCE(NULLIF(btrim(title_en), ''), title)` : sql`title`} AS title,
        ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
        ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} AS html
      FROM cic_services
      WHERE ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ id: number; title: string; alias: string; html: string }>>`
      SELECT id,
        ${isEn ? sql`COALESCE(NULLIF(btrim(title_en), ''), title)` : sql`title`} AS title,
        ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
        ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} AS html
      FROM cic_projects
      WHERE ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ id: number; title: string; alias: string; html: string }>>`
      SELECT id,
        ${isEn ? sql`COALESCE(NULLIF(btrim(name_en), ''), name)` : sql`name`} AS title,
        ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
        ${isEn ? sql`COALESCE(description_en, '')` : sql`COALESCE(description, '')`} AS html
      FROM cic_products
      WHERE COALESCE(name, '') NOT ILIKE '[Du lieu da bi xoa%'
        AND ${isEn ? sql`COALESCE(description_en, '')` : sql`COALESCE(description, '')`} ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ id: number; title: string; alias: string; html: string }>>`
      SELECT id,
        ${isEn ? sql`COALESCE(NULLIF(btrim(title_en), ''), title)` : sql`title`} AS title,
        ${isEn ? sql`COALESCE(NULLIF(btrim(alias_en), ''), alias)` : sql`alias`} AS alias,
        ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} AS html
      FROM cic_event
      WHERE ${isEn ? sql`COALESCE(content_en, '')` : sql`COALESCE(content, '')`} ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ page_id: number; name: string; slug: string; section_key: string; payload: string }>>`
      SELECT p.id AS page_id, p.name, p.slug, s.section_key, s.config::text AS payload
      FROM cic_content_pages p
      JOIN cic_content_page_sections s
        ON s.revision_id = COALESCE(p.published_revision_id, p.draft_revision_id)
      WHERE p.workspace = ${workspace}
        AND s.config::text ~ ${EMBED_SQL_REGEX}
    `,
    sql<Array<{ cta_id: number; cta_code: string; cta_name: string; form_id: number; form_code: string | null }>>`
      SELECT c.id AS cta_id, c.code AS cta_code, c.admin_name AS cta_name, c.form_id, f.code AS form_code
      FROM cic_ctas c
      JOIN cic_forms f ON f.id = c.form_id
      WHERE c.workspace = ${workspace}
        AND c.deleted_at IS NULL
        AND f.deleted_at IS NULL
        AND c.action_type = 'open_form'
        AND c.form_id IS NOT NULL
    `,
    sql<Array<{ value: string | null; value_en: string | null }>>`
      SELECT value, value_en
      FROM cic_config
      WHERE lower(btrim(name)) = ${SERVICES_PAGE_CONFIG_KEY}
      ORDER BY id DESC
      LIMIT 1
    `,
  ]);

  const scanHtmlRows = (
    rows: Array<{ id: number; title: string; alias: string; html: string }>,
    prefix: string,
    placementPrefix: string,
    typeLabel: string,
  ) => {
    for (const row of rows) {
      const segments = parseRichTextEmbeds(row.html);
      const pagePath = buildPublicEntityPath(prefix, workspace, row.alias, row.id);
      const pageTitle = `${typeLabel}: ${row.title}`;
      for (const seg of segments) {
        if (seg.kind === 'html') continue;
        const loc: UsageLocation = {
          pageId: `${prefix}_${row.id}`,
          pageTitle,
          pagePath,
          placementKey: `${placementPrefix}.embed`,
        };
        addLocation(seg.kind === 'cta' ? ctaByRef : formByRef, seg.referenceId, loc);
      }
    }
  };

  scanHtmlRows(newsRows, 'news', 'news.rich_text', isEn ? 'News' : 'Tin tức');
  scanHtmlRows(serviceRows, 'services', 'services.rich_text', isEn ? 'Service' : 'Dịch vụ');
  scanHtmlRows(projectRows, 'projects', 'projects.rich_text', isEn ? 'Project' : 'Dự án');
  scanHtmlRows(productRows, 'products', 'products.rich_text', isEn ? 'Product' : 'Sản phẩm');
  scanHtmlRows(eventRows, 'events', 'events.rich_text', isEn ? 'Event' : 'Sự kiện');

  for (const row of pageSectionRows) {
    const segments = parseRichTextEmbeds(row.payload);
    const pagePath = normalizePagePath(row.slug, workspace);
    for (const seg of segments) {
      if (seg.kind === 'html') continue;
      const loc: UsageLocation = {
        pageId: `page_${row.page_id}`,
        pageTitle: row.name || pagePath,
        pagePath,
        placementKey: row.section_key || 'page_builder.embed',
      };
      addLocation(seg.kind === 'cta' ? ctaByRef : formByRef, seg.referenceId, loc);
    }
  }

  for (const row of ctaFormRows) {
    const loc: UsageLocation = {
      pageId: `cta_${row.cta_id}`,
      pageTitle: `CTA: ${row.cta_name}`,
      pagePath: '/cms/cta',
      placementKey: `cta.${row.cta_code}`,
    };
    addLocation(formByRef, String(row.form_id), loc);
    if (row.form_code) {
      addLocation(formByRef, row.form_code, loc);
    }
  }

  const servicesCfg = mergeServicesPageConfig(
    servicesConfigRows[0]?.value,
    servicesConfigRows[0]?.value_en,
  );
  const activeServicesCtaCode = isEn ? servicesCfg.en.contactCtaCode : servicesCfg.vi.contactCtaCode;
  if (activeServicesCtaCode) {
    addLocation(ctaByRef, activeServicesCtaCode, {
      pageId: isEn ? 'services_en' : 'services',
      pageTitle: isEn ? 'Services Page (Bottom CTA)' : 'Trang Dịch vụ (Khối CTA cuối trang)',
      pagePath: isEn ? '/en/services' : '/services',
      placementKey: 'services.catalog.cta',
    });
  }

  return { ctaByRef, formByRef };
}

export interface SystemFormSubmissionMetrics {
  total: number;
  last7Days: number;
  last30Days: number;
  lastSubmittedAt: string | null;
}

/**
 * Aggregates real system-form submissions recorded in `cic_contact.parts_email` per canonical form code.
 */
export async function loadSystemFormSubmissionMetrics(
  workspace: 'vi' | 'en',
): Promise<Map<string, SystemFormSubmissionMetrics>> {
  const sql = getPostgresClient();
  const rows = await sql<Array<{ parts_email: string | null; created_time: string | Date | null }>>`
    SELECT parts_email, created_time
    FROM cic_contact
    WHERE parts_email IS NOT NULL
      AND btrim(parts_email) <> ''
      AND COALESCE(NULLIF(btrim(locale), ''), 'vi') = ${workspace}
  `;

  const nowMs = Date.now();
  const ms7d = nowMs - 7 * 24 * 60 * 60 * 1000;
  const ms30d = nowMs - 30 * 24 * 60 * 60 * 1000;
  const metrics = new Map<string, SystemFormSubmissionMetrics>();

  for (const row of rows) {
    const formCode = resolveCanonicalFormCodeFromContact(row.parts_email);
    if (!formCode) continue;

    const current = metrics.get(formCode) ?? {
      total: 0,
      last7Days: 0,
      last30Days: 0,
      lastSubmittedAt: null,
    };

    current.total += 1;

    const parsedDate = row.created_time instanceof Date
      ? row.created_time
      : row.created_time
        ? new Date(String(row.created_time))
        : null;
    if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
      const ts = parsedDate.getTime();
      if (ts >= ms7d) current.last7Days += 1;
      if (ts >= ms30d) current.last30Days += 1;
      const iso = parsedDate.toISOString();
      if (!current.lastSubmittedAt || ts > new Date(current.lastSubmittedAt).getTime()) {
        current.lastSubmittedAt = iso;
      }
    }

    metrics.set(formCode, current);
  }
  return metrics;
}

/**
 * Counts real system-form submissions recorded in `cic_contact.parts_email` per canonical form code.
 */
export async function loadSystemFormSubmissionCounts(
  workspace: 'vi' | 'en',
): Promise<Map<string, number>> {
  const metrics = await loadSystemFormSubmissionMetrics(workspace);
  const counts = new Map<string, number>();
  for (const [code, item] of metrics.entries()) {
    counts.set(code, item.total);
  }
  return counts;
}

const VALUE_LABELS: Record<string, string> = {
  fullname: 'Họ và tên',
  fullName: 'Họ và tên',
  name: 'Họ và tên',
  phone: 'Số điện thoại',
  phoneNumber: 'Số điện thoại',
  telephone: 'Số điện thoại',
  email: 'Email',
  company: 'Công ty / Đơn vị',
  position: 'Chức vụ',
  consultationNeed: 'Nhu cầu tư vấn',
  interestService: 'Dịch vụ quan tâm',
  service: 'Dịch vụ quan tâm',
  productName: 'Sản phẩm',
  version: 'Phiên bản',
  attendeesCount: 'Số người tham dự',
  eventTitle: 'Sự kiện',
  notes: 'Ghi chú',
  message: 'Nội dung lời nhắn',
};

/**
 * Loads recent `cic_contact` submissions that belong to a canonical system form code.
 */
export async function loadContactSubmissionsForForm(
  formId: string,
  formCode: string,
  workspace: 'vi' | 'en',
  limit: number,
): Promise<FormSubmissionDetail[]> {
  const sql = getPostgresClient();
  const targetCode = formCode.trim().toLowerCase();
  const rows = await sql<Array<{
    id: number;
    email: string | null;
    fullname: string | null;
    telephone: string | null;
    subject: string | null;
    message: string | null;
    parts_email: string | null;
    created_time: string;
  }>>`
    SELECT id, email, fullname, telephone, subject, message, parts_email, created_time
    FROM cic_contact
    WHERE parts_email IS NOT NULL
      AND btrim(parts_email) <> ''
      AND COALESCE(NULLIF(btrim(locale), ''), 'vi') = ${workspace}
    ORDER BY id DESC
    LIMIT ${Math.max(limit * 4, 200)}
  `;

  const matched: FormSubmissionDetail[] = [];

  for (const row of rows) {
    if (resolveCanonicalFormCodeFromContact(row.parts_email) !== targetCode) {
      continue;
    }
    const parsed = safeParseJson(row.parts_email);
    const source = parsed?.source && typeof parsed.source === 'object'
      ? (parsed.source as Record<string, unknown>)
      : {};
    const rawValues = parsed?.values && typeof parsed.values === 'object'
      ? (parsed.values as Record<string, unknown>)
      : parsed ?? {};

    const values: FormSubmissionValueItem[] = [];
    for (const [key, val] of Object.entries(rawValues)) {
      if (val === null || val === undefined || key === 'consent' || key === 'sourceType') continue;
      const textVal = typeof val === 'object' ? JSON.stringify(val) : String(val).trim();
      if (!textVal) continue;
      values.push({
        fieldKey: key,
        fieldLabel: VALUE_LABELS[key] ?? key,
        fieldType: key.toLowerCase().includes('email')
          ? 'email'
          : key.toLowerCase().includes('phone')
          ? 'phone'
          : 'text',
        valueText: textVal,
      });
    }

    if (values.length === 0) {
      if (row.fullname) values.push({ fieldKey: 'fullname', fieldLabel: 'Họ và tên', fieldType: 'text', valueText: row.fullname });
      if (row.telephone) values.push({ fieldKey: 'phone', fieldLabel: 'Số điện thoại', fieldType: 'phone', valueText: row.telephone });
      if (row.email) values.push({ fieldKey: 'email', fieldLabel: 'Email', fieldType: 'email', valueText: row.email });
      if (row.message) values.push({ fieldKey: 'message', fieldLabel: 'Nội dung', fieldType: 'textarea', valueText: row.message });
    }

    matched.push({
      id: `contact:${row.id}`,
      formId,
      formVersion: 1,
      sourceType: typeof source.pageType === 'string'
        ? source.pageType
        : parsed?.sourceType === 'event_registration'
        ? 'event'
        : 'system_form',
      sourceId: row.id,
      sourcePath: typeof source.pageUrl === 'string' ? source.pageUrl : undefined,
      ctaId: typeof source.ctaId === 'string' ? source.ctaId : undefined,
      placementKey: typeof source.placementKey === 'string' ? source.placementKey : undefined,
      submittedAt: row.created_time ? new Date(row.created_time).toISOString() : new Date().toISOString(),
      values,
      deliveries: [],
      customerName: row.fullname || undefined,
      email: row.email || undefined,
      phone: row.telephone || undefined,
    });

    if (matched.length >= limit) break;
  }

  return matched;
}
