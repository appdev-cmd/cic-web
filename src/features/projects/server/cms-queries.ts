import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { CmsProject, ProjectRelationOption, ProjectsModuleData } from '@/cms/modules/projects/types';
import {
  PROJECT_LAYOUT_MODES,
  type ProjectLayoutMode,
} from '../domain/projectLayoutContract';

export type ProjectLocale = 'vi' | 'en';

const CMS_PROJECTS_CACHE_TAG = 'cms-projects';

export function invalidateCmsProjectsCache(): void {
  try {
    revalidateTag(CMS_PROJECTS_CACHE_TAG, 'max');
    revalidateTag('cms-dashboard', 'max');
  } catch {
    // Ignore when invoked outside a Next.js request/action context
  }
}

async function loadCmsProjects(locale: ProjectLocale): Promise<ProjectsModuleData> {
  const sql = getPostgresClient();
  const isEn = locale === 'en';

  const [projects, productRels, serviceRels, productOptions, serviceOptions] = await Promise.all([
    sql.unsafe(`
      SELECT id, title, alias, tagline, summary, content, image, sector, solution,
             technologies, customer_name, location, start_year, end_year, is_ongoing,
             is_featured, published, ordering, seo_title, seo_keyword, seo_description,
             layout_mode, layout_config, layout_config_en,
             title_en, alias_en, tagline_en, summary_en, content_en, sector_en,
             solution_en, location_en, seo_title_en, seo_keyword_en, seo_description_en,
             created_time, updated_time
      FROM cic_projects
      ORDER BY coalesce(updated_time, created_time) DESC NULLS LAST, ordering ASC, id DESC
    `),
    sql.unsafe(`SELECT project_id, product_id FROM cic_projects_products_rel ORDER BY ordering ASC`).catch(() => []),
    sql.unsafe(`SELECT project_id, service_id FROM cic_projects_services_rel ORDER BY ordering ASC`).catch(() => []),
    sql.unsafe(`
      SELECT p.id,
             p.name as label,
             p.name_en as label_en,
             p.image,
             m.name as brand,
             m.name_en as brand_en,
             a.name as application,
             a.name_en as application_en
      FROM cic_products p
      LEFT JOIN cic_manufactories m ON m.id::text = p.manufactory
      LEFT JOIN cic_products_applications_rel par ON par.product_id = p.id
      LEFT JOIN cic_application a ON a.id = par.application_id AND a.name NOT ILIKE '[Du lieu da bi xoa%'
      WHERE p.published = true AND p.name NOT ILIKE '[Du lieu da bi xoa%'
      ORDER BY p.ordering ASC, p.id ASC
    `).catch(() => []),
    sql.unsafe(`
      SELECT id, title as label, title_en as label_en, image, category_name as category
      FROM cic_services
      WHERE published::text IN ('1', 'true')
      ORDER BY ordering ASC, id ASC
    `).catch(() => []),
  ]);

  const productRelMap = new Map<number, string[]>();
  for (const r of productRels as Array<{ project_id: number; product_id: number }>) {
    const pId = Number(r.project_id);
    if (!productRelMap.has(pId)) productRelMap.set(pId, []);
    productRelMap.get(pId)!.push(String(r.product_id));
  }

  const serviceRelMap = new Map<number, string[]>();
  for (const r of serviceRels as Array<{ project_id: number; service_id: number }>) {
    const pId = Number(r.project_id);
    if (!serviceRelMap.has(pId)) serviceRelMap.set(pId, []);
    serviceRelMap.get(pId)!.push(String(r.service_id));
  }

  const pick = (enVal: unknown, viVal: unknown) => {
    if (isEn) {
      const enStr = String(enVal ?? '').trim();
      if (enStr) return enStr;
    }
    return String(viVal ?? '');
  };

  const mappedProjects: CmsProject[] = (projects as Record<string, unknown>[]).map((row) => {
    const numId = Number(row.id);
    return {
      id: String(row.id),
      title: pick(row.title_en, row.title),
      alias: pick(row.alias_en, row.alias ?? row.id),
      tagline: pick(row.tagline_en, row.tagline),
      summary: pick(row.summary_en, row.summary),
      content: pick(row.content_en, row.content),
      sector: pick(row.sector_en, row.sector),
      solution: pick(row.solution_en, row.solution),
      technologies: Array.isArray(row.technologies)
        ? (row.technologies as string[]).map(String)
        : [],
      customer_name: String(row.customer_name ?? ''),
      location: pick(row.location_en, row.location),
      start_year: row.start_year != null ? Number(row.start_year) : null,
      end_year: row.end_year != null ? Number(row.end_year) : null,
      is_ongoing: Boolean(row.is_ongoing),
      image: normalizeMediaUrl(row.image ? String(row.image) : ''),
      products_related: productRelMap.get(numId) ?? [],
      services_related: serviceRelMap.get(numId) ?? [],
      is_featured: Boolean(row.is_featured),
      published: Boolean(row.published),
      ordering: Number(row.ordering ?? 0),
      seo_title: pick(row.seo_title_en, row.seo_title),
      seo_keyword: pick(row.seo_keyword_en, row.seo_keyword),
      seo_description: pick(row.seo_description_en, row.seo_description),
      layout_mode: PROJECT_LAYOUT_MODES.includes(row.layout_mode as ProjectLayoutMode)
        ? (row.layout_mode as ProjectLayoutMode)
        : 'classic',
      layout_config: row.layout_config ? String(row.layout_config) : '',
      layout_config_en: row.layout_config_en ? String(row.layout_config_en) : '',
      title_en: String(row.title_en ?? ''),
      alias_en: String(row.alias_en ?? ''),
      tagline_en: String(row.tagline_en ?? ''),
      summary_en: String(row.summary_en ?? ''),
      content_en: String(row.content_en ?? ''),
      sector_en: String(row.sector_en ?? ''),
      solution_en: String(row.solution_en ?? ''),
      location_en: String(row.location_en ?? ''),
      seo_title_en: String(row.seo_title_en ?? ''),
      seo_keyword_en: String(row.seo_keyword_en ?? ''),
      seo_description_en: String(row.seo_description_en ?? ''),
      created_time: row.created_time ? new Date(String(row.created_time)).toISOString() : new Date().toISOString(),
      updated_time: row.updated_time ? new Date(String(row.updated_time)).toISOString() : new Date().toISOString(),
    };
  });

  const productMap = new Map<string, ProjectRelationOption>();
  for (const p of productOptions as Record<string, unknown>[]) {
    const idStr = String(p.id);
    const appName = pick(p.application_en, p.application) || null;
    const brandName = pick(p.brand_en, p.brand) || null;
    const existing = productMap.get(idStr);
    if (!existing) {
      productMap.set(idStr, {
        id: idStr,
        label: pick(p.label_en, p.label ?? p.id),
        subLabel: [brandName, appName].filter(Boolean).map(String).join(' · '),
        image: normalizeMediaUrl(p.image ? String(p.image) : ''),
      });
    } else if (appName && existing.subLabel && !existing.subLabel.includes(appName)) {
      existing.subLabel = `${existing.subLabel}, ${appName}`;
    }
  }
  const mappedProducts = Array.from(productMap.values());

  const serviceMap = new Map<string, ProjectRelationOption>();
  for (const s of serviceOptions as Record<string, unknown>[]) {
    const idStr = String(s.id);
    if (!serviceMap.has(idStr)) {
      serviceMap.set(idStr, {
        id: idStr,
        label: pick(s.label_en, s.label ?? s.id),
        subLabel: String(s.category ?? (isEn ? 'CIC Service' : 'Dịch vụ CIC')),
        image: normalizeMediaUrl(s.image ? String(s.image) : ''),
      });
    }
  }
  const mappedServices = Array.from(serviceMap.values());

  return {
    projects: mappedProjects,
    productOptions: mappedProducts,
    serviceOptions: mappedServices,
  };
}

const getCachedCmsProjects = unstable_cache(
  async (locale: ProjectLocale) => loadCmsProjects(locale),
  ['cms-projects-list-v1'],
  { revalidate: 60, tags: [CMS_PROJECTS_CACHE_TAG] }
);

export async function getCmsProjects(locale: ProjectLocale): Promise<ProjectsModuleData> {
  return getCachedCmsProjects(locale);
}
