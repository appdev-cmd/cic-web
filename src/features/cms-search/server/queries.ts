import 'server-only';
import { getDatabaseClient } from '@/server/db/foundation';
import { getPostgresClient } from '@/server/db/postgres';
import type { CmsQuickSearchResult, CmsSearchRecord } from '../types';

const text = (value: unknown) => (typeof value === 'string' ? value : '');
type DbRow = Record<string, unknown>;
const status = (published: unknown) =>
  published === true || published === 1
    ? { statusText: 'Đã xuất bản', statusColor: 'emerald' as const }
    : { statusText: 'Bản nháp', statusColor: 'slate' as const };

export async function searchCmsQuickJump(
  query: string,
  locale: 'vi' | 'en' = 'vi',
  allowedModules: string[] | null = null,
  limitPerType: number = 5
): Promise<CmsQuickSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const sql = getPostgresClient();
  const searchPattern = `%${trimmed}%`;
  const isEn = locale === 'en';
  const canAccess = (module: string) => allowedModules === null || allowedModules.includes(module);

  const results: CmsQuickSearchResult[] = [];
  const promises: Promise<void>[] = [];

  // 1. Products
  if (canAccess('products')) {
    promises.push(
      sql
        .unsafe(
          `SELECT id,
                  ${isEn ? `COALESCE(NULLIF(btrim(name_en), ''), name)` : 'name'} AS name,
                  ${isEn ? `COALESCE(NULLIF(btrim(alias_en), ''), alias)` : 'alias'} AS alias,
                  published
           FROM cic_products
           WHERE (name ILIKE $1 OR COALESCE(name_en, '') ILIKE $1 OR alias ILIKE $1 OR COALESCE(alias_en, '') ILIKE $1)
           LIMIT $2`,
          [searchPattern, limitPerType]
        )
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `product_${r.id}`,
              title: String(r.name || `#${r.id}`),
              subtitle: r.alias ? `/${r.alias}` : undefined,
              module: 'products',
              moduleLabel: 'Sản phẩm',
              statusText: r.published === true || r.published === 1 ? 'Đã xuất bản' : 'Bản nháp',
              statusColor: r.published === true || r.published === 1 ? 'emerald' : 'slate',
              path: `/cms/products`,
              actionType: 'edit',
            });
          }
        })
        .catch(() => {})
    );
  }

  // 2. News
  if (canAccess('news')) {
    promises.push(
      sql
        .unsafe(
          `SELECT id,
                  ${isEn ? `COALESCE(NULLIF(btrim(title_en), ''), title)` : 'title'} AS title,
                  ${isEn ? `COALESCE(NULLIF(btrim(alias_en), ''), alias)` : 'alias'} AS alias,
                  published
           FROM cic_news
           WHERE (title ILIKE $1 OR COALESCE(title_en, '') ILIKE $1 OR alias ILIKE $1 OR COALESCE(alias_en, '') ILIKE $1)
           LIMIT $2`,
          [searchPattern, limitPerType]
        )
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `news_${r.id}`,
              title: String(r.title || `#${r.id}`),
              subtitle: r.alias ? `/${r.alias}` : undefined,
              module: 'news',
              moduleLabel: 'Tin tức & Bài viết',
              statusText: r.published === true || r.published === 1 ? 'Đã xuất bản' : 'Bản nháp',
              statusColor: r.published === true || r.published === 1 ? 'emerald' : 'slate',
              path: `/cms/news`,
              actionType: 'edit',
            });
          }
        })
        .catch(() => {})
    );
  }

  // 3. Services
  if (canAccess('services')) {
    promises.push(
      sql
        .unsafe(
          `SELECT id,
                  ${isEn ? `COALESCE(NULLIF(btrim(title_en), ''), title)` : 'title'} AS title,
                  ${isEn ? `COALESCE(NULLIF(btrim(alias_en), ''), alias)` : 'alias'} AS alias,
                  published
           FROM cic_services
           WHERE (title ILIKE $1 OR COALESCE(title_en, '') ILIKE $1 OR alias ILIKE $1 OR COALESCE(alias_en, '') ILIKE $1)
           LIMIT $2`,
          [searchPattern, limitPerType]
        )
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `service_${r.id}`,
              title: String(r.title || `#${r.id}`),
              subtitle: r.alias ? `/${r.alias}` : undefined,
              module: 'services',
              moduleLabel: 'Dịch vụ',
              statusText: r.published === true || r.published === 1 ? 'Đã xuất bản' : 'Bản nháp',
              statusColor: r.published === true || r.published === 1 ? 'emerald' : 'slate',
              path: `/cms/services`,
              actionType: 'edit',
            });
          }
        })
        .catch(() => {})
    );
  }

  // 4. Projects
  if (canAccess('projects')) {
    promises.push(
      sql
        .unsafe(
          `SELECT id,
                  ${isEn ? `COALESCE(NULLIF(btrim(title_en), ''), title)` : 'title'} AS title,
                  ${isEn ? `COALESCE(NULLIF(btrim(alias_en), ''), alias)` : 'alias'} AS alias,
                  customer_name,
                  published
           FROM cic_projects
           WHERE (title ILIKE $1 OR COALESCE(title_en, '') ILIKE $1 OR alias ILIKE $1 OR COALESCE(alias_en, '') ILIKE $1 OR customer_name ILIKE $1)
           LIMIT $2`,
          [searchPattern, limitPerType]
        )
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `project_${r.id}`,
              title: String(r.title || `#${r.id}`),
              subtitle: r.customer_name ? `Khách hàng: ${r.customer_name}` : r.alias ? `/${r.alias}` : undefined,
              module: 'projects',
              moduleLabel: 'Dự án tiêu biểu',
              statusText: r.published === true || r.published === 1 ? 'Đã xuất bản' : 'Bản nháp',
              statusColor: r.published === true || r.published === 1 ? 'emerald' : 'slate',
              path: `/cms/projects`,
              actionType: 'edit',
            });
          }
        })
        .catch(() => {})
    );
  }

  // 5. Contacts / Customer Requests
  if (canAccess('customer_requests') || canAccess('contacts')) {
    promises.push(
      sql`
        SELECT id, fullname, email, telephone, subject, published
        FROM cic_contact
        WHERE (fullname ILIKE ${searchPattern} OR email ILIKE ${searchPattern} OR telephone ILIKE ${searchPattern} OR subject ILIKE ${searchPattern})
        ORDER BY id DESC
        LIMIT ${limitPerType}
      `
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `contact_${r.id}`,
              title: String(r.subject || r.fullname || r.email || `#${r.id}`),
              subtitle: `${r.fullname || ''} · ${r.email || ''} · ${r.telephone || ''}`.replace(/^[\s·]+|[\s·]+$/g, ''),
              module: 'customer_requests',
              moduleLabel: 'Yêu cầu khách hàng & Leads',
              statusText: r.published ? 'Đã xử lý' : 'Chưa xử lý',
              statusColor: r.published ? 'emerald' : 'amber',
              path: `/cms/contact-requests`,
              actionType: 'view',
            });
          }
        })
        .catch(() => {})
    );
  }

  // 6. Content Pages
  if (canAccess('static_pages') || canAccess('pages')) {
    promises.push(
      sql`
        SELECT id, name, slug, workspace, published_revision_id
        FROM cic_content_pages
        WHERE (name ILIKE ${searchPattern} OR slug ILIKE ${searchPattern})
        LIMIT ${limitPerType}
      `
        .then((rows) => {
          for (const r of rows) {
            results.push({
              id: `page_${r.id}`,
              title: String(r.name || r.slug || `#${r.id}`),
              subtitle: `/${r.slug || ''}`,
              module: 'static_pages',
              moduleLabel: 'Trang nội dung',
              statusText: r.published_revision_id ? 'Đã xuất bản' : 'Bản nháp',
              statusColor: r.published_revision_id ? 'emerald' : 'slate',
              path: `/cms/static-pages`,
              actionType: 'edit',
            });
          }
        })
        .catch(() => {})
    );
  }

  await Promise.all(promises);
  return results;
}

export async function getCmsSearchRecords(
  includeUserRecords: boolean,
  allowedModules: string[] | null
): Promise<CmsSearchRecord[]> {
  const sql = getPostgresClient();
  const rows = await Promise.all([
    sql<DbRow[]>`SELECT id,code,name,name_en,alias,alias_en,summary,summary_en,published FROM cic_products LIMIT 150`,
    sql<DbRow[]>`SELECT id,title,title_en,alias,alias_en,summary,summary_en,category_name,tags,author,published FROM cic_news LIMIT 150`,
    sql<DbRow[]>`SELECT id,title,title_en,alias,alias_en,summary,summary_en,place,place_en,time_event,published FROM cic_event LIMIT 100`,
    sql<DbRow[]>`SELECT id,title,title_en,alias,alias_en,summary,summary_en,sector,sector_en,customer_name,location,location_en,technologies,published FROM cic_projects LIMIT 100`,
    sql<DbRow[]>`SELECT id,title,title_en,alias,alias_en,summary,summary_en,published FROM cic_services LIMIT 100`,
    sql<DbRow[]>`SELECT id,workspace,code,name,slug,page_type,published_revision_id FROM cic_content_pages LIMIT 100`,
    sql<DbRow[]>`SELECT id,email,fullname,telephone,subject,message,published,created_time,locale FROM cic_contact ORDER BY created_time DESC NULLS LAST LIMIT 100`,
    sql<DbRow[]>`SELECT id,filename,mime_type,workflow_status,created_at FROM cic_media_assets WHERE deleted_at IS NULL LIMIT 100`,
    sql<DbRow[]>`SELECT id,workspace,code,admin_name,display_text,description,status FROM cic_ctas WHERE deleted_at IS NULL LIMIT 50`,
    sql<DbRow[]>`SELECT id,workspace,code,admin_name,title,description,status FROM cic_forms WHERE deleted_at IS NULL LIMIT 50`,
    includeUserRecords
      ? sql<DbRow[]>`SELECT id,username,full_name,email,phone,account_status,summary FROM cic_users LIMIT 100`
      : Promise.resolve([] as DbRow[]),
  ]);
  const records: CmsSearchRecord[] = [];

  const addLocalizedContent = (
    items: DbRow[],
    locale: 'vi' | 'en',
    module: CmsSearchRecord['module'],
    label: string,
    path: string
  ) =>
    items.forEach((item) => {
      const isEn = locale === 'en';
      const rawTitle = isEn
        ? text(item.title_en) || text(item.name_en) || text(item.title) || text(item.name)
        : text(item.title) || text(item.name);
      const title = rawTitle || text(item.code) || `#${item.id}`;
      const alias = isEn ? text(item.alias_en) || text(item.alias) : text(item.alias);
      const summary = isEn ? text(item.summary_en) || text(item.summary) : text(item.summary);
      const location = isEn ? text(item.location_en) || text(item.location) : text(item.location);
      const place = isEn ? text(item.place_en) || text(item.place) : text(item.place);
      const sector = isEn ? text(item.sector_en) || text(item.sector) : text(item.sector);

      records.push({
        id: `${module}_${locale}_${item.id}`,
        title,
        subtitle: summary || alias,
        module,
        moduleLabel: label,
        category: text(item.category_name) || label,
        ...status(item.published),
        path,
        actionType: 'edit',
        locale,
        metadata: {
          code: text(item.code),
          slug: alias,
          author: text(item.author),
          company: text(item.customer_name),
          location,
          tags: Array.isArray(item.technologies) ? item.technologies : [],
        },
        keywords: [
          title,
          summary,
          alias,
          text(item.tags),
          sector,
          text(item.customer_name),
          location,
          place,
        ],
      });
    });

  addLocalizedContent(rows[0] as DbRow[], 'vi', 'products', 'Sản phẩm', '/cms/products');
  addLocalizedContent(rows[0] as DbRow[], 'en', 'products', 'Sản phẩm', '/cms/products');
  addLocalizedContent(rows[1] as DbRow[], 'vi', 'news', 'Tin tức & Bài viết', '/cms/news');
  addLocalizedContent(rows[1] as DbRow[], 'en', 'news', 'Tin tức & Bài viết', '/cms/news');
  addLocalizedContent(rows[2] as DbRow[], 'vi', 'events', 'Sự kiện & Hội thảo', '/cms/events');
  addLocalizedContent(rows[2] as DbRow[], 'en', 'events', 'Sự kiện & Hội thảo', '/cms/events');
  addLocalizedContent(rows[3] as DbRow[], 'vi', 'projects', 'Dự án tiêu biểu', '/cms/projects');
  addLocalizedContent(rows[3] as DbRow[], 'en', 'projects', 'Dự án tiêu biểu', '/cms/projects');
  addLocalizedContent(rows[4] as DbRow[], 'vi', 'services', 'Dịch vụ', '/cms/services');
  addLocalizedContent(rows[4] as DbRow[], 'en', 'services', 'Dịch vụ', '/cms/services');

  (rows[5] as DbRow[]).forEach((item) =>
    records.push({
      id: `page_${item.id}`,
      title: text(item.name) || text(item.code),
      subtitle: `/${text(item.slug)}`,
      module: 'static_pages',
      moduleLabel: 'Trang nội dung',
      category: text(item.page_type),
      statusText: item.published_revision_id ? 'Đã xuất bản' : 'Bản nháp',
      statusColor: item.published_revision_id ? 'emerald' : 'slate',
      path: '/cms/static-pages',
      actionType: 'edit',
      locale: item.workspace === 'en' ? 'en' : 'vi',
      metadata: { code: text(item.code), slug: text(item.slug) },
      keywords: [text(item.name), text(item.code), text(item.slug), text(item.page_type)],
    })
  );
  (rows[6] as DbRow[]).forEach((item) =>
    records.push({
      id: `contact_${item.id}`,
      title: text(item.subject) || text(item.fullname) || text(item.email),
      subtitle: `${text(item.fullname)} · ${text(item.email)} · ${text(item.telephone)}`,
      module: 'customer_requests',
      moduleLabel: 'Yêu cầu khách hàng & Leads',
      category: 'Liên hệ website',
      statusText: item.published ? 'Đã xử lý' : 'Chưa xử lý',
      statusColor: item.published ? 'emerald' : 'amber',
      path: '/cms/contact-requests',
      actionType: 'view',
      locale: item.locale === 'en' ? 'en' : 'vi',
      metadata: { email: text(item.email), phone: text(item.telephone), date: text(item.created_time) },
      keywords: [text(item.fullname), text(item.email), text(item.telephone), text(item.subject), text(item.message)],
    })
  );
  (rows[7] as DbRow[]).forEach((item) =>
    records.push({
      id: `media_${item.id}`,
      title: text(item.filename),
      subtitle: text(item.mime_type),
      module: 'media',
      moduleLabel: 'Thư viện Media',
      category: text(item.mime_type),
      statusText: text(item.workflow_status),
      statusColor: item.workflow_status === 'ready' ? 'emerald' : 'slate',
      path: '/cms/media',
      actionType: 'navigate',
      metadata: { date: text(item.created_at) },
      keywords: [text(item.filename), text(item.mime_type), text(item.workflow_status)],
    })
  );
  for (const [index, kind] of [
    [8, 'cta'],
    [9, 'form'],
  ] as const) {
    (rows[index] as DbRow[]).forEach((item) =>
      records.push({
        id: `${kind}_${item.id}`,
        title: text(item.admin_name) || text(item.title),
        subtitle: text(item.description) || text(item.display_text),
        module: 'forms_cta',
        moduleLabel: 'Biểu mẫu & CTA',
        category: kind === 'cta' ? 'CTA Block' : 'Biểu mẫu Web',
        statusText: item.status === 'active' ? 'Đang hoạt động' : 'Bản nháp',
        statusColor: item.status === 'active' ? 'emerald' : 'slate',
        path: kind === 'cta' ? '/cms/cta' : '/cms/forms',
        actionType: 'navigate',
        locale: item.workspace === 'en' ? 'en' : 'vi',
        metadata: { code: text(item.code) },
        keywords: [
          text(item.admin_name),
          text(item.title),
          text(item.display_text),
          text(item.description),
          text(item.code),
        ],
      })
    );
  }
  (rows[10] as DbRow[]).forEach((item) =>
    records.push({
      id: `user_${item.id}`,
      title: text(item.full_name) || text(item.username),
      subtitle: `${text(item.email)} · ${text(item.phone)}`,
      module: 'users_permissions',
      moduleLabel: 'Quản trị viên & Phân quyền',
      category: 'Tài khoản',
      statusText: text(item.account_status),
      statusColor: item.account_status === 'active' ? 'emerald' : 'rose',
      path: '/cms/users',
      actionType: 'navigate',
      metadata: { email: text(item.email), phone: text(item.phone) },
      keywords: [
        text(item.full_name),
        text(item.username),
        text(item.email),
        text(item.phone),
        text(item.summary),
      ],
      requiredRole: ['admin', 'superadmin'],
    })
  );
  if (allowedModules === null) return records;
  const permissionMap: Record<CmsSearchRecord['module'], string[]> = {
    products: ['products'],
    news: ['news'],
    customer_requests: ['customer_requests', 'contacts'],
    events: ['events'],
    projects: ['projects'],
    static_pages: ['static_pages', 'pages'],
    services: ['services'],
    forms_cta: ['forms', 'cta'],
    media: ['media'],
    users_permissions: ['users', 'permissions'],
  };
  return records.filter((record) =>
    permissionMap[record.module].some((module) => allowedModules.includes(module))
  );
}
