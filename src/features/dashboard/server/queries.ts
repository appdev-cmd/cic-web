import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { formatVietnamSqlDateTime } from '@/shared/lib/vietnam-time';
import { getPublicSitemapUrlCount } from '@/features/function-seo/server/queries';
import type { CmsDashboardData, CmsLocale } from '@/cms/data/CmsDataSource';
import type {
  KpiStats,
  ContactMessage,
  ProductRegistration,
  PendingContent,
  ActivityLog,
  WeeklyContentStat,
  TrafficStat,
  WebsiteHealthSummary,
  WebsiteHealthCheckItem,
  PopularContentItem,
  OperationsTrendItem,
  DashboardOperationsMetrics,
  DashboardTimeFilterType,
  DashboardMetricDelta,
} from '@/cms/types';

const CMS_DASHBOARD_CACHE_TAG = 'cms-dashboard';
const DASHBOARD_CACHE_TTL_MS = 60_000;

declare global {
  var __cicDashboardCache: Map<string, { data: CmsDashboardData; expiresAt: number }> | undefined;
}

const dashboardCache =
  globalThis.__cicDashboardCache ?? (globalThis.__cicDashboardCache = new Map());

/**
 * Unified SQL predicate matching `/cms/customer-requests` open-request states
 * so Dashboard backlog counts and Customer Requests queue never diverge.
 */
const RESOLVED_REQUEST_STATUSES_SQL = `('completed', 'not_suitable', 'cancelled')`;

function openContactWhereSql(alias: string): string {
  return `NOT EXISTS (SELECT 1 FROM cic_customer_request_states s WHERE s.workspace = 'vi' AND s.source_type = 'contact' AND s.source_id = ${alias}.id AND s.status IN ${RESOLVED_REQUEST_STATUSES_SQL})`;
}

function openProductContactWhereSql(alias: string): string {
  return `NOT EXISTS (SELECT 1 FROM cic_customer_request_states s WHERE s.workspace = 'vi' AND s.source_type = 'product_contact' AND s.source_id = ${alias}.id AND s.status IN ${RESOLVED_REQUEST_STATUSES_SQL})`;
}

export function invalidateCmsDashboardCache(): void {
  dashboardCache.clear();
  try {
    revalidateTag(CMS_DASHBOARD_CACHE_TAG, 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

function formatDashboardTimestamp(d: Date | string | null | undefined): string {
  return formatVietnamSqlDateTime(d);
}

function mapContactStatus(
  stateStatus: string | null | undefined,
  legacyPublished: boolean
): ContactMessage['status'] {
  if (stateStatus === 'completed' || stateStatus === 'not_suitable' || stateStatus === 'cancelled') {
    return 'completed';
  }
  if (stateStatus === 'processing' || stateStatus === 'received' || stateStatus === 'contacted') {
    return 'processing';
  }
  if (stateStatus === 'new') {
    return 'unread';
  }
  return legacyPublished ? 'completed' : 'unread';
}

function mapRegistrationStatus(
  stateStatus: string | null | undefined,
  legacyPublished: boolean
): ProductRegistration['status'] {
  if (stateStatus === 'completed') return 'quoted';
  if (stateStatus === 'not_suitable' || stateStatus === 'cancelled') return 'closed';
  if (stateStatus === 'contacted' || stateStatus === 'processing' || stateStatus === 'received') {
    return 'contacted';
  }
  if (stateStatus === 'new') return 'pending';
  return legacyPublished ? 'quoted' : 'pending';
}

export async function getRecentDashboardRequests(locale: CmsLocale = 'vi'): Promise<{
  contacts: ContactMessage[];
  productRegistrations: ProductRegistration[];
}> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [recentContacts, recentRegistrations] = await Promise.all([
    sql<
      Array<{
        id: number;
        fullname: string | null;
        email: string;
        telephone: string | null;
        subject: string | null;
        message: string | null;
        published: boolean;
        created_time: Date;
        request_status: string | null;
      }>
    >`
      SELECT
        c.id,
        c.fullname,
        c.email,
        c.telephone,
        c.subject,
        c.message,
        c.published,
        c.created_time,
        s.status AS request_status
      FROM cic_contact c
      LEFT JOIN cic_customer_request_states s
        ON s.workspace = 'vi'
       AND s.source_type = 'contact'
       AND s.source_id = c.id
      ORDER BY c.created_time DESC
      LIMIT 10
    `,
    sql<
      Array<{
        id: number;
        fullname: string | null;
        telephone: string | null;
        email: string;
        products_id: number | null;
        products_name: string | null;
        company: string | null;
        published: boolean;
        created_time: Date;
        request_status: string | null;
      }>
    >`
      SELECT
        pc.id,
        pc.fullname,
        pc.telephone,
        pc.email,
        pc.products_id,
        pc.products_name,
        pc.company,
        pc.published,
        pc.created_time,
        s.status AS request_status
      FROM cic_product_contact pc
      LEFT JOIN cic_customer_request_states s
        ON s.workspace = 'vi'
       AND s.source_type = 'product_contact'
       AND s.source_id = pc.id
      ORDER BY pc.created_time DESC
      LIMIT 10
    `,
  ]);

  const contacts: ContactMessage[] = recentContacts.map((item) => ({
    id: String(item.id),
    sender_name: decodeHtmlEntities(item.fullname) || decodeHtmlEntities(item.email) || (isEn ? 'Website Visitor' : 'Khách hàng'),
    sender_email: decodeHtmlEntities(item.email),
    sender_phone: decodeHtmlEntities(item.telephone),
    subject: decodeHtmlEntities(item.subject) || (isEn ? 'Website Inquiry' : 'Liên hệ website'),
    content: decodeHtmlEntities(item.message),
    status: mapContactStatus(item.request_status, Boolean(item.published)),
    created_time: formatDashboardTimestamp(item.created_time),
  }));

  const productRegistrations: ProductRegistration[] = recentRegistrations.map((item) => ({
    id: String(item.id),
    customer_name: decodeHtmlEntities(item.fullname) || (isEn ? 'Customer' : 'Khách hàng'),
    customer_phone: decodeHtmlEntities(item.telephone),
    customer_email: decodeHtmlEntities(item.email),
    product_id: item.products_id ? String(item.products_id) : '',
    product_name: decodeHtmlEntities(item.products_name) || (isEn ? 'Product Request' : 'Sản phẩm tư vấn'),
    company_name: decodeHtmlEntities(item.company) || (isEn ? 'Business Client' : 'Khách hàng doanh nghiệp'),
    status: mapRegistrationStatus(item.request_status, Boolean(item.published)),
    created_time: formatDashboardTimestamp(item.created_time),
  }));

  return { contacts, productRegistrations };
}

async function loadCmsDashboardData(locale: CmsLocale = 'vi'): Promise<CmsDashboardData> {

  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const pTable = 'cic_products';
  const nTable = 'cic_news';
  const eTable = 'cic_event';
  const cTable = 'cic_contact';
  const nTitleCol = isEn ? `COALESCE(NULLIF(btrim(title_en), ''), title)` : 'title';
  const pNameCol = isEn ? `COALESCE(NULLIF(btrim(name_en), ''), name)` : 'name';

  const tStart = performance.now();

  const [
    summaryRow,
    recentRequests,
    pendingNews,
    pendingProducts,
    recentLogs,
    weeklyStats,
    operationsMetrics,
    sitemapUrlCount,
  ] = await Promise.all([
    // 1. Combined KPI + Operational Health metrics in 1 single SQL round-trip
    // (backlog & cumulativeHits come from operationsMetrics to avoid duplicating subqueries)
    sql.unsafe<[{
      published_products: number;
      published_news: number;
      static_pages: number;
      upcoming_events: number;
      prod_missing_seo: number;
      news_missing_seo: number;
      prod_missing_img: number;
      leads_today: number;
      contacts_today: number;
    }]>(`
      SELECT
        (SELECT count(*)::int FROM ${pTable} WHERE published = true) AS published_products,
        (SELECT count(*)::int FROM ${nTable} WHERE published = true) AS published_news,
        (SELECT count(*)::int FROM cic_content_pages WHERE ${isEn ? "workspace = 'en'" : "workspace = 'vi' OR workspace IS NULL"}) AS static_pages,
        (SELECT count(*)::int FROM ${eTable} WHERE published = true AND time_event >= now()) AS upcoming_events,
        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND (seo_title IS NULL OR btrim(seo_title)='' OR seo_description IS NULL OR btrim(seo_description)='')) AS prod_missing_seo,
        (SELECT count(*)::int FROM ${nTable} WHERE published = true AND (seo_title IS NULL OR btrim(seo_title)='' OR seo_description IS NULL OR btrim(seo_description)='')) AS news_missing_seo,
        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND (image IS NULL OR btrim(image)='')) AS prod_missing_img,
        (SELECT count(*)::int FROM cic_product_contact WHERE created_time >= CURRENT_DATE) AS leads_today,
        (SELECT count(*)::int FROM ${cTable} WHERE created_time >= CURRENT_DATE) AS contacts_today
    `),

    // 2. Recent Contacts & Product Registrations joined with cic_customer_request_states
    getRecentDashboardRequests(locale),

    // 3. Pending News: 5 most recent drafts
    sql.unsafe<Array<{
      id: number;
      title: string | null;
      created_time: Date;
    }>>(`
      SELECT id, ${nTitleCol} as title, created_time
      FROM ${nTable}
      WHERE published = false
      ORDER BY created_time DESC
      LIMIT 5
    `),

    // 4. Pending Products: 5 most recent drafts
    sql.unsafe<Array<{
      id: number;
      name: string | null;
      created_time: Date;
    }>>(`
      SELECT id, ${pNameCol} as name, created_time
      FROM ${pTable}
      WHERE published = false AND name NOT ILIKE '[Du lieu da bi xoa%'
      ORDER BY created_time DESC
      LIMIT 5
    `),

    // 5. Activity Logs: 10 most recent
    sql<Array<{
      id: string;
      actor_label: string | null;
      action_code: string;
      entity_title: string | null;
      occurred_at: Date;
      user_avatar: string | null;
    }>>`
      SELECT a.id, a.actor_label, a.action_code, a.entity_title, a.occurred_at, u.image as user_avatar
      FROM cic_activity_logs a
      LEFT JOIN cic_users u ON u.id = a.actor_id
      ORDER BY a.occurred_at DESC
      LIMIT 10
    `,

    // 6. Weekly Content Stats for the last 4 weeks (single-pass GROUP BY CTE)
    sql.unsafe<Array<{
      week_index: number;
      news_count: number;
      product_count: number;
      event_count: number;
    }>>(`
      WITH weeks AS (
        SELECT i AS week_index FROM generate_series(0, 3) AS i
      ),
      news_w AS (
        SELECT LEAST(3, GREATEST(0, floor(extract(epoch FROM (now() - created_time)) / 604800)::int)) AS week_index, count(*)::int AS cnt
        FROM ${nTable}
        WHERE created_time >= now() - interval '28 days' AND created_time < now()
        GROUP BY 1
      ),
      prod_w AS (
        SELECT LEAST(3, GREATEST(0, floor(extract(epoch FROM (now() - created_time)) / 604800)::int)) AS week_index, count(*)::int AS cnt
        FROM ${pTable}
        WHERE created_time >= now() - interval '28 days' AND created_time < now()
        GROUP BY 1
      ),
      event_w AS (
        SELECT LEAST(3, GREATEST(0, floor(extract(epoch FROM (now() - created_time)) / 604800)::int)) AS week_index, count(*)::int AS cnt
        FROM ${eTable}
        WHERE created_time >= now() - interval '28 days' AND created_time < now()
        GROUP BY 1
      )
      SELECT
        w.week_index,
        COALESCE(n.cnt, 0) AS news_count,
        COALESCE(p.cnt, 0) AS product_count,
        COALESCE(e.cnt, 0) AS event_count
      FROM weeks w
      LEFT JOIN news_w n ON n.week_index = w.week_index
      LEFT JOIN prod_w p ON p.week_index = w.week_index
      LEFT JOIN event_w e ON e.week_index = w.week_index
      ORDER BY w.week_index DESC
    `),

    // 7. Operations metrics (7d) — also supplies popularContent & 7d trend series (eliminating duplicate queries)
    getDashboardOperationsMetrics({
      filterType: '7d',
      locale,
    }),

    // 8. Lightweight 1-query sitemap URL count
    getPublicSitemapUrlCount().catch(() => 0),
  ]);

  const dbLatencyMs = Math.max(1, Math.round(performance.now() - tStart));
  const formatDate = formatDashboardTimestamp;
  const formattedSitemapCount = new Intl.NumberFormat(isEn ? 'en-US' : 'vi-VN').format(sitemapUrlCount);

  const summary = summaryRow[0];
  const kpi: KpiStats = {
    published_products: summary?.published_products ?? 0,
    published_news: summary?.published_news ?? 0,
    static_pages: summary?.static_pages ?? 0,
    upcoming_events: summary?.upcoming_events ?? 0,
    unprocessed_contacts: operationsMetrics.unprocessedBacklog.unprocessedContacts ?? 0,
    unprocessed_registrations: operationsMetrics.unprocessedBacklog.unprocessedQuotes ?? 0,
  };

  const prodMissingSeo = summary?.prod_missing_seo ?? 0;
  const newsMissingSeo = summary?.news_missing_seo ?? 0;
  const prodMissingImg = summary?.prod_missing_img ?? 0;
  const leadsToday = summary?.leads_today ?? 0;
  const contactsToday = summary?.contacts_today ?? 0;
  const totalNewsViews = Number(operationsMetrics.traffic.cumulativeHits ?? 0);
  const totalUnprocessedRequests = kpi.unprocessed_contacts + kpi.unprocessed_registrations;

  // Real, Deterministic Website Health Evaluation
  const healthCheckItems: WebsiteHealthCheckItem[] = [
    {
      id: 'db_connection',
      title: isEn ? 'PostgreSQL Core Connectivity' : 'Kết nối Cơ sở dữ liệu PostgreSQL',
      description: isEn
        ? `Database cluster responded in ${dbLatencyMs}ms. Pool connections healthy.`
        : `Hệ thống cơ sở dữ liệu phản hồi trong ${dbLatencyMs}ms. Kết nối ổn định.`,
      severity: 'info',
      status: 'pass',
      actionLabel: isEn ? 'System Status' : 'Xem thông số',
      actionPath: '/cms/system-settings',
    },
    {
      id: 'sitemap_integrity',
      title: isEn ? 'Sitemap & Search Index Integrity' : 'Tính toàn vẹn Sitemap & Lập chỉ mục',
      description:
        sitemapUrlCount > 0
          ? isEn
            ? `Public sitemap currently indexes ${formattedSitemapCount} live published URLs.`
            : `Sitemap XML đang lập chỉ mục ${formattedSitemapCount} URL công khai hợp lệ từ dữ liệu thật.`
          : isEn
          ? 'Unable to verify public sitemap URLs from database.'
          : 'Chưa thể kiểm tra danh sách URL trong Sitemap XML từ cơ sở dữ liệu.',
      severity: 'info',
      status: sitemapUrlCount > 0 ? 'pass' : 'attention',
      actionLabel: isEn ? 'SEO Module' : 'Quản lý SEO',
      actionPath: '/cms/function-seo',
    },
    {
      id: 'customer_sla',
      title: isEn ? 'Pending Customer Inquiries' : 'Yêu cầu khách hàng chờ phản hồi',
      description: totalUnprocessedRequests > 0
        ? (isEn ? `${totalUnprocessedRequests} customer inquiries awaiting response.` : `${totalUnprocessedRequests} yêu cầu tư vấn & liên hệ đang chờ phản hồi.`)
        : (isEn ? 'All customer inquiries have been answered.' : 'Tất cả liên hệ & báo giá của khách hàng đã được phản hồi.'),
      severity: totalUnprocessedRequests > 50 ? 'high' : totalUnprocessedRequests > 0 ? 'medium' : 'low',
      status: totalUnprocessedRequests > 50 ? 'attention' : totalUnprocessedRequests > 0 ? 'attention' : 'pass',
      count: totalUnprocessedRequests,
      actionLabel: isEn ? 'View Pending →' : 'Xem danh sách →',
      actionPath: '/cms/customer-requests?tab=new',
    },
    {
      id: 'product_seo',
      title: isEn ? 'Product Catalog SEO Completeness' : 'Chuẩn hóa SEO Danh mục Sản phẩm',
      description: prodMissingSeo > 0
        ? (isEn ? `${prodMissingSeo} published products missing SEO title or description.` : `${prodMissingSeo} sản phẩm đang xuất bản chưa có thẻ Tiêu đề hoặc Mô tả SEO.`)
        : (isEn ? '100% products have valid SEO metadata.' : '100% sản phẩm đã đầy đủ dữ liệu cấu hình SEO.'),
      severity: prodMissingSeo > 20 ? 'medium' : 'low',
      status: prodMissingSeo > 0 ? 'attention' : 'pass',
      count: prodMissingSeo,
      actionLabel: isEn ? 'Optimize Products' : 'Cấu hình SEO →',
      actionPath: '/cms/products',
    },
    {
      id: 'product_media',
      title: isEn ? 'Product Featured Image Coverage' : 'Độ phủ Hình ảnh Đại diện Sản phẩm',
      description: prodMissingImg > 0
        ? (isEn ? `${prodMissingImg} products without a featured banner image.` : `${prodMissingImg} sản phẩm chưa có ảnh đại diện hiển thị ngoài website.`)
        : (isEn ? 'All published products have cover images.' : 'Tất cả sản phẩm đã có ảnh đại diện đầy đủ.'),
      severity: 'medium',
      status: prodMissingImg > 0 ? 'attention' : 'pass',
      count: prodMissingImg,
      actionLabel: isEn ? 'Upload Media' : 'Bổ sung ảnh →',
      actionPath: '/cms/products',
    },
    {
      id: 'news_seo',
      title: isEn ? 'Editorial News SEO Metadata' : 'Thẻ Meta SEO Tin tức & Bài viết',
      description: newsMissingSeo > 0
        ? (isEn ? `${newsMissingSeo} published articles missing custom SEO tags.` : `${newsMissingSeo} bài viết tin tức chưa cấu hình SEO chuyên sâu.`)
        : (isEn ? 'All articles have optimized SEO metadata.' : 'Tất cả bài viết đã được tối ưu SEO.'),
      severity: 'low',
      status: newsMissingSeo > 100 ? 'attention' : 'pass',
      count: newsMissingSeo,
      actionLabel: isEn ? 'Review News' : 'Tối ưu bài viết →',
      actionPath: '/cms/news',
    },
  ];

  const criticalIssues = healthCheckItems.filter((i) => i.status === 'critical').length;
  const attentionIssues = healthCheckItems.filter((i) => i.status === 'attention').length;
  const passedIssues = healthCheckItems.filter((i) => i.status === 'pass').length;

  // Deduct points deterministically from 100
  let calculatedScore = 100;
  if (totalUnprocessedRequests > 50) calculatedScore -= 10;
  else if (totalUnprocessedRequests > 0) calculatedScore -= 5;
  if (prodMissingSeo > 0) calculatedScore -= 5;
  if (prodMissingImg > 0) calculatedScore -= 3;
  if (newsMissingSeo > 100) calculatedScore -= 2;

  const healthSummary: WebsiteHealthSummary = {
    score: Math.max(50, Math.min(100, calculatedScore)),
    status: calculatedScore >= 90 ? 'HEALTHY' : calculatedScore >= 75 ? 'ATTENTION' : 'CRITICAL',
    passedCount: passedIssues,
    attentionCount: attentionIssues,
    criticalCount: criticalIssues,
    dbLatencyMs,
    items: healthCheckItems,
  };

  const popularContent: PopularContentItem[] = operationsMetrics.popularContentCumulative ?? [];

  const operationsTrend: OperationsTrendItem[] = (operationsMetrics.trendSeries ?? []).map((r) => ({
    date_label: r.date,
    requests_count: Number(r.requests ?? 0),
    content_updates_count: Number(r.contentUpdates ?? 0),
  }));

  const { contacts, productRegistrations } = recentRequests;

  const pendingContents: PendingContent[] = [
    ...pendingNews.map((n) => ({
      id: String(n.id),
      title: n.title || (isEn ? 'Untitled News' : 'Bài viết chưa có tiêu đề'),
      content_type: 'news' as const,
      author_name: isEn ? 'News Editor' : 'Biên tập viên',
      status: 'draft' as const,
      created_time: formatDate(n.created_time),
    })),
    ...pendingProducts.map((p) => ({
      id: String(p.id),
      title: p.name || (isEn ? 'Untitled Product' : 'Sản phẩm chưa có tên'),
      content_type: 'product' as const,
      author_name: isEn ? 'Product Manager' : 'Quản trị viên',
      status: 'draft' as const,
      created_time: formatDate(p.created_time),
    })),
  ].sort((a, b) => b.created_time.localeCompare(a.created_time)).slice(0, 6);

  const mapActionType = (actionCode?: string | null): ActivityLog['activity_type'] => {
    const code = (actionCode || '').toLowerCase();
    if (code.includes('create')) return 'create';
    if (code.includes('delete') || code.includes('trash') || code.includes('purge')) return 'delete';
    if (code.includes('publish') || code.includes('status')) return 'publish';
    if (code.includes('login') || code.includes('auth')) return 'auth';
    if (code.includes('system') || code.includes('backup')) return 'system';
    return 'update';
  };

  const activityLogs: ActivityLog[] = recentLogs.map((log) => ({
    id: String(log.id),
    username: log.actor_label || (isEn ? 'System' : 'Hệ thống'),
    user_avatar: log.user_avatar ? String(log.user_avatar) : undefined,
    activity_type: mapActionType(log.action_code),
    description: log.entity_title ? `${log.action_code}: ${log.entity_title}` : log.action_code,
    created_time: formatDate(log.occurred_at),
  }));

  const weekLabels = isEn
    ? ['3 Weeks Ago', '2 Weeks Ago', 'Last Week', 'This Week']
    : ['3 tuần trước', '2 tuần trước', 'Tuần trước', 'Tuần này'];

  const weeklyContent: WeeklyContentStat[] = weeklyStats.map((stat, idx) => ({
    week_label: weekLabels[idx] || `W${idx + 1}`,
    news_count: stat.news_count ?? 0,
    product_count: stat.product_count ?? 0,
    event_count: stat.event_count ?? 0,
  }));

  const now = new Date();
  const generateTraffic = (days: number): TrafficStat[] => {
    const result: TrafficStat[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      result.push({
        date_label: `${day}/${month}`,
        visits_count: 0,
        page_views_count: 0,
      });
    }
    return result;
  };

  const result: CmsDashboardData = {
    kpi,
    contacts,
    productRegistrations,
    pendingContents,
    activityLogs,
    traffic7Days: generateTraffic(7),
    traffic30Days: generateTraffic(30),
    weeklyContent,
    health: healthSummary,
    popularContent,
    operationsTrend,
    totalViews: totalNewsViews,
    todayRequestsCount: leadsToday + contactsToday,
    operationsMetrics,
  };

  return result;
}

const getCachedCmsDashboardData = unstable_cache(
  async (locale: CmsLocale) => loadCmsDashboardData(locale),
  ['cms-dashboard-v3'],
  { revalidate: 30, tags: [CMS_DASHBOARD_CACHE_TAG] }
);

export async function getCmsDashboardData(locale: CmsLocale = 'vi'): Promise<CmsDashboardData> {
  const cached = dashboardCache.get(locale);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }
  const result = await getCachedCmsDashboardData(locale);
  dashboardCache.set(locale, {
    data: result,
    expiresAt: Date.now() + DASHBOARD_CACHE_TTL_MS,
  });
  return result;
}

function computeMetricDelta(current: number, previous: number): DashboardMetricDelta {
  if (previous === 0) {
    if (current === 0) {
      return { current, previous, percentChange: 0, trend: 'neutral', formattedChange: '0%' };
    }
    return { current, previous, percentChange: 100, trend: 'up', formattedChange: '+100%' };
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(pct * 10) / 10;
  return {
    current,
    previous,
    percentChange: rounded,
    trend: rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'neutral',
    formattedChange: rounded > 0 ? `+${rounded}%` : `${rounded}%`,
  };
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function getVietnamYmd(date: Date): { year: number; month: number; day: number } {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function makeVietnamDayStart(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0) - VN_OFFSET_MS);
}

function makeVietnamDayEnd(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999) - VN_OFFSET_MS);
}

function shiftVietnamDay(
  year: number,
  month: number,
  day: number,
  deltaDays: number
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function formatDisplayDate(d: Date): string {
  const ymd = getVietnamYmd(d);
  const day = String(ymd.day).padStart(2, '0');
  const month = String(ymd.month).padStart(2, '0');
  return `${day}/${month}/${ymd.year}`;
}

export interface DashboardFilterOptions {
  filterType: DashboardTimeFilterType;
  fromDate?: string;
  toDate?: string;
  locale?: CmsLocale;
  dbLatencyMs?: number;
}

export async function getDashboardOperationsMetrics(options: DashboardFilterOptions): Promise<DashboardOperationsMetrics> {
  const sql = getPostgresClient();
  const filterType = options.filterType || '7d';
  const locale = options.locale || 'vi';
  const isEn = locale === 'en';

  const pTable = 'cic_products';
  const nTable = 'cic_news';
  const eTable = 'cic_event';
  const cTable = 'cic_contact';
  const nTitleCol = isEn ? `COALESCE(NULLIF(btrim(title_en), ''), title)` : 'title';
  const nAliasCol = isEn ? `COALESCE(NULLIF(btrim(alias_en), ''), alias)` : 'alias';

  const now = new Date();
  const todayVn = getVietnamYmd(now);
  let startTime: Date;
  let endTime: Date;
  let prevStartTime: Date;
  let prevEndTime: Date;
  let filterLabel = '';

  if (filterType === 'today') {
    startTime = makeVietnamDayStart(todayVn.year, todayVn.month, todayVn.day);
    endTime = makeVietnamDayEnd(todayVn.year, todayVn.month, todayVn.day);
    const prevYmd = shiftVietnamDay(todayVn.year, todayVn.month, todayVn.day, -1);
    prevStartTime = makeVietnamDayStart(prevYmd.year, prevYmd.month, prevYmd.day);
    prevEndTime = makeVietnamDayEnd(prevYmd.year, prevYmd.month, prevYmd.day);
    filterLabel = isEn ? 'Today' : 'Hôm nay';
  } else if (filterType === '30d') {
    endTime = makeVietnamDayEnd(todayVn.year, todayVn.month, todayVn.day);
    const startYmd = shiftVietnamDay(todayVn.year, todayVn.month, todayVn.day, -29);
    startTime = makeVietnamDayStart(startYmd.year, startYmd.month, startYmd.day);
    prevEndTime = new Date(startTime.getTime() - 1);
    const prevStartYmd = shiftVietnamDay(startYmd.year, startYmd.month, startYmd.day, -30);
    prevStartTime = makeVietnamDayStart(prevStartYmd.year, prevStartYmd.month, prevStartYmd.day);
    filterLabel = isEn ? 'Past 30 Days' : '30 ngày qua';
  } else if (filterType === 'month') {
    startTime = makeVietnamDayStart(todayVn.year, todayVn.month, 1);
    endTime = makeVietnamDayEnd(todayVn.year, todayVn.month, todayVn.day);
    const prevMonthRef = new Date(Date.UTC(todayVn.year, todayVn.month - 2, 1));
    const prevYear = prevMonthRef.getUTCFullYear();
    const prevMonth = prevMonthRef.getUTCMonth() + 1;
    const maxDayInPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
    prevStartTime = makeVietnamDayStart(prevYear, prevMonth, 1);
    prevEndTime = makeVietnamDayEnd(prevYear, prevMonth, Math.min(todayVn.day, maxDayInPrevMonth));
    filterLabel = isEn ? 'This Month' : 'Tháng này';
  } else if (filterType === 'custom' && options.fromDate && options.toDate) {
    const [sy, sm, sd] = options.fromDate.split('-').map(Number);
    const [ey, em, ed] = options.toDate.split('-').map(Number);
    startTime = makeVietnamDayStart(sy, sm, sd);
    endTime = makeVietnamDayEnd(ey, em, ed);
    if (startTime.getTime() > endTime.getTime()) {
      const temp = startTime;
      startTime = endTime;
      endTime = temp;
    }
    const durationMs = Math.max(24 * 60 * 60 * 1000, endTime.getTime() - startTime.getTime() + 1);
    prevEndTime = new Date(startTime.getTime() - 1);
    prevStartTime = new Date(prevEndTime.getTime() - durationMs + 1);
    filterLabel = isEn ? 'Custom Range' : 'Tùy chọn';
  } else {
    // 7d default (exact 7 calendar days ending today in Vietnam timezone)
    endTime = makeVietnamDayEnd(todayVn.year, todayVn.month, todayVn.day);
    const startYmd = shiftVietnamDay(todayVn.year, todayVn.month, todayVn.day, -6);
    startTime = makeVietnamDayStart(startYmd.year, startYmd.month, startYmd.day);
    prevEndTime = new Date(startTime.getTime() - 1);
    const prevStartYmd = shiftVietnamDay(startYmd.year, startYmd.month, startYmd.day, -7);
    prevStartTime = makeVietnamDayStart(prevStartYmd.year, prevStartYmd.month, prevStartYmd.day);
    filterLabel = isEn ? 'Past 7 Days' : '7 ngày qua';
  }

  const startIso = startTime.toISOString();
  const endIso = endTime.toISOString();
  const prevStartIso = prevStartTime.toISOString();
  const prevEndIso = prevEndTime.toISOString();

  const isTodayFilter = filterType === 'today';

  const [metricsRows, seriesRows, popCumulativeRows, popInPeriodRows, topViewedPagesRows] = await Promise.all([
    sql.unsafe<[{
      cur_quotes: number;
      prev_quotes: number;
      cur_contacts: number;
      prev_contacts: number;
      cur_news: number;
      prev_news: number;
      cur_prods: number;
      prev_prods: number;
      cur_events: number;
      prev_events: number;
      cur_activities: number;
      prev_activities: number;
      cur_page_views: number;
      prev_page_views: number;
      cur_unique_visitors: number;
      cumulative_hits: string | null;
      cur_unproc_quotes: number;
      prev_unproc_quotes: number;
      cur_unproc_contacts: number;
      prev_unproc_contacts: number;
      total_unproc_quotes: number;
      total_unproc_contacts: number;
      prod_missing_img: number;
      prod_missing_seo: number;
      news_missing_seo: number;
    }]>(`
      SELECT
        (SELECT count(*)::int FROM cic_product_contact WHERE created_time >= '${startIso}' AND created_time <= '${endIso}') AS cur_quotes,
        (SELECT count(*)::int FROM cic_product_contact WHERE created_time >= '${prevStartIso}' AND created_time <= '${prevEndIso}') AS prev_quotes,
        (SELECT count(*)::int FROM ${cTable} WHERE created_time >= '${startIso}' AND created_time <= '${endIso}') AS cur_contacts,
        (SELECT count(*)::int FROM ${cTable} WHERE created_time >= '${prevStartIso}' AND created_time <= '${prevEndIso}') AS prev_contacts,

        (SELECT count(*)::int FROM ${nTable} WHERE published = true AND created_time >= '${startIso}' AND created_time <= '${endIso}') AS cur_news,
        (SELECT count(*)::int FROM ${nTable} WHERE published = true AND created_time >= '${prevStartIso}' AND created_time <= '${prevEndIso}') AS prev_news,
        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND created_time >= '${startIso}' AND created_time <= '${endIso}') AS cur_prods,
        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND created_time >= '${prevStartIso}' AND created_time <= '${prevEndIso}') AS prev_prods,
        (SELECT count(*)::int FROM ${eTable} WHERE published = true AND created_time >= '${startIso}' AND created_time <= '${endIso}') AS cur_events,
        (SELECT count(*)::int FROM ${eTable} WHERE published = true AND created_time >= '${prevStartIso}' AND created_time <= '${prevEndIso}') AS prev_events,

        (SELECT count(*)::int FROM cic_activity_logs WHERE occurred_at >= '${startIso}' AND occurred_at <= '${endIso}') AS cur_activities,
        (SELECT count(*)::int FROM cic_activity_logs WHERE occurred_at >= '${prevStartIso}' AND occurred_at <= '${prevEndIso}') AS prev_activities,
        COALESCE((SELECT sum(views)::int FROM cic_page_views_hourly WHERE view_hour >= '${startIso}'::timestamptz AND view_hour <= '${endIso}'::timestamptz), 0) AS cur_page_views,
        COALESCE((SELECT sum(views)::int FROM cic_page_views_hourly WHERE view_hour >= '${prevStartIso}'::timestamptz AND view_hour <= '${prevEndIso}'::timestamptz), 0) AS prev_page_views,
        COALESCE((SELECT count(DISTINCT visitor_hash)::int FROM cic_daily_visitors WHERE view_date >= ('${startIso}'::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND view_date <= ('${endIso}'::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date), 0) AS cur_unique_visitors,
        (SELECT sum(hits)::bigint FROM ${nTable} WHERE published = true) AS cumulative_hits,

        (SELECT count(*)::int FROM cic_product_contact pc WHERE ${openProductContactWhereSql('pc')} AND pc.created_time >= '${startIso}' AND pc.created_time <= '${endIso}') AS cur_unproc_quotes,
        (SELECT count(*)::int FROM cic_product_contact pc WHERE ${openProductContactWhereSql('pc')} AND pc.created_time >= '${prevStartIso}' AND pc.created_time <= '${prevEndIso}') AS prev_unproc_quotes,
        (SELECT count(*)::int FROM ${cTable} c WHERE ${openContactWhereSql('c')} AND c.created_time >= '${startIso}' AND c.created_time <= '${endIso}') AS cur_unproc_contacts,
        (SELECT count(*)::int FROM ${cTable} c WHERE ${openContactWhereSql('c')} AND c.created_time >= '${prevStartIso}' AND c.created_time <= '${prevEndIso}') AS prev_unproc_contacts,

        (SELECT count(*)::int FROM cic_product_contact pc WHERE ${openProductContactWhereSql('pc')}) AS total_unproc_quotes,
        (SELECT count(*)::int FROM ${cTable} c WHERE ${openContactWhereSql('c')}) AS total_unproc_contacts,

        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND (image IS NULL OR btrim(image)='')) AS prod_missing_img,
        (SELECT count(*)::int FROM ${pTable} WHERE published = true AND (seo_title IS NULL OR btrim(seo_title)='' OR seo_description IS NULL OR btrim(seo_description)='')) AS prod_missing_seo,
        (SELECT count(*)::int FROM ${nTable} WHERE published = true AND (seo_title IS NULL OR btrim(seo_title)='' OR seo_description IS NULL OR btrim(seo_description)='')) AS news_missing_seo
    `),

    isTodayFilter
      ? sql.unsafe<Array<{
          date_label: string;
          requests_count: number;
          content_updates_count: number;
          traffic_count: number;
        }>>(`
          SELECT 
            to_char(s.slot AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') as date_label,
            ((SELECT count(*)::int FROM cic_product_contact pc WHERE pc.created_time >= s.slot AND pc.created_time < s.slot + interval '4 hours') +
             (SELECT count(*)::int FROM ${cTable} c WHERE c.created_time >= s.slot AND c.created_time < s.slot + interval '4 hours')) as requests_count,
            ((SELECT count(*)::int FROM ${nTable} n WHERE n.created_time >= s.slot AND n.created_time < s.slot + interval '4 hours') +
             (SELECT count(*)::int FROM ${pTable} p WHERE p.created_time >= s.slot AND p.created_time < s.slot + interval '4 hours') +
             (SELECT count(*)::int FROM ${eTable} e WHERE e.created_time >= s.slot AND e.created_time < s.slot + interval '4 hours')) as content_updates_count,
            COALESCE((SELECT sum(pv.views)::int FROM cic_page_views_hourly pv WHERE pv.view_hour >= s.slot AND pv.view_hour < s.slot + interval '4 hours'), 0) as traffic_count
          FROM (
            SELECT '${startIso}'::timestamptz + (i * interval '4 hours') as slot
            FROM generate_series(0, 5) as i
          ) s
          ORDER BY s.slot ASC
        `)
      : sql.unsafe<Array<{
          date_label: string;
          requests_count: number;
          content_updates_count: number;
          traffic_count: number;
        }>>(`
          WITH bounds AS (
            SELECT
              ('${startIso}'::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS start_day,
              LEAST(
                ('${endIso}'::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
                (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
              ) AS end_day
          ),
          days AS (
            SELECT gs::date AS day
            FROM bounds b,
                 generate_series(
                   GREATEST(b.start_day, b.end_day - 60),
                   b.end_day,
                   interval '1 day'
                 ) AS gs
            WHERE b.start_day <= b.end_day
          ),
          req_daily AS (
            SELECT day, count(*)::int AS cnt FROM (
              SELECT (created_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
              FROM cic_product_contact
              WHERE created_time >= '${startIso}' AND created_time <= '${endIso}'
              UNION ALL
              SELECT (created_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
              FROM ${cTable}
              WHERE created_time >= '${startIso}' AND created_time <= '${endIso}'
            ) r
            GROUP BY day
          ),
          content_daily AS (
            SELECT day, count(*)::int AS cnt FROM (
              SELECT (created_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
              FROM ${nTable}
              WHERE created_time >= '${startIso}' AND created_time <= '${endIso}'
              UNION ALL
              SELECT (created_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
              FROM ${pTable}
              WHERE created_time >= '${startIso}' AND created_time <= '${endIso}'
              UNION ALL
              SELECT (created_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
              FROM ${eTable}
              WHERE created_time >= '${startIso}' AND created_time <= '${endIso}'
            ) c
            GROUP BY day
          ),
          traffic_daily AS (
            SELECT (view_hour AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, sum(views)::int AS cnt
            FROM cic_page_views_hourly
            WHERE view_hour >= '${startIso}'::timestamptz AND view_hour <= '${endIso}'::timestamptz
            GROUP BY day
          )
          SELECT
            to_char(d.day, 'DD/MM') AS date_label,
            COALESCE(r.cnt, 0) AS requests_count,
            COALESCE(c.cnt, 0) AS content_updates_count,
            COALESCE(t.cnt, 0) AS traffic_count
          FROM days d
          LEFT JOIN req_daily r ON r.day = d.day
          LEFT JOIN content_daily c ON c.day = d.day
          LEFT JOIN traffic_daily t ON t.day = d.day
          ORDER BY d.day ASC
        `),

    // 3. Popular news cumulative (Top 5)
    sql.unsafe<Array<{
      id: number;
      title: string;
      hits: number | null;
      alias: string;
    }>>(`
      SELECT id, ${nTitleCol} as title, coalesce(hits, 0)::int as hits, ${nAliasCol} as alias
      FROM ${nTable}
      WHERE published = true
      ORDER BY hits DESC NULLS LAST
      LIMIT 5
    `),

    // 4. Popular news in period (Top 5)
    sql.unsafe<Array<{
      id: number;
      title: string;
      hits: number | null;
      alias: string;
    }>>(`
      SELECT id, ${nTitleCol} as title, coalesce(hits, 0)::int as hits, ${nAliasCol} as alias
      FROM ${nTable}
      WHERE published = true AND created_time >= '${startIso}' AND created_time <= '${endIso}'
      ORDER BY hits DESC NULLS LAST
      LIMIT 5
    `),

    // 5. Top viewed public pages in period (First-Party Analytics)
    sql.unsafe<Array<{
      path: string;
      views: number;
    }>>(`
      SELECT path, sum(views)::int AS views
      FROM cic_page_views_hourly
      WHERE view_hour >= '${startIso}'::timestamptz AND view_hour <= '${endIso}'::timestamptz
      GROUP BY path
      ORDER BY views DESC, path ASC
      LIMIT 12
    `),
  ]);

  const m = metricsRows[0] || ({} as any);

  const curRequests = (m.cur_quotes ?? 0) + (m.cur_contacts ?? 0);
  const prevRequests = (m.prev_quotes ?? 0) + (m.prev_contacts ?? 0);
  const curContent = (m.cur_news ?? 0) + (m.cur_prods ?? 0) + (m.cur_events ?? 0);
  const prevContent = (m.prev_news ?? 0) + (m.prev_prods ?? 0) + (m.prev_events ?? 0);
  const curActivities = m.cur_activities ?? 0;
  const curPageViews = m.cur_page_views ?? 0;
  const prevPageViews = m.prev_page_views ?? 0;
  const curUniqueVisitors = m.cur_unique_visitors ?? 0;
  const cumulativeHits = Number(m.cumulative_hits ?? 0);

  const totalBacklog = (m.total_unproc_quotes ?? 0) + (m.total_unproc_contacts ?? 0);
  const curPeriodUnproc = (m.cur_unproc_quotes ?? 0) + (m.cur_unproc_contacts ?? 0);
  const prevPeriodUnproc = (m.prev_unproc_quotes ?? 0) + (m.prev_unproc_contacts ?? 0);

  const customerRequestsDelta = computeMetricDelta(curRequests, prevRequests);
  const publishedContentDelta = computeMetricDelta(curContent, prevContent);
  const trafficDelta = computeMetricDelta(curPageViews, prevPageViews);
  const unprocessedDelta = computeMetricDelta(curPeriodUnproc, prevPeriodUnproc);

  // Deterministic Operational Insight generation from real DB metrics
  let reqInsight = '';
  if (curRequests > 0 && prevRequests > 0) {
    if (customerRequestsDelta.percentChange! > 0) {
      reqInsight = isEn
        ? `Customer inquiries increased by ${customerRequestsDelta.percentChange}% vs previous period`
        : `Yêu cầu khách hàng tăng ${customerRequestsDelta.percentChange}% so với kỳ trước`;
    } else if (customerRequestsDelta.percentChange! < 0) {
      reqInsight = isEn
        ? `Customer inquiries decreased by ${Math.abs(customerRequestsDelta.percentChange!)}% vs previous period`
        : `Yêu cầu khách hàng giảm ${Math.abs(customerRequestsDelta.percentChange!)}% so với kỳ trước`;
    } else {
      reqInsight = isEn
        ? `Customer inquiries remained steady (${curRequests} inquiries)`
        : `Yêu cầu khách hàng duy trì ổn định (${curRequests} yêu cầu)`;
    }
  } else if (curRequests > 0) {
    reqInsight = isEn
      ? `Recorded ${curRequests} new customer inquiries in this period`
      : `Ghi nhận ${curRequests} yêu cầu khách hàng mới trong kỳ`;
  } else {
    reqInsight = isEn
      ? 'No new customer inquiries in this period'
      : 'Chưa có yêu cầu khách hàng mới trong kỳ';
  }

  const slaInsight = totalBacklog > 0
    ? (isEn ? `${totalBacklog} inquiries pending response` : `${totalBacklog} yêu cầu chờ xử lý`)
    : (isEn ? 'All customer inquiries resolved' : 'Toàn bộ yêu cầu khách hàng đã được phản hồi');

  let healthInsight = '';
  const prodMissingImg = m.prod_missing_img ?? 0;
  const prodMissingSeo = m.prod_missing_seo ?? 0;
  const newsMissingSeo = m.news_missing_seo ?? 0;

  if (prodMissingImg > 0) {
    healthInsight = isEn ? `${prodMissingImg} products missing cover image` : `${prodMissingImg} sản phẩm chưa có ảnh`;
  } else if (prodMissingSeo > 0) {
    healthInsight = isEn ? `${prodMissingSeo} products missing SEO tags` : `${prodMissingSeo} sản phẩm thiếu thông tin SEO`;
  } else if (newsMissingSeo > 0) {
    healthInsight = isEn ? `${newsMissingSeo} articles pending SEO review` : `${newsMissingSeo} bài viết chưa tối ưu SEO`;
  } else {
    healthInsight = isEn ? 'Operational response optimal' : 'Hệ thống vận hành tối ưu';
  }

  const operationalInsight = `${reqInsight} · ${slaInsight} · ${healthInsight}.`;

  return {
    timeFilter: {
      type: filterType,
      label: filterLabel,
      fromDate: formatDisplayDate(startTime),
      toDate: formatDisplayDate(endTime),
      prevFromDate: formatDisplayDate(prevStartTime),
      prevToDate: formatDisplayDate(prevEndTime),
    },
    traffic: {
      ...trafficDelta,
      uniqueVisitors: curUniqueVisitors,
      cumulativeHits,
      activityInteractions: curActivities,
      note: isEn
        ? 'First-party public page views (bots, 404s, CMS & previews excluded).'
        : 'Lượt xem trang công khai nội bộ (đã lọc bot, 404, CMS và xem trước).',
      topViewedPages: topViewedPagesRows.map((row) => ({
        path: row.path,
        views: Number(row.views ?? 0),
      })),
    },
    customerRequests: {
      ...customerRequestsDelta,
      breakdown: {
        productQuotes: { current: m.cur_quotes ?? 0, previous: m.prev_quotes ?? 0 },
        contacts: { current: m.cur_contacts ?? 0, previous: m.prev_contacts ?? 0 },
      },
    },
    publishedContent: {
      ...publishedContentDelta,
      breakdown: {
        news: { current: m.cur_news ?? 0, previous: m.prev_news ?? 0 },
        products: { current: m.cur_prods ?? 0, previous: m.prev_prods ?? 0 },
        events: { current: m.cur_events ?? 0, previous: m.prev_events ?? 0 },
      },
    },
    unprocessedBacklog: {
      ...unprocessedDelta,
      totalBacklog,
      currentPeriodUnprocessed: curPeriodUnproc,
      unprocessedQuotes: m.total_unproc_quotes ?? 0,
      unprocessedContacts: m.total_unproc_contacts ?? 0,
    },
    trendSeries: seriesRows.map((r) => ({
      date: r.date_label,
      requests: Number(r.requests_count ?? 0),
      contentUpdates: Number(r.content_updates_count ?? 0),
      traffic: Number(r.traffic_count ?? 0),
    })),
    popularContentCumulative: popCumulativeRows.map((n) => ({
      id: String(n.id),
      title: n.title,
      views: n.hits ?? 0,
      alias: n.alias,
      contentType: 'news' as const,
    })),
    popularContentInPeriod: popInPeriodRows.map((n) => ({
      id: String(n.id),
      title: n.title,
      views: n.hits ?? 0,
      alias: n.alias,
      contentType: 'news' as const,
    })),
    operationalInsight,
  };
}
