import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import {
  parseProjectPageConfig,
  PROJECT_LAYOUT_MODES,
  type ProjectLayoutMode,
} from '../domain/projectLayoutContract';
import type { ProjectListItemViewModel, ProjectDetailViewModel, ProjectRelationLink } from '../types';

function normalizeLayoutMode(value?: string | null): ProjectLayoutMode {
  return PROJECT_LAYOUT_MODES.includes(value as ProjectLayoutMode)
    ? (value as ProjectLayoutMode)
    : 'classic';
}

type ProjectRow = {
  id: number | string;
  title: string;
  alias: string;
  tagline: string | null;
  summary: string | null;
  content?: string | null;
  image: string | null;
  sector: string | null;
  solution: string | null;
  technologies: string[] | null;
  customer_name: string | null;
  location: string | null;
  start_year: number | null;
  end_year: number | null;
  is_ongoing: boolean;
  is_featured: boolean;
  ordering?: number;
  seo_title?: string | null;
  seo_keyword?: string | null;
  seo_description?: string | null;
  layout_mode?: string | null;
  layout_config?: string | null;
  layout_config_en?: string | null;
};

export function formatProjectPeriod(
  startYear: number | null,
  endYear: number | null,
  isOngoing: boolean,
  locale: 'vi' | 'en' = 'vi'
): string {
  if (!startYear) return '—';
  if (isOngoing) return locale === 'en' ? `${startYear} - Present` : `${startYear} - Hiện tại`;
  if (endYear && endYear !== startYear) return `${startYear} - ${endYear}`;
  return String(startYear);
}

export function mapProjectListItem(row: ProjectRow, locale: 'vi' | 'en' = 'vi'): ProjectListItemViewModel {
  return {
    id: String(row.id),
    title: row.title,
    slug: row.alias,
    tagline: row.tagline ?? null,
    summary: row.summary ?? null,
    image: row.image ?? null,
    sector: row.sector ?? null,
    solution: row.solution ?? null,
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    customerName: row.customer_name ?? null,
    location: row.location ?? null,
    startYear: row.start_year ?? null,
    endYear: row.end_year ?? null,
    isOngoing: Boolean(row.is_ongoing),
    isFeatured: Boolean(row.is_featured),
    timeDisplay: formatProjectPeriod(row.start_year, row.end_year, Boolean(row.is_ongoing), locale),
    layoutMode: normalizeLayoutMode(row.layout_mode),
  };
}

export async function listPublishedProjects(locale: 'vi' | 'en' = 'vi'): Promise<ProjectListItemViewModel[]> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const rows = isEn
    ? await sql<ProjectRow[]>`
        SELECT id,
               title_en AS title,
               COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
               NULLIF(btrim(tagline_en), '') AS tagline,
               NULLIF(btrim(summary_en), '') AS summary,
               image,
               NULLIF(btrim(sector_en), '') AS sector,
               NULLIF(btrim(solution_en), '') AS solution,
               technologies,
               customer_name,
               NULLIF(btrim(location_en), '') AS location,
               start_year, end_year, is_ongoing, is_featured, ordering, layout_mode
        FROM cic_projects
        WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
        ORDER BY CASE WHEN is_featured = true THEN 0 ELSE 1 END ASC,
                 CASE WHEN is_featured = true AND coalesce(ordering, 0) > 0 THEN ordering WHEN coalesce(ordering, 0) >= 100 THEN ordering ELSE 999999 END ASC,
                 coalesce(end_year, start_year, 0) DESC,
                 coalesce(updated_time, created_time) DESC NULLS LAST, id DESC
      `
    : await sql<ProjectRow[]>`
        SELECT id, title, alias, tagline, summary, image, sector, solution,
               technologies, customer_name, location, start_year, end_year, is_ongoing,
               is_featured, ordering, layout_mode
        FROM cic_projects
        WHERE published = true AND NULLIF(btrim(title), '') IS NOT NULL
        ORDER BY CASE WHEN is_featured = true THEN 0 ELSE 1 END ASC,
                 CASE WHEN is_featured = true AND coalesce(ordering, 0) > 0 THEN ordering WHEN coalesce(ordering, 0) >= 100 THEN ordering ELSE 999999 END ASC,
                 coalesce(end_year, start_year, 0) DESC,
                 coalesce(updated_time, created_time) DESC NULLS LAST, id DESC
      `;

  return rows.map((r) => mapProjectListItem(r, locale));
}

export async function getPublishedProjectBySlug(slug: string, locale: 'vi' | 'en' = 'vi'): Promise<ProjectDetailViewModel | null> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [row] = isEn
    ? await sql<ProjectRow[]>`
        SELECT id,
               title_en AS title,
               COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
               NULLIF(btrim(tagline_en), '') AS tagline,
               NULLIF(btrim(summary_en), '') AS summary,
               NULLIF(btrim(content_en), '') AS content,
               image,
               NULLIF(btrim(sector_en), '') AS sector,
               NULLIF(btrim(solution_en), '') AS solution,
               technologies,
               customer_name,
               NULLIF(btrim(location_en), '') AS location,
               start_year, end_year, is_ongoing, is_featured, ordering,
               layout_mode, layout_config, layout_config_en,
               COALESCE(NULLIF(btrim(seo_title_en), ''), title_en) AS seo_title,
               NULLIF(btrim(seo_keyword_en), '') AS seo_keyword,
               NULLIF(btrim(seo_description_en), '') AS seo_description
        FROM cic_projects
        WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL AND (lower(btrim(alias_en)) = lower(btrim(${slug})) OR lower(btrim(alias)) = lower(btrim(${slug})))
        LIMIT 1
      `
    : await sql<ProjectRow[]>`
        SELECT id, title, alias, tagline, summary, content, image, sector, solution,
               technologies, customer_name, location, start_year, end_year, is_ongoing,
               is_featured, ordering, layout_mode, layout_config, layout_config_en,
               seo_title, seo_keyword, seo_description
        FROM cic_projects
        WHERE published = true AND NULLIF(btrim(title), '') IS NOT NULL AND (lower(btrim(alias)) = lower(btrim(${slug})) OR lower(btrim(alias_en)) = lower(btrim(${slug})))
        LIMIT 1
      `;

  if (!row) return null;

  const projectId = Number(row.id);

  // Parallel fetch: related products & related services & related projects
  const [productRows, serviceRows, relatedProjectRows] = await Promise.all([
    isEn
      ? sql`
          SELECT p.id,
                 COALESCE(NULLIF(btrim(p.alias_en), ''), p.alias) as alias,
                 p.name_en as label,
                 p.image,
                 COALESCE(NULLIF(btrim(m.name_en), ''), m.name) as brand,
                 COALESCE(NULLIF(btrim(a.name_en), ''), a.name) as application
          FROM cic_projects_products_rel r
          JOIN cic_products p ON p.id = r.product_id
          LEFT JOIN cic_manufactories m ON m.id::text = p.manufactory
          LEFT JOIN cic_products_applications_rel par ON par.product_id = p.id
          LEFT JOIN cic_application a ON a.id = par.application_id AND COALESCE(a.name, '') NOT ILIKE '[Du lieu da bi xoa%'
          WHERE r.project_id = ${projectId} AND p.published = true AND COALESCE(p.name, '') NOT ILIKE '[Du lieu da bi xoa%' AND NULLIF(btrim(p.name_en), '') IS NOT NULL
          ORDER BY r.ordering ASC, p.id ASC
        `
      : sql`
          SELECT p.id, p.alias, p.name as label, p.image, m.name as brand, a.name as application
          FROM cic_projects_products_rel r
          JOIN cic_products p ON p.id = r.product_id
          LEFT JOIN cic_manufactories m ON m.id::text = p.manufactory
          LEFT JOIN cic_products_applications_rel par ON par.product_id = p.id
          LEFT JOIN cic_application a ON a.id = par.application_id AND COALESCE(a.name, '') NOT ILIKE '[Du lieu da bi xoa%'
          WHERE r.project_id = ${projectId} AND p.published = true AND NULLIF(btrim(p.name), '') IS NOT NULL AND p.name NOT ILIKE '[Du lieu da bi xoa%'
          ORDER BY r.ordering ASC, p.id ASC
        `,
    isEn
      ? sql`
          SELECT s.id,
                 s.title_en as label,
                 COALESCE(NULLIF(btrim(s.alias_en), ''), s.alias) as alias,
                 s.image,
                 NULLIF(btrim(s.summary_en), '') as summary
          FROM cic_projects_services_rel r
          JOIN cic_services s ON s.id = r.service_id
          WHERE r.project_id = ${projectId} AND s.published::text IN ('1', 'true') AND NULLIF(btrim(s.title_en), '') IS NOT NULL
          ORDER BY r.ordering ASC, s.id ASC
        `
      : sql`
          SELECT s.id, s.title as label, s.alias, s.image, s.summary
          FROM cic_projects_services_rel r
          JOIN cic_services s ON s.id = r.service_id
          WHERE r.project_id = ${projectId} AND s.published::text IN ('1', 'true') AND NULLIF(btrim(s.title), '') IS NOT NULL
          ORDER BY r.ordering ASC, s.id ASC
        `,
    isEn
      ? sql<ProjectRow[]>`
          SELECT id,
                 title_en AS title,
                 COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                 NULLIF(btrim(tagline_en), '') AS tagline,
                 NULLIF(btrim(summary_en), '') AS summary,
                 image,
                 NULLIF(btrim(sector_en), '') AS sector,
                 NULLIF(btrim(solution_en), '') AS solution,
                 technologies,
                 customer_name,
                 NULLIF(btrim(location_en), '') AS location,
                 start_year, end_year, is_ongoing, is_featured
          FROM cic_projects
          WHERE published = true AND id != ${projectId} AND NULLIF(btrim(title_en), '') IS NOT NULL
          ORDER BY (CASE WHEN is_featured = true THEN 0 ELSE 1 END) ASC,
                   (CASE WHEN NULLIF(btrim(sector_en), '') = ${row.sector} THEN 0 ELSE 1 END) ASC,
                   ordering ASC, id ASC
          LIMIT 3
        `
      : sql<ProjectRow[]>`
          SELECT id, title, alias, tagline, summary, image, sector, solution,
                 technologies, customer_name, location, start_year, end_year, is_ongoing, is_featured
          FROM cic_projects
          WHERE published = true AND id != ${projectId} AND NULLIF(btrim(title), '') IS NOT NULL
          ORDER BY (CASE WHEN is_featured = true THEN 0 ELSE 1 END) ASC,
                   (CASE WHEN sector = ${row.sector} THEN 0 ELSE 1 END) ASC,
                   ordering ASC, id ASC
          LIMIT 3
        `,
  ]);

  const serviceSubLabel = locale === 'en' ? 'CIC Consulting Service' : 'Dịch vụ CIC';

  const relatedLinks: ProjectRelationLink[] = [
    ...productRows.map((p: Record<string, unknown>) => ({
      id: Number(p.id),
      slug: p.alias ? String(p.alias) : undefined,
      label: String(p.label ?? ''),
      view: 'products' as const,
      subLabel: [p.brand, p.application].filter(Boolean).map(String).join(' · '),
      image: p.image ? String(p.image) : undefined,
    })),
    ...serviceRows.map((s: Record<string, unknown>) => ({
      id: String(s.alias || s.id),
      slug: s.alias ? String(s.alias) : undefined,
      label: String(s.label ?? ''),
      view: 'services' as const,
      subLabel: serviceSubLabel,
      image: s.image ? String(s.image) : undefined,
    })),
  ];

  const baseItem = mapProjectListItem(row, locale);
  const rawLayoutConfig = isEn
    ? row.layout_config_en?.trim() || row.layout_config
    : row.layout_config;
  const layoutConfig = parseProjectPageConfig(rawLayoutConfig);

  return {
    ...baseItem,
    content: row.content ?? null,
    layoutConfig,
    seoTitle: row.seo_title ?? row.title,
    seoKeyword: row.seo_keyword ?? null,
    seoDescription: row.seo_description ?? row.summary,
    relatedLinks,
    relatedProjects: relatedProjectRows.map((p) => mapProjectListItem(p, locale)),
  };
}

// Legacy alias for compatibility
export const mapProject = mapProjectListItem;
