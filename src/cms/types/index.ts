/**
 * CIC CMS Database Schema & TypeScript Interfaces
 * Match 100% database snake_case field names according to specification
 */

export interface CmsUser {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: 'superadmin' | 'admin' | 'editor' | 'viewer';
  user_avatar?: string;
  status: 'active' | 'inactive';
  last_login_time?: string;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string;
  subject: string;
  content: string;
  status: 'unread' | 'processing' | 'completed';
  created_time: string;
}

export interface ProductRegistration {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  product_id: string;
  product_name: string;
  company_name: string;
  status: 'pending' | 'contacted' | 'quoted' | 'closed';
  created_time: string;
}

export interface PendingContent {
  id: string;
  title: string;
  content_type: 'product' | 'news' | 'static_page';
  author_name: string;
  status: 'draft' | 'pending' | 'published';
  created_time: string;
}

export interface ActivityLog {
  id: string;
  username: string;
  user_avatar?: string;
  activity_type: 'create' | 'update' | 'delete' | 'publish' | 'system' | 'auth';
  description: string;
  created_time: string;
}

export interface KpiStats {
  published_products: number;
  published_news: number;
  static_pages: number;
  upcoming_events: number;
  unprocessed_contacts: number;
  unprocessed_registrations: number;
}

export interface TrafficStat {
  date_label: string;
  visits_count: number;
  page_views_count: number;
}

export interface WeeklyContentStat {
  week_label: string;
  news_count: number;
  product_count: number;
  event_count: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  type: 'contact' | 'registration' | 'system' | 'backup';
  unread: boolean;
  created_time: string;
}

export interface CmsMenuItem {
  id: string;
  title: string;
  iconName: string;
  path?: string;
  badgeCount?: number;
  badgeVariant?: 'danger' | 'warning' | 'info';
  children?: {
    id: string;
    title: string;
    path: string;
    badgeCount?: number;
  }[];
}

export interface CmsMenuGroup {
  id: string;
  groupTitle: string;
  items: CmsMenuItem[];
}

export interface WebsiteHealthCheckItem {
  id: string;
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  status: 'pass' | 'attention' | 'critical';
  count?: number;
  actionLabel?: string;
  actionPath?: string;
}

export interface WebsiteHealthSummary {
  score: number;
  status: 'HEALTHY' | 'ATTENTION' | 'CRITICAL' | 'UNKNOWN';
  passedCount: number;
  attentionCount: number;
  criticalCount: number;
  dbLatencyMs: number;
  items: WebsiteHealthCheckItem[];
}

export interface PopularContentItem {
  id: string;
  title: string;
  views: number;
  alias: string;
  contentType: 'news' | 'product';
}

export interface OperationsTrendItem {
  date_label: string;
  requests_count: number;
  content_updates_count: number;
  traffic_count?: number;
}

export type DashboardTimeFilterType = 'today' | '7d' | '30d' | 'month' | 'custom';

export interface DashboardMetricDelta {
  current: number;
  previous: number;
  percentChange: number | null;
  trend: 'up' | 'down' | 'neutral';
  formattedChange: string;
}

export interface DashboardOperationsMetrics {
  timeFilter: {
    type: DashboardTimeFilterType;
    label: string;
    fromDate: string;
    toDate: string;
    prevFromDate: string;
    prevToDate: string;
  };
  traffic: DashboardMetricDelta & {
    uniqueVisitors?: number;
    cumulativeHits: number;
    activityInteractions: number;
    note: string;
    topViewedPages?: Array<{
      path: string;
      views: number;
    }>;
  };
  customerRequests: DashboardMetricDelta & {
    breakdown: {
      productQuotes: { current: number; previous: number };
      contacts: { current: number; previous: number };
    };
  };
  publishedContent: DashboardMetricDelta & {
    breakdown: {
      news: { current: number; previous: number };
      products: { current: number; previous: number };
      events: { current: number; previous: number };
    };
  };
  unprocessedBacklog: DashboardMetricDelta & {
    totalBacklog: number;
    currentPeriodUnprocessed: number;
    unprocessedQuotes?: number;
    unprocessedContacts?: number;
  };
  trendSeries: Array<{
    date: string;
    requests: number;
    contentUpdates: number;
    traffic: number;
  }>;
  popularContentInPeriod?: PopularContentItem[];
  popularContentCumulative?: PopularContentItem[];
  operationalInsight: string;
}

