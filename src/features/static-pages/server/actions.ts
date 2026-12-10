'use server';

import { revalidatePath } from 'next/cache';
import { requireStaticPagesPermission } from '../permissions';
import {
  savePageDraftRecord,
  savePageSeoRecord,
  publishPageRecord,
  createLegalPageRecord,
  getCmsPageDetail,
  getCmsPageRevision,
  syncPageStructureBetweenLocales,
  type SyncLocalePageResult,
} from './repository';
import { invalidateHomePageCache } from './homeResolver';
import { invalidateAboutPageCache } from './aboutResolver';
import { getPostgresClient } from '@/server/db/postgres';
import type { PageBuilderEntityOption } from '@/cms/modules/static_pages/pageBuilderTypes';
import type { CreateLegalPageInput, SaveDraftInput } from '../types';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Server Action: Saves draft changes for a page.
 * Requires `static_pages.edit` permission.
 */
export async function savePageDraftAction(
  pageId: number,
  payload: SaveDraftInput
): Promise<ActionResult<{ revisionId: string; versionNumber: number }>> {
  try {
    const actor = await requireStaticPagesPermission('edit');
    const result = await savePageDraftRecord(pageId, payload, actor);
    await assignUncategorizedMediaToFolder(
      [JSON.stringify(payload.sections ?? [])],
      'banners-pages',
      'vi'
    );
    revalidatePath('/cms/pages');
    revalidatePath('/cms/static-pages');
    return { success: true, data: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể lưu bản nháp.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Saves only SEO title & description into the page's draft revision.
 * Requires `static_pages.edit` permission.
 */
export async function savePageSeoAction(
  pageId: number,
  seo: { title: string; description: string }
): Promise<ActionResult<{ revisionId: string; versionNumber: number }>> {
  try {
    const actor = await requireStaticPagesPermission('edit');
    const result = await savePageSeoRecord(pageId, seo, actor);
    revalidatePath('/cms/pages');
    revalidatePath('/cms/static-pages');
    return { success: true, data: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể lưu cấu hình SEO.';
    return { success: false, error: message };
  }
}

function revalidateStaticPagePaths(slug?: string): void {
  invalidateHomePageCache();
  invalidateAboutPageCache();
  revalidatePath('/cms/pages');
  revalidatePath('/cms/static-pages');
  revalidatePath('/privacy');
  revalidatePath('/terms');
  revalidatePath('/en');
  revalidatePath('/en', 'page');
  revalidatePath('/en/privacy');
  revalidatePath('/en/terms');
  if (slug) {
    revalidatePath(slug);
    if (slug === '/') {
      revalidatePath('/', 'page');
    }
    if (slug.startsWith('/gioi-thieu') || slug.startsWith('/about') || slug.startsWith('/en/about')) {
      revalidatePath('/gioi-thieu');
      revalidatePath('/gioi-thieu/co-cau-to-chuc');
      revalidatePath('/gioi-thieu/nang-luc-kinh-nghiem');
      revalidatePath('/about');
      revalidatePath('/about/organization');
      revalidatePath('/about/capacity-experience');
      revalidatePath('/en/about');
      revalidatePath('/en/about/organization');
      revalidatePath('/en/about/capacity-experience');
    }
  }
}

/**
 * Server Action: Publishes the current draft revision.
 * Requires `static_pages.publish` permission.
 */
export async function publishPageAction(
  pageId: number
): Promise<ActionResult<{ revisionId: string; versionNumber: number; slug: string }>> {
  try {
    const actor = await requireStaticPagesPermission('publish');
    const result = await publishPageRecord(pageId, actor);
    revalidateStaticPagePaths(result.slug);
    return { success: true, data: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể xuất bản trang.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Syncs language-neutral images, layout order, visibility, stats,
 * and reference configs from a source locale page to its counterpart locale.
 */
export async function syncPageLocaleStructureAction(
  sourcePageId: number,
  targetLocale: 'vi' | 'en',
  options?: { publishIfClean?: boolean }
): Promise<ActionResult<SyncLocalePageResult>> {
  try {
    const publishIfClean = Boolean(options?.publishIfClean);
    const actor = await requireStaticPagesPermission(publishIfClean ? 'publish' : 'edit');
    const result = await syncPageStructureBetweenLocales(
      sourcePageId,
      targetLocale,
      { publishIfClean },
      actor
    );
    if (result.publishedTarget) {
      revalidateStaticPagePaths(result.targetSlug);
    } else {
      revalidatePath('/cms/pages');
      revalidatePath('/cms/static-pages');
    }
    return { success: true, data: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể đồng bộ sang ngôn ngữ đích.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Creates a new custom legal page.
 * Requires `static_pages.create_legal` permission.
 */
export async function createLegalPageAction(
  input: CreateLegalPageInput
): Promise<ActionResult<{ id: string; code: string; slug: string }>> {
  try {
    const actor = await requireStaticPagesPermission('create_legal');
    const result = await createLegalPageRecord(input, actor);
    revalidatePath('/cms/static-pages');
    return { success: true, data: result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể tạo trang pháp lý.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Fetches full page detail for editing in CMS.
 * Requires `static_pages.view` permission.
 */
export async function getCmsPageDetailAction(pageId: number | string) {
  try {
    await requireStaticPagesPermission('view');
    const page = await getCmsPageDetail(pageId);
    if (!page) return { success: false, error: 'Không tìm thấy trang.' };
    return { success: true, data: page };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi tải chi tiết trang.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Fetches a specific historical revision detail for restoring into draft.
 * Requires `static_pages.view` permission.
 */
export async function getCmsPageRevisionAction(
  pageId: number | string,
  revisionId: number | string
) {
  try {
    await requireStaticPagesPermission('view');
    const revision = await getCmsPageRevision(pageId, revisionId);
    if (!revision) return { success: false, error: 'Không tìm thấy phiên bản lịch sử.' };
    return { success: true, data: revision };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi tải phiên bản lịch sử.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Fetches real entities from database for Page Builder reference picking.
 * Queries unified canonical PostgreSQL tables with locale-aware display fallbacks.
 */
export async function getPageBuilderEntityOptionsAction(
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<PageBuilderEntityOption[]>> {
  try {
    await requireStaticPagesPermission('view');
    const sql = getPostgresClient();
    const isEn = workspace === 'en';
    const options: PageBuilderEntityOption[] = [];

    // 1. Projects
    try {
      const projectRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   title_en AS title,
                   NULLIF(btrim(tagline_en), '') AS tagline,
                   NULLIF(btrim(solution_en), '') AS solution,
                   NULLIF(btrim(sector_en), '') AS sector,
                   image,
                   NULLIF(btrim(location_en), '') AS location,
                   is_featured, customer_name, technologies
            FROM cic_projects
            WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_featured = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_featured = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(updated_time, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `
        : await sql`
            SELECT id, alias, title, tagline, solution, sector, image, location, is_featured, customer_name, technologies
            FROM cic_projects
            WHERE published = true AND NULLIF(btrim(title), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_featured = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_featured = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(updated_time, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `;
      projectRows.forEach((p) => {
        options.push({
          id: String(p.id),
          label: p.title || `Dự án #${p.id}`,
          description: `Dự án · ${p.solution || p.sector || 'Kỹ thuật'}${p.is_featured ? ' · Nổi bật' : ''}`,
          entityType: 'project',
          status: 'published',
          meta: {
            slug: p.alias ? String(p.alias) : String(p.id),
            image: p.image || undefined,
            location: p.location || undefined,
            category: p.solution || p.sector || 'Dự án',
            summary: p.tagline || undefined,
            client: p.customer_name || undefined,
            tags: Array.isArray(p.technologies) ? p.technologies : undefined,
            isFeatured: Boolean(p.is_featured),
          },
        });
      });
    } catch (err) {
      console.error('Error fetching projects for page builder:', err);
    }

    // 2. Events
    try {
      const eventRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   title_en AS title,
                   time_event, specific_time,
                   NULLIF(btrim(place_en), '') AS place,
                   image,
                   NULLIF(btrim(summary_en), '') AS summary,
                   is_hot, show_in_homepage, link_dangky
            FROM cic_event
            WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(time_event, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `
        : await sql`
            SELECT id, alias, title, time_event, specific_time, place, image, summary, is_hot, show_in_homepage, link_dangky
            FROM cic_event
            WHERE published = true AND NULLIF(btrim(title), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(time_event, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `;
      eventRows.forEach((e) => {
        options.push({
          id: String(e.id),
          label: e.title || `Sự kiện #${e.id}`,
          description: `Sự kiện · ${e.place || 'Hội thảo'}${e.is_hot ? ' · Nổi bật' : ''}`,
          entityType: 'event',
          status: 'published',
          meta: {
            slug: e.alias ? String(e.alias) : String(e.id),
            image: e.image || undefined,
            location: e.place || undefined,
            date: e.time_event ? String(e.time_event) : undefined,
            time: e.specific_time || undefined,
            summary: e.summary || undefined,
            ctaUrl: e.link_dangky || undefined,
            isFeatured: Boolean(e.is_hot),
          },
        });
      });
    } catch (err) {
      console.error('Error fetching events for page builder:', err);
    }

    // 3. News
    try {
      const newsRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   title_en AS title,
                   category_name, start_time, created_time, image,
                   NULLIF(btrim(summary_en), '') AS summary,
                   is_hot, show_in_homepage
            FROM cic_news
            WHERE published = true
              AND (start_time IS NULL OR start_time <= NOW())
              AND coalesce(category_id, 0) <> 11
              AND coalesce(category_name, '') NOT ILIKE '%cổ đông%'
              AND coalesce(category_name, '') NOT ILIKE '%báo cáo%'
              AND coalesce(category_name, '') NOT ILIKE '%điều lệ%'
              AND NULLIF(btrim(title_en), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(start_time, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `
        : await sql`
            SELECT id, alias, title, category_name, start_time, created_time, image, summary, is_hot, show_in_homepage
            FROM cic_news
            WHERE published = true
              AND (start_time IS NULL OR start_time <= NOW())
              AND coalesce(category_id, 0) <> 11
              AND coalesce(category_name, '') NOT ILIKE '%cổ đông%'
              AND coalesce(category_name, '') NOT ILIKE '%báo cáo%'
              AND coalesce(category_name, '') NOT ILIKE '%điều lệ%'
              AND NULLIF(btrim(title), '') IS NOT NULL
            ORDER BY
              CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
              CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering
                   WHEN coalesce(ordering, 0) >= 100 THEN ordering
                   ELSE 999999 END ASC,
              coalesce(start_time, created_time) DESC NULLS LAST,
              id DESC
            LIMIT 50
          `;
      newsRows.forEach((n) => {
        options.push({
          id: String(n.id),
          label: n.title || `Tin tức #${n.id}`,
          description: `Tin tức · ${n.category_name || 'Bài viết'}${n.is_hot ? ' · Nổi bật' : ''}`,
          entityType: 'news',
          status: 'published',
          meta: {
            slug: n.alias ? String(n.alias) : String(n.id),
            image: n.image || undefined,
            category: n.category_name || undefined,
            summary: n.summary || undefined,
            date: n.start_time || n.created_time ? String(n.start_time || n.created_time) : undefined,
            isHot: Boolean(n.is_hot),
            isFeatured: Boolean(n.is_hot),
          },
        });
      });
    } catch (err) {
      console.error('Error fetching news for page builder:', err);
    }

    // 4. Services
    try {
      const serviceRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(title_en), ''), title) AS title,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   COALESCE(NULLIF(btrim(summary_en), ''), summary) AS summary,
                   show_in_homepage
            FROM cic_services
            WHERE published = 1
            ORDER BY show_in_homepage DESC, id ASC
            LIMIT 50
          `
        : await sql`
            SELECT id, title, alias, summary, show_in_homepage
            FROM cic_services
            WHERE published = 1
            ORDER BY show_in_homepage DESC, id ASC
            LIMIT 50
          `;
      serviceRows.forEach((s) => {
        options.push({
          id: String(s.id),
          label: s.title || `Dịch vụ #${s.id}`,
          description: `Dịch vụ · ${s.alias || 'Chuyên sâu'}`,
          entityType: 'service',
          status: 'published',
          meta: {
            slug: s.alias ? String(s.alias) : String(s.id),
            summary: s.summary || undefined,
            isFeatured: s.show_in_homepage === 1,
          },
        });
      });
    } catch (err) {
      console.error('Error fetching services for page builder:', err);
    }

    // 5. Partners
    try {
      const partnerRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(name_en), ''), name) AS name,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   image, show_in_homepage
            FROM cic_manufactories
            WHERE published = true
            ORDER BY show_in_homepage DESC, id ASC
            LIMIT 50
          `
        : await sql`
            SELECT id, name, alias, image, show_in_homepage
            FROM cic_manufactories
            WHERE published = true
            ORDER BY show_in_homepage DESC, id ASC
            LIMIT 50
          `;
      partnerRows.forEach((m) => {
        options.push({
          id: String(m.id),
          label: m.name || `Đối tác #${m.id}`,
          description: `Đối tác · ${m.alias || 'Công nghệ'}`,
          entityType: 'partner',
          status: 'published',
          meta: {
            slug: m.alias ? String(m.alias) : String(m.id),
            image: m.image || undefined,
            isFeatured: Boolean(m.show_in_homepage),
          },
        });
      });
    } catch (err) {
      console.error('Error fetching partners for page builder:', err);
    }

    // 6. Products (for smart link picker in Page Builder)
    try {
      const productRows = isEn
        ? await sql`
            SELECT id,
                   COALESCE(NULLIF(btrim(name_en), ''), name) AS name,
                   COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias,
                   code, image, is_hot
            FROM cic_products
            WHERE published = true
            ORDER BY is_hot DESC, ordering ASC, id DESC
            LIMIT 60
          `
        : await sql`
            SELECT id, name, alias, code, image, is_hot
            FROM cic_products
            WHERE published = true
            ORDER BY is_hot DESC, ordering ASC, id DESC
            LIMIT 60
          `;
      productRows.forEach((pr) => {
        options.push({
          id: String(pr.id),
          label: pr.name || `Sản phẩm #${pr.id}`,
          description: `Sản phẩm${pr.code ? ` · ${pr.code}` : ''}${pr.is_hot ? ' · Nổi bật' : ''}`,
          entityType: 'product',
          status: 'published',
          meta: {
            slug: pr.alias ? String(pr.alias) : String(pr.id),
            image: pr.image || undefined,
            isFeatured: Boolean(pr.is_hot),
          },
        });
      });
    } catch (err) {
      console.error('Error fetching products for page builder:', err);
    }

    return { success: true, data: options };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi tải danh sách thực thể.';
    return { success: false, error: message };
  }
}
