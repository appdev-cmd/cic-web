import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type {
  FunctionSeoRecord,
  SeoFacetLevel,
  RedirectRule,
  SeoHealthMetrics,
  SeoWarningItem,
  SeoTemplateEntry,
} from '../types';
import { matchActiveRedirect } from './redirectCache';

interface ConfigModuleRow {
  id: number;
  module: string | null;
  view: string | null;
  task: string | null;
  title: string | null;
  title_en: string | null;
  value_seo_title: string | null;
  value_seo_keyword: string | null;
  value_seo_description: string | null;
  canonical_path: string | null;
  facet_templates: Record<string, SeoTemplateEntry> | null;
  value_seo_title_en: string | null;
  value_seo_keyword_en: string | null;
  value_seo_description_en: string | null;
  canonical_path_en: string | null;
  facet_templates_en: Record<string, SeoTemplateEntry> | null;
  seo_indexable: boolean | null;
  ordering: string | null;
  updated_at: Date | null;
}

interface RedirectRow {
  id: number;
  source_path: string;
  target_path: string;
  status_code: number;
  source: string;
  is_active: boolean;
  hit_count: number;
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

function parseTemplateMap(raw: unknown): Record<string, SeoTemplateEntry> {
  let obj = raw;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const result: Record<string, SeoTemplateEntry> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const item = v as Record<string, unknown>;
    result[k] = {
      titleTemplate: typeof item.titleTemplate === 'string' ? item.titleTemplate : undefined,
      keywordsTemplate: typeof item.keywordsTemplate === 'string' ? item.keywordsTemplate : undefined,
      descriptionTemplate: typeof item.descriptionTemplate === 'string' ? item.descriptionTemplate : undefined,
    };
  }
  return result;
}

function resolveCanonicalRoute(module: string, view: string, locale: 'vi' | 'en') {
  const prefix = locale === 'en' ? '/en' : '';
  const isEn = locale === 'en';
  const key = `${module}:${view}`;
  switch (key) {
    case 'home:home':
      return {
        path: prefix || '/',
        canonical: prefix || '/',
        label: isEn ? 'Home' : 'Trang chủ',
        intent: isEn ? 'Main portal and CIC technology ecosystem overview' : 'Cổng thông tin tổng quan và hệ sinh thái giải pháp CIC',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/static-pages',
      };
    case 'products:home':
      return {
        path: `${prefix}/products`,
        canonical: `${prefix}/products`,
        label: isEn ? 'Products Hub' : 'Trang chủ sản phẩm',
        intent: isEn ? 'Catalog of engineering software, hardware, and solutions' : 'Danh mục sản phẩm phần mềm, thiết bị và giải pháp công nghệ',
        categoryCmsHref: '/cms/product-settings/categories',
        detailCmsHref: '/cms/products',
      };
    case 'products:cat':
      return {
        path: `${prefix}/products`,
        canonical: `${prefix}/products`,
        label: isEn ? 'Product Categories' : 'Danh mục sản phẩm',
        intent: isEn ? 'Product taxonomy and specialty classification' : 'Trang duyệt cây phân loại sản phẩm và chuyên ngành',
        categoryCmsHref: '/cms/product-settings/categories',
        detailCmsHref: '/cms/product-settings/categories',
      };
    case 'products:product':
      return {
        path: `${prefix}/products/[slug]`,
        canonical: `${prefix}/products/[slug]`,
        label: isEn ? 'Product Detail' : 'Chi tiết sản phẩm',
        intent: isEn ? 'Technical specifications and license inquiry pages' : 'Trang thông tin kỹ thuật, thông số và đăng ký bản quyền sản phẩm',
        categoryCmsHref: '/cms/product-settings/categories',
        detailCmsHref: '/cms/products',
      };
    case 'products:search':
      return {
        path: `${prefix}/search`,
        canonical: `${prefix}/search`,
        label: isEn ? 'Site Search' : 'Tìm kiếm sản phẩm',
        intent: isEn ? 'Search results and technical specification filters' : 'Trang kết quả tìm kiếm và bộ lọc thông số kỹ thuật',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/function-seo',
      };
    case 'news:home':
      return {
        path: `${prefix}/news`,
        canonical: `${prefix}/news`,
        label: isEn ? 'News Hub' : 'Trang chủ tin tức',
        intent: isEn ? 'Technology news, events, and press releases center' : 'Trung tâm tin tức công nghệ, sự kiện và thông cáo báo chí',
        categoryCmsHref: '/cms/news/categories',
        detailCmsHref: '/cms/news',
      };
    case 'news:cat':
      return {
        path: `${prefix}/news`,
        canonical: `${prefix}/news`,
        label: isEn ? 'News Categories' : 'Danh mục tin tức',
        intent: isEn ? 'Articles grouped by topic and industry sector' : 'Trang chuyên mục bài viết theo chủ đề và lĩnh vực',
        categoryCmsHref: '/cms/news/categories',
        detailCmsHref: '/cms/news/categories',
      };
    case 'news:news':
      return {
        path: `${prefix}/news/[slug]`,
        canonical: `${prefix}/news/[slug]`,
        label: isEn ? 'News Article Detail' : 'Chi tiết tin tức',
        intent: isEn ? 'In-depth articles and technical insights' : 'Trang hiển thị bài viết, bài phân tích chuyên sâu',
        categoryCmsHref: '/cms/news/categories',
        detailCmsHref: '/cms/news',
      };
    case 'services:home':
      return {
        path: `${prefix}/services`,
        canonical: `${prefix}/services`,
        label: isEn ? 'Services' : 'Dịch vụ',
        intent: isEn ? 'Consulting, technology transfer, and training services' : 'Dịch vụ tư vấn giải pháp, đào tạo chuyển giao công nghệ và hỗ trợ kỹ thuật',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/services',
      };
    case 'projects:home':
      return {
        path: `${prefix}/projects`,
        canonical: `${prefix}/projects`,
        label: isEn ? 'Projects' : 'Dự án',
        intent: isEn ? 'Featured engineering case studies and deployments' : 'Danh mục công trình, dự án triển khai tiêu biểu của CIC',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/projects',
      };
    case 'events:home':
      return {
        path: `${prefix}/events`,
        canonical: `${prefix}/events`,
        label: isEn ? 'Events' : 'Sự kiện',
        intent: isEn ? 'Workshops, BIM seminars, and technology conferences' : 'Hội thảo chuyên đề kỹ thuật, đào tạo và sự kiện công nghệ',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/events',
      };
    case 'contact:contact':
      return {
        path: `${prefix}/contact`,
        canonical: `${prefix}/contact`,
        label: isEn ? 'Contact' : 'Liên hệ',
        intent: isEn ? 'Headquarters, branches, and consultation request form' : 'Trang thông tin văn phòng, chi nhánh và biểu mẫu liên hệ',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/settings',
      };
    case 'contents:cat':
      return {
        path: isEn ? '/en/about' : '/gioi-thieu',
        canonical: isEn ? '/en/about' : '/gioi-thieu',
        label: isEn ? 'About & Company Pages' : 'Giới thiệu & Trang doanh nghiệp',
        intent: isEn ? 'Company profile, governance, and core capabilities' : 'Trang hồ sơ năng lực và cơ cấu tổ chức doanh nghiệp',
        categoryCmsHref: '/cms/static-pages',
        detailCmsHref: '/cms/static-pages',
      };
    case 'contents:content':
      return {
        path: `${prefix}/[slug]`,
        canonical: `${prefix}/[slug]`,
        label: isEn ? 'Static & Policy Pages' : 'Trang tĩnh & Chính sách',
        intent: isEn ? 'Terms of use, privacy policy, and legal pages' : 'Trang điều khoản, quy chế sử dụng và chính sách bảo mật',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/static-pages',
      };
    default:
      return {
        path: `${prefix}/${module}`,
        canonical: `${prefix}/${module}`,
        label: module,
        intent: isEn ? 'System module page' : 'Trang chức năng hệ thống',
        categoryCmsHref: undefined,
        detailCmsHref: '/cms/function-seo',
      };
  }
}

function getProductFacets(
  locale: 'vi' | 'en',
  savedTemplates: Record<string, SeoTemplateEntry>,
): SeoFacetLevel[] {
  const isEn = locale === 'en';
  const defaults: SeoFacetLevel[] = [
    {
      id: 'prod_cat',
      number: 'F1',
      title: isEn ? 'Product Categories' : 'Danh mục sản phẩm',
      facetType: 'category',
      pattern: isEn ? '/en/products?category=[category]' : '/products?category=[category]',
      owner: isEn ? 'Product Catalog Team' : 'Quản trị Danh mục sản phẩm',
      status: 'available',
      href: '/cms/product-settings/categories',
      description: isEn ? 'SEO template for product category archives' : 'Mẫu SEO áp dụng cho các trang lưu trữ và phân loại danh mục sản phẩm',
      titleTemplate: isEn ? '{Category Name} Solutions | CIC' : '{Tên danh mục} | Giải pháp phần mềm CIC',
      keywordsTemplate: isEn ? '{Category Name}, software license, CIC' : '{Tên danh mục}, bản quyền phần mềm, CIC Vietnam',
      descriptionTemplate: isEn
        ? 'Discover official {Category Name} software and hardware solutions at CIC.'
        : 'Khám phá và tư vấn các giải pháp {Tên danh mục} chính hãng tại CIC Vietnam.',
    },
    {
      id: 'prod_brand',
      number: 'F2',
      title: isEn ? 'Brands & Manufacturers' : 'Hãng sản xuất',
      facetType: 'brand',
      pattern: isEn ? '/en/products?brand=[brand]' : '/products?brand=[brand]',
      owner: isEn ? 'Vendor & Partner Team' : 'Quản trị Hãng sản xuất',
      status: 'available',
      href: '/cms/product-settings/brands',
      description: isEn ? 'SEO template for brand pages' : 'Mẫu SEO áp dụng cho các trang thương hiệu và nhà phát triển đối tác',
      titleTemplate: isEn ? '{Brand Name} Software & Licenses | CIC' : 'Phần mềm {Tên hãng} chính hãng | CIC',
      keywordsTemplate: isEn ? '{Brand Name}, authorized distributor, CIC' : '{Tên hãng}, đại lý phân phối, bản quyền chính hãng',
      descriptionTemplate: isEn
        ? 'CIC is an official authorized partner of {Brand Name} in Vietnam.'
        : 'CIC là đại diện phân phối chính thức của {Tên hãng} tại Việt Nam, hỗ trợ kỹ thuật 24/7.',
    },
    {
      id: 'prod_app',
      number: 'F3',
      title: isEn ? 'Application Fields' : 'Lĩnh vực ứng dụng',
      facetType: 'application',
      pattern: isEn ? '/en/products?application=[app]' : '/products?application=[app]',
      owner: isEn ? 'Technical Advisory Team' : 'Quản trị Lĩnh vực ứng dụng',
      status: 'available',
      href: '/cms/product-settings/applications',
      description: isEn ? 'SEO template for industry application segments' : 'Mẫu SEO phân loại theo chuyên ngành và mục tiêu ứng dụng',
      titleTemplate: isEn ? 'Solutions for {Application Field} | CIC' : 'Giải pháp cho {Lĩnh vực ứng dụng} | CIC',
      keywordsTemplate: isEn ? '{Application Field}, engineering solutions, BIM' : '{Lĩnh vực ứng dụng}, giải pháp số, mô hình hóa',
      descriptionTemplate: isEn
        ? 'High-end specialized solutions for {Application Field}.'
        : 'Hệ sinh thái công nghệ hàng đầu phục vụ chuyên sâu cho {Lĩnh vực ứng dụng}.',
    },
    {
      id: 'prod_type',
      number: 'F4',
      title: isEn ? 'Product Types' : 'Loại sản phẩm',
      facetType: 'product_type',
      pattern: isEn ? '/en/products?type=[type]' : '/products?type=[type]',
      owner: isEn ? 'Licensing Team' : 'Quản trị Loại sản phẩm',
      status: 'available',
      href: '/cms/product-settings/product-types',
      description: isEn ? 'SEO template for license forms' : 'Mẫu SEO phân chia theo loại hình bản quyền hoặc thiết bị phần cứng',
      titleTemplate: isEn ? '{Product Type} - Licensing & Hardware | CIC' : '{Loại sản phẩm} - Bản quyền & Phần cứng | CIC',
      keywordsTemplate: isEn ? '{Product Type}, commercial license, CIC' : '{Loại sản phẩm}, mua bản quyền, giấy phép',
      descriptionTemplate: isEn
        ? 'Official {Product Type} options provided by CIC.'
        : 'Cung cấp các gói {Loại sản phẩm} theo tiêu chuẩn chính hãng từ nhà sản xuất.',
    },
  ];

  return defaults.map((facet) => {
    const saved = savedTemplates[facet.id];
    if (!saved) return facet;
    return {
      ...facet,
      titleTemplate: saved.titleTemplate ?? facet.titleTemplate,
      keywordsTemplate: saved.keywordsTemplate ?? facet.keywordsTemplate,
      descriptionTemplate: saved.descriptionTemplate ?? facet.descriptionTemplate,
    };
  });
}

function buildSavedTemplateLevels(
  mod: string,
  view: string,
  label: string,
  meta: ReturnType<typeof resolveCanonicalRoute>,
  savedTemplates: Record<string, SeoTemplateEntry>,
  locale: 'vi' | 'en',
): SeoFacetLevel[] | undefined {
  const levels: SeoFacetLevel[] = [];
  if (mod === 'products' && view === 'home') {
    levels.push(...getProductFacets(locale, savedTemplates));
  }

  const savedCat = savedTemplates.category;
  if (savedCat) {
    levels.push({
      id: 'category',
      number: '2',
      title: locale === 'en' ? `${label} Category` : `Danh mục ${label}`,
      facetType: 'category',
      pattern: meta.path,
      owner: locale === 'en' ? 'Editorial Team' : 'Ban Biên Tập',
      status: 'available',
      href: meta.categoryCmsHref ?? meta.detailCmsHref,
      description: `Mẫu SEO trang danh mục ${label}`,
      titleTemplate: savedCat.titleTemplate,
      keywordsTemplate: savedCat.keywordsTemplate,
      descriptionTemplate: savedCat.descriptionTemplate,
    });
  }

  const savedDetail = savedTemplates.detail;
  if (savedDetail) {
    levels.push({
      id: 'detail',
      number: mod === 'products' ? '2' : '3',
      title: locale === 'en' ? `${label} Detail` : `Trang chi tiết ${label}`,
      facetType: 'custom',
      pattern: meta.canonical,
      owner: locale === 'en' ? 'Administrator' : 'Quản trị viên',
      status: 'available',
      href: meta.detailCmsHref,
      description: `Mẫu SEO mặc định cho trang chi tiết ${label}`,
      titleTemplate: savedDetail.titleTemplate,
      keywordsTemplate: savedDetail.keywordsTemplate,
      descriptionTemplate: savedDetail.descriptionTemplate,
    });
  }

  return levels.length > 0 ? levels : undefined;
}

export async function getFunctionSeoData(locale: 'vi' | 'en'): Promise<FunctionSeoRecord[]> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const rows = await sql<ConfigModuleRow[]>`
    SELECT id, module, view, task, title, title_en,
           value_seo_title, value_seo_keyword, value_seo_description, canonical_path, facet_templates,
           value_seo_title_en, value_seo_keyword_en, value_seo_description_en, canonical_path_en, facet_templates_en,
           seo_indexable, ordering, updated_at
    FROM cic_config_modules
    ORDER BY COALESCE(NULLIF(regexp_replace(ordering, '[^0-9]', '', 'g'), '')::int, 9999), id ASC
  `;

  return rows.map((r) => {
    const mod = String(r.module ?? '');
    const v = String(r.view ?? '');
    const meta = resolveCanonicalRoute(mod, v, locale);
    const savedTemplates = parseTemplateMap(isEn ? r.facet_templates_en : r.facet_templates);

    const rawTitle = isEn ? r.value_seo_title_en : r.value_seo_title;
    const rawKeywords = isEn ? r.value_seo_keyword_en : r.value_seo_keyword;
    const rawDescription = isEn ? r.value_seo_description_en : r.value_seo_description;
    const rawCanonical = isEn ? r.canonical_path_en : r.canonical_path;
    const label = isEn
      ? (r.title_en?.trim() && r.title_en.trim() !== r.title?.trim() ? r.title_en.trim() : meta.label)
      : (r.title?.trim() || meta.label);

    const title = String(rawTitle ?? '');
    const description = String(rawDescription ?? '');
    const facetLevels = buildSavedTemplateLevels(mod, v, label, meta, savedTemplates, locale);

    return {
      id: String(r.id),
      routeKey: `${mod}_${v}`,
      path: meta.path,
      module: mod,
      view: v,
      label,
      intent: meta.intent,
      title,
      keywords: String(rawKeywords ?? ''),
      description,
      canonicalPath: rawCanonical?.trim() || meta.canonical,
      indexable: r.seo_indexable !== false,
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      categoryPath: meta.categoryCmsHref,
      categoryPattern:
        mod === 'products'
          ? isEn
            ? '/en/products?category=[category]'
            : '/products?category=[category]'
          : mod === 'news'
            ? isEn
              ? '/en/news?category=[category]'
              : '/news?category=[category]'
            : undefined,
      categoryOwner: isEn ? 'Editorial Team' : 'Ban Biên Tập',
      categoryStatus: 'available' as const,
      detailPath: meta.detailCmsHref,
      detailPattern: meta.canonical,
      detailOwner: isEn ? 'Administrator' : 'Quản trị viên',
      detailStatus: title && description ? ('available' as const) : ('missing' as const),
      facetLevels,
    };
  });
}

export async function getRedirects(): Promise<RedirectRule[]> {
  const sql = getPostgresClient();
  const rows = await sql<RedirectRow[]>`
    SELECT id, source_path, target_path, status_code, source, is_active, hit_count, note, created_at, updated_at
    FROM cic_redirects
    ORDER BY id DESC
  `;

  return rows.map((r) => ({
    id: r.id,
    from: r.source_path,
    to: r.target_path,
    type: r.status_code === 302 ? '302' : '301',
    source: r.source,
    active: r.is_active,
    hitCount: r.hit_count,
    note: r.note,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
  }));
}

export async function getSeoHealthMetrics(locale: 'vi' | 'en'): Promise<SeoHealthMetrics> {
  const records = await getFunctionSeoData(locale);
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [
    [newsStats],
    [prodStats],
    [pageStats],
    [serviceStats],
    [projectStats],
    [eventStats],
  ] = await Promise.all([
    isEn
      ? sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title_en), '') IS NULL OR NULLIF(btrim(seo_description_en), '') IS NULL
                 )::int AS missing_seo
          FROM cic_news WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
        `
      : sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title), '') IS NULL OR NULLIF(btrim(seo_description), '') IS NULL
                 )::int AS missing_seo
          FROM cic_news WHERE published = true
        `,
    isEn
      ? sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title_en), '') IS NULL OR NULLIF(btrim(seo_description_en), '') IS NULL
                 )::int AS missing_seo
          FROM cic_products WHERE published = true AND NULLIF(btrim(name_en), '') IS NOT NULL
        `
      : sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title), '') IS NULL OR NULLIF(btrim(seo_description), '') IS NULL
                 )::int AS missing_seo
          FROM cic_products WHERE published = true
        `,
    sql<{ total: number }[]>`
      SELECT count(*)::int AS total
      FROM cic_content_pages
      WHERE published_revision_id IS NOT NULL
        AND workspace = ${isEn ? 'en' : 'vi'}
    `,
    isEn
      ? sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title_en), '') IS NULL OR NULLIF(btrim(seo_description_en), '') IS NULL
                 )::int AS missing_seo
          FROM cic_services WHERE published::int = 1 AND NULLIF(btrim(title_en), '') IS NOT NULL
        `
      : sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title), '') IS NULL OR NULLIF(btrim(seo_description), '') IS NULL
                 )::int AS missing_seo
          FROM cic_services WHERE published::int = 1
        `,
    isEn
      ? sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title_en), '') IS NULL OR NULLIF(btrim(seo_description_en), '') IS NULL
                 )::int AS missing_seo
          FROM cic_projects WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
        `
      : sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title), '') IS NULL OR NULLIF(btrim(seo_description), '') IS NULL
                 )::int AS missing_seo
          FROM cic_projects WHERE published = true
        `,
    isEn
      ? sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title_en), '') IS NULL OR NULLIF(btrim(seo_description_en), '') IS NULL
                 )::int AS missing_seo
          FROM cic_event WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
        `
      : sql<{ total: number; missing_seo: number }[]>`
          SELECT count(*)::int AS total,
                 count(*) FILTER (
                   WHERE NULLIF(btrim(seo_title), '') IS NULL OR NULLIF(btrim(seo_description), '') IS NULL
                 )::int AS missing_seo
          FROM cic_event WHERE published = true
        `,
  ]);

  const totalPages =
    records.length +
    (newsStats?.total ?? 0) +
    (prodStats?.total ?? 0) +
    (pageStats?.total ?? 0) +
    (serviceStats?.total ?? 0) +
    (projectStats?.total ?? 0) +
    (eventStats?.total ?? 0);

  const contentMissingSeoCount =
    (newsStats?.missing_seo ?? 0) +
    (prodStats?.missing_seo ?? 0) +
    (serviceStats?.missing_seo ?? 0) +
    (projectStats?.missing_seo ?? 0) +
    (eventStats?.missing_seo ?? 0);

  const missingDescriptionCount = records.filter((r) => !r.description.trim()).length;
  const missingTitleCount = records.filter((r) => !r.title.trim()).length;
  const noindexCount = records.filter((r) => !r.indexable).length;
  const missingOwnerCount = records.filter((r) => r.detailStatus === 'missing').length;

  const warnings: SeoWarningItem[] = [];

  for (const r of records) {
    const issues: string[] = [];
    if (!r.title.trim()) issues.push('Chưa cấu hình Tiêu đề SEO (Title)');
    if (!r.description.trim()) issues.push('Thiếu thẻ mô tả Meta Description');
    if (!r.indexable) issues.push('Đang tắt lập chỉ mục Google (noindex)');

    if (issues.length > 0) {
      warnings.push({
        id: r.id,
        path: r.path,
        label: r.label,
        severity: !r.indexable || !r.title.trim() ? 'high' : 'medium',
        issues,
        editUrl: r.detailPath,
      });
    }
  }

  return {
    totalPages,
    missingDescriptionCount,
    missingTitleCount,
    noindexCount,
    missingOwnerCount,
    contentMissingSeoCount,
    warnings,
  };
}

export async function resolveRedirect(pathname: string): Promise<{ targetPath: string; statusCode: number } | null> {
  const match = await matchActiveRedirect(pathname);
  if (!match) return null;
  return {
    targetPath: match.targetPath,
    statusCode: match.statusCode,
  };
}

export interface ResolvedFunctionSeoMetadata {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalPath?: string;
  indexable: boolean;
  facetTemplates: Record<string, SeoTemplateEntry>;
}

export async function getFunctionSeoMetadata(
  moduleKey: string,
  viewKey: string,
  locale: 'vi' | 'en' = 'vi',
): Promise<ResolvedFunctionSeoMetadata | null> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [row] = await sql<ConfigModuleRow[]>`
    SELECT value_seo_title, value_seo_keyword, value_seo_description, canonical_path, facet_templates,
           value_seo_title_en, value_seo_keyword_en, value_seo_description_en, canonical_path_en, facet_templates_en,
           seo_indexable
    FROM cic_config_modules
    WHERE module = ${moduleKey} AND (view = ${viewKey} OR view IS NULL)
    ORDER BY (view = ${viewKey}) DESC
    LIMIT 1
  `;

  if (!row) return null;

  const rawTitle = isEn ? row.value_seo_title_en : row.value_seo_title;
  const rawDescription = isEn ? row.value_seo_description_en : row.value_seo_description;
  const rawKeywords = isEn ? row.value_seo_keyword_en : row.value_seo_keyword;
  const rawCanonical = isEn ? row.canonical_path_en : row.canonical_path;
  const rawTemplates = isEn ? row.facet_templates_en : row.facet_templates;

  return {
    title: rawTitle?.trim() || undefined,
    description: rawDescription?.trim() || undefined,
    keywords: rawKeywords?.trim() || undefined,
    canonicalPath: rawCanonical?.trim() || undefined,
    indexable: row.seo_indexable !== false,
    facetTemplates: parseTemplateMap(rawTemplates),
  };
}

export async function getFunctionSeoIndexabilityMap(): Promise<Map<string, boolean>> {
  const sql = getPostgresClient();
  const rows = await sql<{ module: string | null; view: string | null; seo_indexable: boolean | null }[]>`
    SELECT module, view, seo_indexable
    FROM cic_config_modules
  `;
  const map = new Map<string, boolean>();
  for (const r of rows) {
    if (!r.module) continue;
    const key = `${r.module}:${r.view ?? ''}`;
    map.set(key, r.seo_indexable !== false);
  }
  return map;
}

function isModuleRouteIndexable(map: Map<string, boolean>, moduleKey: string, viewKey: string): boolean {
  const exact = map.get(`${moduleKey}:${viewKey}`);
  if (exact !== undefined) return exact;
  return true;
}

export interface SitemapUrlEntry {
  url: string;
  lastModified?: Date;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  alternates?: {
    languages?: Record<string, string>;
  };
}

const EXCLUDED_STATIC_SITEMAP_PATHS = new Set([
  '/about',
  '/lien-he',
  '/en/gioi-thieu',
  '/en/lien-he',
  '/about/organization',
  '/about/capacity-experience',
  '/search',
  '/en/search',
  '/products/categories',
  '/en/products/categories',
  '/news/categories',
  '/en/news/categories',
]);

function buildPairAlternates(base: string, viPath: string, enPath?: string | null): SitemapUrlEntry['alternates'] | undefined {
  const viUrl = viPath === '/' ? base : `${base}${viPath}`;
  if (!enPath) return undefined;
  const enUrl = `${base}${enPath}`;
  return {
    languages: {
      'vi-VN': viUrl,
      'en-US': enUrl,
      'x-default': viUrl,
    },
  };
}

interface CoreSitemapPair {
  moduleKey: string;
  viewKey: string;
  vi: string;
  en?: string;
  changeFrequency: SitemapUrlEntry['changeFrequency'];
  viPriority: number;
  enPriority: number;
}

const CORE_SITEMAP_PAIRS: CoreSitemapPair[] = [
  { moduleKey: 'home', viewKey: 'home', vi: '/', en: '/en', changeFrequency: 'daily', viPriority: 1.0, enPriority: 0.9 },
  { moduleKey: 'contents', viewKey: 'cat', vi: '/gioi-thieu', en: '/en/about', changeFrequency: 'monthly', viPriority: 0.8, enPriority: 0.7 },
  { moduleKey: 'contents', viewKey: 'cat', vi: '/gioi-thieu/co-cau-to-chuc', changeFrequency: 'monthly', viPriority: 0.7, enPriority: 0.6 },
  { moduleKey: 'contents', viewKey: 'cat', vi: '/gioi-thieu/nang-luc-kinh-nghiem', changeFrequency: 'monthly', viPriority: 0.7, enPriority: 0.6 },
  { moduleKey: 'products', viewKey: 'home', vi: '/products', en: '/en/products', changeFrequency: 'daily', viPriority: 0.9, enPriority: 0.8 },
  { moduleKey: 'services', viewKey: 'home', vi: '/services', en: '/en/services', changeFrequency: 'weekly', viPriority: 0.8, enPriority: 0.7 },
  { moduleKey: 'projects', viewKey: 'home', vi: '/projects', en: '/en/projects', changeFrequency: 'weekly', viPriority: 0.8, enPriority: 0.7 },
  { moduleKey: 'news', viewKey: 'home', vi: '/news', en: '/en/news', changeFrequency: 'daily', viPriority: 0.8, enPriority: 0.7 },
  { moduleKey: 'events', viewKey: 'home', vi: '/events', en: '/en/events', changeFrequency: 'weekly', viPriority: 0.8, enPriority: 0.7 },
  { moduleKey: 'contact', viewKey: 'contact', vi: '/contact', en: '/en/contact', changeFrequency: 'monthly', viPriority: 0.7, enPriority: 0.6 },
  { moduleKey: 'contents', viewKey: 'content', vi: '/privacy', en: '/en/privacy', changeFrequency: 'yearly', viPriority: 0.4, enPriority: 0.4 },
  { moduleKey: 'contents', viewKey: 'content', vi: '/terms', en: '/en/terms', changeFrequency: 'yearly', viPriority: 0.4, enPriority: 0.4 },
];

export async function getPublicSitemapUrls(baseUrl: string): Promise<SitemapUrlEntry[]> {
  const sql = getPostgresClient();
  const rawEntries: SitemapUrlEntry[] = [];
  const base = baseUrl.replace(/\/+$/, '');

  const [indexMap, pages, products, newsRows, services, projects, events] = await Promise.all([
    getFunctionSeoIndexabilityMap(),
    sql<{ slug: string; code: string; updated_at: Date }[]>`
      SELECT slug, code, updated_at
      FROM cic_content_pages
      WHERE published_revision_id IS NOT NULL
        AND slug IS NOT NULL AND slug != ''
        AND lower(btrim(code)) NOT LIKE '%test%'
        AND lower(btrim(slug, '/')) != 'test'
    `,
    sql<{
      alias: string;
      alias_en: string | null;
      has_en: boolean;
      edited_time: Date | null;
      created_time: Date | null;
    }[]>`
      SELECT alias,
             alias_en,
             (NULLIF(btrim(name_en), '') IS NOT NULL
              AND (NULLIF(btrim(summary_en), '') IS NOT NULL OR NULLIF(btrim(description_en), '') IS NOT NULL)) AS has_en,
             edited_time,
             created_time
      FROM cic_products
      WHERE published = true
        AND alias IS NOT NULL
        AND btrim(alias) != ''
        AND COALESCE(btrim(landing_page), '') !~* '^https?://'
    `,
    sql<{ alias: string; alias_en: string | null; title_en: string | null; updated_time: Date | null; created_time: Date | null }[]>`
      SELECT n.alias, n.alias_en, n.title_en, n.updated_time, n.created_time
      FROM cic_news n
      JOIN cic_news_categories c ON c.id = n.category_id AND c.published = true
      WHERE n.published = true
        AND (n.start_time IS NULL OR n.start_time <= NOW())
        AND n.alias IS NOT NULL
        AND btrim(n.alias) != ''
    `,
    sql<{ alias: string; alias_en: string | null; title_en: string | null; created_time: Date | null }[]>`
      SELECT alias, alias_en, title_en, created_time
      FROM cic_services
      WHERE published::int = 1 AND alias IS NOT NULL AND btrim(alias) != ''
    `,
    sql<{ alias: string; alias_en: string | null; title_en: string | null; created_time: Date | null }[]>`
      SELECT alias, alias_en, title_en, created_time
      FROM cic_projects
      WHERE published = true AND alias IS NOT NULL AND btrim(alias) != ''
    `,
    sql<{ alias: string; alias_en: string | null; title_en: string | null; updated_time: Date | null; created_time: Date | null }[]>`
      SELECT alias, alias_en, title_en, updated_time, created_time
      FROM cic_event
      WHERE published = true AND alias IS NOT NULL AND btrim(alias) != ''
    `,
  ]);

  // 1. Core Bilingual Hub Routes (respecting cic_config_modules.seo_indexable)
  for (const pair of CORE_SITEMAP_PAIRS) {
    if (!isModuleRouteIndexable(indexMap, pair.moduleKey, pair.viewKey)) {
      continue;
    }
    const alternates = buildPairAlternates(base, pair.vi, pair.en);
    rawEntries.push({
      url: pair.vi === '/' ? base : `${base}${pair.vi}`,
      changeFrequency: pair.changeFrequency,
      priority: pair.viPriority,
      ...(alternates ? { alternates } : {}),
    });
    if (pair.en) {
      rawEntries.push({
        url: `${base}${pair.en}`,
        changeFrequency: pair.changeFrequency,
        priority: pair.enPriority,
        ...(alternates ? { alternates } : {}),
      });
    }
  }

  // 2. Published Static Pages
  if (isModuleRouteIndexable(indexMap, 'contents', 'content')) {
    for (const p of pages) {
      if (p.code !== 'home') {
        const path = p.slug.startsWith('/') ? p.slug : `/${p.slug}`;
        if (EXCLUDED_STATIC_SITEMAP_PATHS.has(path)) continue;
        rawEntries.push({
          url: `${base}${path}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
    }
  }

  // 3. Published Products
  if (isModuleRouteIndexable(indexMap, 'products', 'product')) {
    for (const prod of products) {
      const lm = prod.edited_time ? new Date(prod.edited_time) : prod.created_time ? new Date(prod.created_time) : undefined;
      const viPath = `/products/${prod.alias}`;
      const enPath = prod.has_en ? `/en/products/${(prod.alias_en ?? '').trim() || prod.alias}` : null;
      const alternates = buildPairAlternates(base, viPath, enPath);

      rawEntries.push({
        url: `${base}${viPath}`,
        lastModified: lm,
        changeFrequency: 'weekly',
        priority: 0.8,
        ...(alternates ? { alternates } : {}),
      });
      if (enPath) {
        rawEntries.push({
          url: `${base}${enPath}`,
          lastModified: lm,
          changeFrequency: 'weekly',
          priority: 0.7,
          ...(alternates ? { alternates } : {}),
        });
      }
    }
  }

  // 4. Published News
  if (isModuleRouteIndexable(indexMap, 'news', 'news')) {
    for (const n of newsRows) {
      const lm = n.updated_time ? new Date(n.updated_time) : n.created_time ? new Date(n.created_time) : undefined;
      const viPath = `/news/${n.alias}`;
      const enPath = (n.title_en ?? '').trim() ? `/en/news/${(n.alias_en ?? '').trim() || n.alias}` : null;
      const alternates = buildPairAlternates(base, viPath, enPath);

      rawEntries.push({
        url: `${base}${viPath}`,
        lastModified: lm,
        changeFrequency: 'weekly',
        priority: 0.7,
        ...(alternates ? { alternates } : {}),
      });
      if (enPath) {
        rawEntries.push({
          url: `${base}${enPath}`,
          lastModified: lm,
          changeFrequency: 'weekly',
          priority: 0.6,
          ...(alternates ? { alternates } : {}),
        });
      }
    }
  }

  // 5. Published Services
  if (isModuleRouteIndexable(indexMap, 'services', 'home')) {
    for (const s of services) {
      const lm = s.created_time ? new Date(s.created_time) : undefined;
      const viPath = `/services/${s.alias}`;
      const enPath = (s.title_en ?? '').trim() ? `/en/services/${(s.alias_en ?? '').trim() || s.alias}` : null;
      const alternates = buildPairAlternates(base, viPath, enPath);

      rawEntries.push({
        url: `${base}${viPath}`,
        lastModified: lm,
        changeFrequency: 'weekly',
        priority: 0.7,
        ...(alternates ? { alternates } : {}),
      });
      if (enPath) {
        rawEntries.push({
          url: `${base}${enPath}`,
          lastModified: lm,
          changeFrequency: 'weekly',
          priority: 0.6,
          ...(alternates ? { alternates } : {}),
        });
      }
    }
  }

  // 6. Published Projects
  if (isModuleRouteIndexable(indexMap, 'projects', 'home')) {
    for (const proj of projects) {
      const lm = proj.created_time ? new Date(proj.created_time) : undefined;
      const viPath = `/projects/${proj.alias}`;
      const enPath = (proj.title_en ?? '').trim() ? `/en/projects/${(proj.alias_en ?? '').trim() || proj.alias}` : null;
      const alternates = buildPairAlternates(base, viPath, enPath);

      rawEntries.push({
        url: `${base}${viPath}`,
        lastModified: lm,
        changeFrequency: 'monthly',
        priority: 0.6,
        ...(alternates ? { alternates } : {}),
      });
      if (enPath) {
        rawEntries.push({
          url: `${base}${enPath}`,
          lastModified: lm,
          changeFrequency: 'monthly',
          priority: 0.5,
          ...(alternates ? { alternates } : {}),
        });
      }
    }
  }

  // 7. Published Events
  if (isModuleRouteIndexable(indexMap, 'events', 'home')) {
    for (const ev of events) {
      const lm = ev.updated_time ? new Date(ev.updated_time) : ev.created_time ? new Date(ev.created_time) : undefined;
      const viPath = `/events/${ev.alias}`;
      const enPath = (ev.title_en ?? '').trim() ? `/en/events/${(ev.alias_en ?? '').trim() || ev.alias}` : null;
      const alternates = buildPairAlternates(base, viPath, enPath);

      rawEntries.push({
        url: `${base}${viPath}`,
        lastModified: lm,
        changeFrequency: 'weekly',
        priority: 0.6,
        ...(alternates ? { alternates } : {}),
      });
      if (enPath) {
        rawEntries.push({
          url: `${base}${enPath}`,
          lastModified: lm,
          changeFrequency: 'weekly',
          priority: 0.5,
          ...(alternates ? { alternates } : {}),
        });
      }
    }
  }

  const seen = new Set<string>();
  const deduplicated: SitemapUrlEntry[] = [];
  for (const entry of rawEntries) {
    if (!seen.has(entry.url)) {
      seen.add(entry.url);
      deduplicated.push(entry);
    }
  }

  return deduplicated;
}

/**
 * Lightweight count of public sitemap URLs matching cic_config_modules.seo_indexable rules.
 */
export async function getPublicSitemapUrlCount(): Promise<number> {
  const sql = getPostgresClient();
  const [indexMap, countsRow] = await Promise.all([
    getFunctionSeoIndexabilityMap(),
    sql<[{
      pages: number;
      products: number;
      news: number;
      services: number;
      projects: number;
      events: number;
    }]>`
      SELECT
        (
          SELECT count(*)::int FROM cic_content_pages
          WHERE published_revision_id IS NOT NULL
            AND slug IS NOT NULL AND slug != ''
            AND code != 'home'
            AND lower(btrim(code)) NOT LIKE '%test%'
            AND lower(btrim(slug, '/')) != 'test'
        ) AS pages,
        (
          SELECT (
            count(*)
            + count(*) FILTER (
                WHERE NULLIF(btrim(name_en), '') IS NOT NULL
                  AND (NULLIF(btrim(summary_en), '') IS NOT NULL OR NULLIF(btrim(description_en), '') IS NOT NULL)
              )
          )::int
          FROM cic_products
          WHERE published = true AND alias IS NOT NULL AND btrim(alias) != ''
        ) AS products,
        (
          SELECT (
            count(*)
            + count(*) FILTER (WHERE NULLIF(btrim(n.title_en), '') IS NOT NULL)
          )::int
          FROM cic_news n
          JOIN cic_news_categories c ON c.id = n.category_id AND c.published = true
          WHERE n.published = true
            AND (n.start_time IS NULL OR n.start_time <= NOW())
            AND n.alias IS NOT NULL AND btrim(n.alias) != ''
        ) AS news,
        (
          SELECT (count(*) + count(*) FILTER (WHERE NULLIF(btrim(title_en), '') IS NOT NULL))::int
          FROM cic_services
          WHERE published::int = 1 AND alias IS NOT NULL AND btrim(alias) != ''
        ) AS services,
        (
          SELECT (count(*) + count(*) FILTER (WHERE NULLIF(btrim(title_en), '') IS NOT NULL))::int
          FROM cic_projects
          WHERE published = true AND alias IS NOT NULL AND btrim(alias) != ''
        ) AS projects,
        (
          SELECT (count(*) + count(*) FILTER (WHERE NULLIF(btrim(title_en), '') IS NOT NULL))::int
          FROM cic_event
          WHERE published = true AND alias IS NOT NULL AND btrim(alias) != ''
        ) AS events
    `,
  ]);

  let coreCount = 0;
  for (const pair of CORE_SITEMAP_PAIRS) {
    if (!isModuleRouteIndexable(indexMap, pair.moduleKey, pair.viewKey)) continue;
    coreCount += 1;
    if (pair.en) coreCount += 1;
  }

  const row = countsRow[0];
  let total = coreCount;
  if (isModuleRouteIndexable(indexMap, 'contents', 'content')) total += Number(row?.pages ?? 0);
  if (isModuleRouteIndexable(indexMap, 'products', 'product')) total += Number(row?.products ?? 0);
  if (isModuleRouteIndexable(indexMap, 'news', 'news')) total += Number(row?.news ?? 0);
  if (isModuleRouteIndexable(indexMap, 'services', 'home')) total += Number(row?.services ?? 0);
  if (isModuleRouteIndexable(indexMap, 'projects', 'home')) total += Number(row?.projects ?? 0);
  if (isModuleRouteIndexable(indexMap, 'events', 'home')) total += Number(row?.events ?? 0);

  return total;
}
