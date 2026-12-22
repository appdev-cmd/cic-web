import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { getPublicPublishedPage } from './repository';
import { getLegacyHomePageContent } from '@/shared/page-content/legacyPageContent';
import {
  getDefaultDevelopedSoftware,
  normalizeDevelopedSoftwareConfig,
} from '@/shared/page-content/developedSoftwareDefaults';
import { parseLocaleNumber } from '@/shared/visual-editing/inlineTextEditing';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { formatVietnamDateTimeParts } from '@/shared/lib/vietnam-time';
import type {
  HomePageModel,
  HomeHeroModel,
  HomeHeroSlideModel,
  HomeIntroModel,
  HomeStatsModel,
  HomeStatModel,
  HomeAwardsModel,
  HomeAwardItemModel,
  HomeEcosystemModel,
  HomeEcosystemItemModel,
  HomeDevelopedSoftwareModel,
  HomeProjectsModel,
  HomeProjectModel,
  HomeEventsModel,
  HomeEventItemModel,
  HomeNewsModel,
  HomeNewsItemModel,
  HomePartnersModel,
  HomePartnerItemModel,
  HomeContactCtaModel,
} from '@/shared/page-content/models';

function normalizeImageUrl(url: unknown): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  return normalizeMediaUrl(trimmed);
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '';
  const iso = date instanceof Date ? date.toISOString() : String(date);
  return formatVietnamDateTimeParts(iso)?.date ?? '';
}

const homePageCache: { vi?: { data: HomePageModel; exp: number }; en?: { data: HomePageModel; exp: number } } = {};

export function invalidateHomePageCache() {
  delete homePageCache.vi;
  delete homePageCache.en;
  try {
    revalidateTag('public-home-page', { expire: 0 });
  } catch {
    // Ignore outside request/action context
  }
}

const getCachedPublishedHomePage = unstable_cache(
  async (workspace: 'vi' | 'en'): Promise<HomePageModel> => resolvePublishedHomePageUncached(workspace),
  ['public-home-page-v4'],
  { revalidate: 60, tags: ['public-home-page'] }
);

/**
 * Loads published Home page content from PostgreSQL (backed by Vercel Data Cache + in-memory cache)
 * and aggregates real entity records from unified cic_projects, cic_event, and cic_news.
 */
export async function getPublishedHomePage(workspace: 'vi' | 'en' = 'vi'): Promise<HomePageModel> {
  const now = Date.now();
  const cached = homePageCache[workspace];
  if (cached && cached.exp > now) {
    return cached.data;
  }
  const data = await getCachedPublishedHomePage(workspace);
  homePageCache[workspace] = { data, exp: Date.now() + 30_000 };
  return data;
}

async function resolvePublishedHomePageUncached(workspace: 'vi' | 'en' = 'vi'): Promise<HomePageModel> {

  const publishedRev = await getPublicPublishedPage(workspace, 'home');
  const legacy = getLegacyHomePageContent(workspace);

  const sql = getPostgresClient();
  const isEn = workspace === 'en';

  const sectionMap = new Map<string, NonNullable<typeof publishedRev>['sections'][0]>();
  for (const s of publishedRev?.sections ?? []) {
    sectionMap.set(s.sectionKey, s);
  }

  // Concurrent resolver functions to avoid sequential database waterfall
  const resolveHotNews = async (): Promise<string[]> => {
    const heroSec = sectionMap.get('home.hero');
    const cfg = (heroSec?.config ?? {}) as Record<string, unknown>;
    const rawMarquee =
      Array.isArray(cfg.marqueeTexts) && cfg.marqueeTexts.length > 0
        ? cfg.marqueeTexts
        : Array.isArray(cfg.tickerItems) && cfg.tickerItems.length > 0
        ? cfg.tickerItems
        : [];
    const marqueeTexts = rawMarquee.map((t: unknown) => String(t)).filter((t: string) => t.trim().length > 0);
    const tickerMode =
      cfg.tickerMode === 'custom_text' || cfg.tickerMode === 'manual_news' || cfg.tickerMode === 'auto_hot'
        ? cfg.tickerMode
        : undefined;
    const rawLimit = Number(cfg.tickerLimit);
    const tickerLimit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(20, Math.round(rawLimit)) : 6;
    const manualIds = Array.isArray(cfg.tickerNewsIds)
      ? cfg.tickerNewsIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)
      : [];

    if (tickerMode === 'custom_text' && marqueeTexts.length > 0) {
      return marqueeTexts;
    }

    try {
      if (tickerMode === 'manual_news' && manualIds.length > 0) {
        const pickedRows = isEn
          ? await sql`
              SELECT id, COALESCE(NULLIF(btrim(title_en), ''), title) AS title
              FROM cic_news
              WHERE published = true AND id = ANY(${manualIds})
            `
          : await sql`
              SELECT id, title
              FROM cic_news
              WHERE published = true AND id = ANY(${manualIds})
            `;
        const titleById = new Map<number, string>(
          pickedRows.map((r: Record<string, unknown>) => [Number(r.id), String(r.title ?? '').trim()])
        );
        const orderedTitles = manualIds
          .map((id) => titleById.get(id) ?? '')
          .filter((title) => title.length > 0);
        if (orderedTitles.length > 0) return orderedTitles;
        if (marqueeTexts.length > 0) return marqueeTexts;
      }

      if (!tickerMode && marqueeTexts.length > 0) {
        return marqueeTexts;
      }

      let hotNewsRows = isEn
        ? await sql`
            SELECT title_en AS title
            FROM cic_news
            WHERE published = true AND is_hot = true AND NULLIF(btrim(title_en), '') IS NOT NULL
            ORDER BY CASE WHEN coalesce(ordering, 0) > 0 THEN ordering ELSE 999 END ASC, coalesce(start_time, created_time) DESC
            LIMIT ${tickerLimit}
          `
        : await sql`
            SELECT title
            FROM cic_news
            WHERE published = true AND is_hot = true AND NULLIF(btrim(title), '') IS NOT NULL
            ORDER BY CASE WHEN coalesce(ordering, 0) > 0 THEN ordering ELSE 999 END ASC, coalesce(start_time, created_time) DESC
            LIMIT ${tickerLimit}
          `;
      if (hotNewsRows.length === 0) {
        hotNewsRows = isEn
          ? await sql`
              SELECT title_en AS title
              FROM cic_news
              WHERE published = true AND NULLIF(btrim(title_en), '') IS NOT NULL
              ORDER BY coalesce(start_time, created_time) DESC
              LIMIT ${tickerLimit}
            `
          : await sql`
              SELECT title
              FROM cic_news
              WHERE published = true AND NULLIF(btrim(title), '') IS NOT NULL
              ORDER BY coalesce(start_time, created_time) DESC
              LIMIT ${tickerLimit}
            `;
      }
      const liveTitles = hotNewsRows.map((r: Record<string, unknown>) => String(r.title).trim()).filter(Boolean);
      return liveTitles.length > 0 ? liveTitles : marqueeTexts;
    } catch (tickerErr) {
      console.warn('[homeResolver] Failed to load hot news ticker from news table:', tickerErr);
      return marqueeTexts;
    }
  };

  const getSectionSource = (
    section: NonNullable<typeof publishedRev>['sections'][0] | undefined,
    entityType: 'project' | 'event' | 'news',
    defaultLimit: number
  ): { mode: 'manual' | 'featured' | 'latest'; limit: number } => {
    const cfg = (section?.config ?? {}) as Record<string, unknown>;
    const refSources = cfg._referenceSources as
      | Record<string, { mode?: string; limit?: number }>
      | undefined;
    const raw = refSources?.[entityType];
    const mode = raw?.mode === 'manual' ? 'manual' : raw?.mode === 'latest' ? 'latest' : 'featured';
    const parsedLimit = Number(raw?.limit);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 12
        ? Math.floor(parsedLimit)
        : defaultLimit;
    return { mode, limit };
  };

  const resolveProjects = async (): Promise<any[]> => {
    const projSec = sectionMap.get('home.projects');
    const { mode, limit } = getSectionSource(projSec, 'project', 3);
    const selectCols = isEn
      ? sql`id, title_en AS title, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias, NULLIF(btrim(tagline_en), '') AS tagline, NULLIF(btrim(summary_en), '') AS summary, image, NULLIF(btrim(sector_en), '') AS sector, NULLIF(btrim(solution_en), '') AS solution, technologies, customer_name, NULLIF(btrim(location_en), '') AS location`
      : sql`id, title, alias, tagline, summary, image, sector, solution, technologies, customer_name, location`;
    const projLocaleWhere = isEn ? sql`AND NULLIF(btrim(title_en), '') IS NOT NULL` : sql`AND NULLIF(btrim(title), '') IS NOT NULL`;
    try {
      if (mode === 'manual') {
        const projectRefs = projSec?.references?.filter((r) => r.entityType === 'project') ?? [];
        const entityIds = projectRefs.map((r) => Number(r.entityId)).filter((n) => !isNaN(n));
        if (entityIds.length > 0) {
          const rows = await sql`
            SELECT ${selectCols} FROM cic_projects
            WHERE id IN ${sql(entityIds)} AND published = true ${projLocaleWhere}
          `;
          const map = new Map(rows.map((r) => [Number(r.id), r]));
          const ordered = entityIds.map((id) => map.get(id)).filter(Boolean).slice(0, limit);
          if (ordered.length > 0) return ordered;
        }
      }

      if (mode === 'latest') {
        return await sql`
          SELECT ${selectCols} FROM cic_projects
          WHERE published = true ${projLocaleWhere}
          ORDER BY coalesce(updated_time, created_time) DESC NULLS LAST, id DESC
          LIMIT ${limit}
        `;
      }

      return await sql`
        SELECT ${selectCols} FROM cic_projects
        WHERE published = true ${projLocaleWhere}
        ORDER BY
          CASE WHEN is_featured = true THEN 0 ELSE 1 END ASC,
          CASE WHEN is_featured = true AND coalesce(ordering, 0) > 0 THEN ordering
               WHEN coalesce(ordering, 0) >= 100 THEN ordering
               ELSE 999999 END ASC,
          coalesce(updated_time, created_time) DESC NULLS LAST,
          id DESC
        LIMIT ${limit}
      `;
    } catch (err) {
      console.error('Failed to load projects for home page:', err);
      return [];
    }
  };

  const resolveEvents = async (): Promise<any[]> => {
    const eventSec = sectionMap.get('home.events');
    const { mode, limit } = getSectionSource(eventSec, 'event', 4);
    const selectCols = isEn
      ? sql`id, title_en AS title, COALESCE(NULLIF(btrim(alias_en), ''), alias) AS alias, image, NULLIF(btrim(summary_en), '') AS summary, time_event, end_time, NULLIF(btrim(place_en), '') AS place, link_dangky`
      : sql`id, title, alias, image, summary, time_event, end_time, place, link_dangky`;
    const eventLocaleWhere = isEn ? sql`AND NULLIF(btrim(title_en), '') IS NOT NULL` : sql`AND NULLIF(btrim(title), '') IS NOT NULL`;
    try {
      if (mode === 'manual') {
        const eventRefs = eventSec?.references?.filter((r) => r.entityType === 'event') ?? [];
        const entityIds = eventRefs.map((r) => Number(r.entityId)).filter((n) => !isNaN(n));
        if (entityIds.length > 0) {
          const rows = await sql`
            SELECT ${selectCols} FROM cic_event
            WHERE id IN ${sql(entityIds)} AND published = true ${eventLocaleWhere}
          `;
          const map = new Map(rows.map((r) => [Number(r.id), r]));
          const ordered = entityIds.map((id) => map.get(id)).filter(Boolean).slice(0, limit);
          if (ordered.length > 0) return ordered;
        }
      }

      if (mode === 'latest') {
        return await sql`
          SELECT ${selectCols}
          FROM cic_event
          WHERE published = true
            ${eventLocaleWhere}
          ORDER BY coalesce(time_event, created_time) DESC NULLS LAST, id DESC
          LIMIT ${limit}
        `;
      }

      return await sql`
        SELECT ${selectCols}
        FROM cic_event
        WHERE published = true
          ${eventLocaleWhere}
        ORDER BY
          CASE WHEN is_hot = true THEN 0 ELSE 1 END ASC,
          CASE WHEN is_hot = true AND coalesce(ordering, 0) > 0 THEN ordering
               WHEN coalesce(ordering, 0) >= 100 THEN ordering
               ELSE 999999 END ASC,
          coalesce(time_event, created_time) DESC NULLS LAST,
          id DESC
        LIMIT ${limit}
      `;
    } catch (err) {
      console.error('Failed to load events for home page:', err);
      return [];
    }
  };

  const resolveNews = async (): Promise<any[]> => {
    const newsSec = sectionMap.get('home.news');
    const { mode, limit } = getSectionSource(newsSec, 'news', 4);
    const selectCols = isEn
      ? sql`n.id, n.title_en AS title, COALESCE(NULLIF(btrim(n.alias_en), ''), n.alias) AS alias, n.image, NULLIF(btrim(n.summary_en), '') AS summary, COALESCE(NULLIF(btrim(c.name_en), ''), NULLIF(btrim(n.category_name), '')) AS category_name, n.start_time, n.created_time`
      : sql`n.id, n.title, n.alias, n.image, n.summary, COALESCE(NULLIF(btrim(c.name), ''), n.category_name) AS category_name, n.start_time, n.created_time`;
    const newsLocaleWhere = isEn ? sql`AND NULLIF(btrim(n.title_en), '') IS NOT NULL` : sql`AND NULLIF(btrim(n.title), '') IS NOT NULL`;
    try {
      if (mode === 'manual') {
        const newsRefs = newsSec?.references?.filter((r) => r.entityType === 'news') ?? [];
        const entityIds = newsRefs.map((r) => Number(r.entityId)).filter((n) => !isNaN(n));
        if (entityIds.length > 0) {
          const rows = await sql`
            SELECT ${selectCols}
            FROM cic_news n
            LEFT JOIN cic_news_categories c ON c.id = n.category_id
            WHERE n.id IN ${sql(entityIds)} AND n.published = true ${newsLocaleWhere}
          `;
          const map = new Map(rows.map((r) => [Number(r.id), r]));
          const ordered = entityIds.map((id) => map.get(id)).filter(Boolean).slice(0, limit);
          if (ordered.length > 0) return ordered;
        }
      }

      if (mode === 'latest') {
        return await sql`
          SELECT ${selectCols}
          FROM cic_news n
          LEFT JOIN cic_news_categories c ON c.id = n.category_id
          WHERE n.published = true
            AND (n.start_time IS NULL OR n.start_time <= NOW())
            AND coalesce(n.category_id, 0) <> 11
            AND coalesce(n.category_name, '') NOT ILIKE '%cổ đông%'
            AND coalesce(n.category_name, '') NOT ILIKE '%báo cáo%'
            AND coalesce(n.category_name, '') NOT ILIKE '%điều lệ%'
            ${newsLocaleWhere}
          ORDER BY coalesce(n.start_time, n.created_time) DESC NULLS LAST, n.id DESC
          LIMIT ${limit}
        `;
      }

      return await sql`
        SELECT ${selectCols}
        FROM cic_news n
        LEFT JOIN cic_news_categories c ON c.id = n.category_id
        WHERE n.published = true
          AND (n.start_time IS NULL OR n.start_time <= NOW())
          AND coalesce(n.category_id, 0) <> 11
          AND coalesce(n.category_name, '') NOT ILIKE '%cổ đông%'
          AND coalesce(n.category_name, '') NOT ILIKE '%báo cáo%'
          AND coalesce(n.category_name, '') NOT ILIKE '%điều lệ%'
          ${newsLocaleWhere}
        ORDER BY
          CASE WHEN n.is_hot = true THEN 0 ELSE 1 END ASC,
          CASE WHEN n.is_hot = true AND coalesce(n.ordering, 0) > 0 THEN n.ordering
               WHEN coalesce(n.ordering, 0) >= 100 THEN n.ordering
               ELSE 999999 END ASC,
          coalesce(n.start_time, n.created_time) DESC NULLS LAST,
          n.id DESC
        LIMIT ${limit}
      `;
    } catch (err) {
      console.error('Failed to load news for home page:', err);
      return [];
    }
  };

  const [resolvedMarquee, projectRows, eventRows, rawNews] = await Promise.all([
    resolveHotNews(),
    resolveProjects(),
    resolveEvents(),
    resolveNews(),
  ]);

  // 1. home.hero
  let hero: HomeHeroModel = legacy.hero ?? { slides: [] };
  const heroSec = sectionMap.get('home.hero');
  if (heroSec && heroSec.config) {
    const cfg = heroSec.config as Record<string, unknown>;
    const rawSlides = Array.isArray(cfg.slides) ? cfg.slides : [];
    const slides: HomeHeroSlideModel[] = rawSlides.map((s: Record<string, unknown>) => {
      const rawImg = s.img || s.image || s.imageUrl || s.backgroundImageId || s.background;
      const normalized = typeof rawImg === 'string' && rawImg.trim() ? normalizeImageUrl(rawImg) : '';
      return {
        img: normalized,
        badge: typeof s.badge === 'string' ? s.badge : undefined,
        title: typeof s.title === 'string' ? s.title : '',
        sub: typeof s.sub === 'string' ? s.sub : typeof s.subtitle === 'string' ? s.subtitle : '',
      };
    });

    hero = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : undefined,
      slides: slides.length > 0 ? slides : legacy.hero?.slides ?? [],
      marqueeTexts: resolvedMarquee.length > 0 ? resolvedMarquee : legacy.hero?.marqueeTexts,
    };
  }

  // 2. home.intro
  let intro: HomeIntroModel = legacy.intro ?? {
    title: 'Hơn 35 năm đồng hành cùng kỹ thuật Việt Nam',
    paragraphs: [],
  };
  const introSec = sectionMap.get('home.intro');
  if (introSec && introSec.config) {
    const cfg = introSec.config as Record<string, unknown>;
    const rawParagraphs = Array.isArray(cfg.paragraphs) ? cfg.paragraphs : [];
    intro = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : intro.badge,
      title: typeof cfg.title === 'string' ? cfg.title : intro.title,
      paragraphs: rawParagraphs.length > 0 ? rawParagraphs.map((p: unknown) => String(p)) : intro.paragraphs,
      videoUrl: typeof cfg.videoUrl === 'string' ? cfg.videoUrl : intro.videoUrl,
      profilePdfUrl: typeof cfg.profilePdfUrl === 'string' ? cfg.profilePdfUrl : intro.profilePdfUrl,
      primaryCtaLabel: typeof cfg.primaryCtaLabel === 'string' ? cfg.primaryCtaLabel : intro.primaryCtaLabel,
      primaryCtaUrl: typeof cfg.primaryCtaUrl === 'string' ? cfg.primaryCtaUrl : intro.primaryCtaUrl,
    };
  }

  // 3. home.stats
  let stats: HomeStatsModel = legacy.stats;
  const statsSec = sectionMap.get('home.stats');
  if (statsSec && statsSec.config) {
    const cfg = statsSec.config as Record<string, unknown>;
    if (Array.isArray(cfg.items) && cfg.items.length > 0) {
      const items: HomeStatModel[] = cfg.items.map((item: Record<string, unknown>, idx: number) => ({
        id: String(item.id || `home-stat-${idx + 1}`),
        value:
          typeof item.value === 'number'
            ? item.value
            : parseLocaleNumber(String(item.value ?? item.val ?? '')) ?? 0,
        suffix: typeof item.suffix === 'string' ? item.suffix : undefined,
        label: typeof item.label === 'string' ? item.label : '',
      }));
      stats = { items };
    }
  }

  // 4. home.awards
  let awards: HomeAwardsModel = legacy.awards ?? { items: [] };
  const awardsSec = sectionMap.get('home.awards');
  if (awardsSec && awardsSec.config) {
    const cfg = awardsSec.config as Record<string, unknown>;
    const rawItems = Array.isArray(cfg.items) ? cfg.items : [];
    const items: readonly HomeAwardItemModel[] =
      rawItems.length > 0
        ? rawItems.map((item: Record<string, unknown>) => ({
            name: typeof item.name === 'string' ? item.name : '',
            img: normalizeImageUrl(item.img || item.imageId || item.image),
          }))
        : awards.items;
    awards = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : awards.badge,
      title: typeof cfg.title === 'string' ? cfg.title : awards.title,
      subtitle: typeof cfg.subtitle === 'string' ? cfg.subtitle : awards.subtitle,
      items,
    };
  }

  // 5. home.ecosystem
  let ecosystem: HomeEcosystemModel = legacy.ecosystem ?? { items: [] };
  const ecoSec = sectionMap.get('home.ecosystem');
  if (ecoSec && ecoSec.config) {
    const cfg = ecoSec.config as Record<string, unknown>;
    const rawItems = Array.isArray(cfg.items) ? cfg.items : [];
    const items: readonly HomeEcosystemItemModel[] =
      rawItems.length > 0
        ? rawItems.map((item: Record<string, unknown>, idx: number) => {
            const desc =
              typeof item.desc === 'string' && item.desc
                ? item.desc
                : typeof item.description === 'string'
                ? item.description
                : '';
            const badge =
              typeof item.badge === 'string' && item.badge
                ? item.badge
                : typeof item.tag === 'string' && item.tag
                ? item.tag
                : 'Công nghệ';
            const img = normalizeImageUrl(item.image || item.imageId || item.img);
            return {
              id: String(item.id || `eco-${idx + 1}`),
              title: typeof item.title === 'string' ? item.title : '',
              desc,
              tag: badge,
              badge,
              link: typeof item.link === 'string' ? item.link : '',
              image: img,
              imageId: typeof item.imageId === 'string' ? item.imageId : undefined,
              view: item.view === 'services' ? ('services' as const) : ('products' as const),
              activeLink: item.activeLink === 'Dịch vụ' ? ('Dịch vụ' as const) : ('Sản phẩm' as const),
              serviceId:
                typeof item.serviceId === 'string'
                  ? item.serviceId
                  : item.serviceId === null
                  ? null
                  : undefined,
            };
          })
        : ecosystem.items;
    ecosystem = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : ecosystem.badge,
      title: typeof cfg.title === 'string' ? cfg.title : ecosystem.title,
      subtitle: typeof cfg.subtitle === 'string' ? cfg.subtitle : ecosystem.subtitle,
      items,
    };
  }

  // 5b. home.developed_software
  const devFallback = legacy.developedSoftware ?? getDefaultDevelopedSoftware(workspace);
  const devSec = sectionMap.get('home.developed_software');
  const developedSoftware: HomeDevelopedSoftwareModel =
    devSec && devSec.config
      ? normalizeDevelopedSoftwareConfig(
          devSec.config as Record<string, unknown>,
          devFallback,
          normalizeImageUrl
        )
      : devFallback;

  // 6. home.projects (real entity query — never inject mock items)
  let projects: HomeProjectsModel = { ...legacy.projects, items: [] };
  const projSec = sectionMap.get('home.projects');
  if (projectRows.length > 0) {
    const mappedProjects: HomeProjectModel[] = projectRows.map((p, idx) => ({
      id: Number(p.id),
      entityId: `cic-project-${p.id}`,
      slug: p.alias ? String(p.alias) : String(p.id),
      type: 'services' as const,
      name: p.title || '',
      short: p.title || '',
      service: p.solution || (isEn ? 'Technical Consulting' : 'Tư vấn kỹ thuật'),
      client: p.customer_name ? `${p.customer_name}${p.location ? ` · ${p.location}` : ''}` : p.location || '',
      category: p.solution || p.sector || (isEn ? 'Flagship Project' : 'Dự án trọng điểm'),
      description: p.summary || p.tagline || '',
      img: normalizeImageUrl(p.image),
      location: p.location || '',
      tags:
        typeof p.technologies === 'string'
          ? p.technologies
              .split(',')
              .map((t: string) => t.trim())
              .filter(Boolean)
          : Array.isArray(p.technologies) && p.technologies.length > 0
          ? p.technologies
          : isEn
          ? ['BIM', 'Digital Twins', 'Infrastructure']
          : ['BIM', 'Digital Twins', 'Hạ tầng'],
      size: idx === 0 ? ('full' as const) : ('small' as const),
    }));
    projects = { ...projects, items: mappedProjects };
  }
  const projCfg = (projSec?.config ?? {}) as Record<string, unknown>;
  projects = {
    badge: typeof projCfg.badge === 'string' ? projCfg.badge : projects.badge,
    title: typeof projCfg.title === 'string' ? projCfg.title : projects.title,
    subtitle: typeof projCfg.subtitle === 'string' ? projCfg.subtitle : projects.subtitle,
    ctaLabel: typeof projCfg.ctaLabel === 'string' ? projCfg.ctaLabel : projects.ctaLabel,
    ctaUrl: typeof projCfg.ctaUrl === 'string' ? projCfg.ctaUrl : projects.ctaUrl,
    items: projects.items,
  };

  // 7. home.events (real entity query — never inject mock items)
  let events: HomeEventsModel = { ...(legacy.events ?? {}), upcomingEvents: [], pastEvents: [] };
  const eventSec = sectionMap.get('home.events');
  if (eventRows.length > 0) {
    const mappedEvents: HomeEventItemModel[] = eventRows.map((e) => {
      const isPast = e.time_event ? new Date(e.time_event).getTime() < Date.now() : false;
      const startIso = e.time_event instanceof Date ? e.time_event.toISOString() : e.time_event ? String(e.time_event) : '';
      const endIso = e.end_time instanceof Date ? e.end_time.toISOString() : e.end_time ? String(e.end_time) : '';
      const startParts = formatVietnamDateTimeParts(startIso);
      const endParts = formatVietnamDateTimeParts(endIso);
      const formattedTime = startParts
        ? endParts && endParts.date === startParts.date && endParts.time !== startParts.time
          ? `${startParts.time} - ${endParts.time}`
          : startParts.time
        : '08:30 - 16:30';
      return {
        id: Number(e.id),
        slug: e.alias ? String(e.alias) : String(e.id),
        title: e.title || '',
        date: formatDate(e.time_event),
        time: formattedTime,
        loc: e.place || (isEn ? 'CIC Technology Convention Center' : 'Trung tâm Hội thảo CIC'),
        attendees: isPast
          ? isEn
            ? '300+ Attendees'
            : '300+ Khách mời'
          : isEn
          ? '500+ Attendees'
          : '500+ Khách mời',
        isPast,
        img: normalizeImageUrl(e.image),
        desc: e.summary || '',
        ctaUrl:
          e.link_dangky ||
          (e.alias
            ? isEn
              ? `/en/events/${e.alias}`
              : `/events/${e.alias}`
            : isEn
            ? `/en/events/${e.id}`
            : `/events/${e.id}`),
      };
    });
    events = { ...events, upcomingEvents: mappedEvents, pastEvents: [] };
  }
  const eventCfg = (eventSec?.config ?? {}) as Record<string, unknown>;
  events = {
    badge: typeof eventCfg.badge === 'string' ? eventCfg.badge : events.badge,
    title: typeof eventCfg.title === 'string' ? eventCfg.title : events.title,
    subtitle: typeof eventCfg.subtitle === 'string' ? eventCfg.subtitle : events.subtitle,
    ctaLabel: typeof eventCfg.ctaLabel === 'string' ? eventCfg.ctaLabel : isEn ? 'Explore Events' : 'Xem sự kiện',
    ctaUrl: typeof eventCfg.ctaUrl === 'string' ? eventCfg.ctaUrl : isEn ? '/en/events' : '/events',
    upcomingEvents: events.upcomingEvents,
    pastEvents: events.pastEvents,
  };

  // 8. home.news (real entity query — never inject mock items)
  let news: HomeNewsModel = { ...(legacy.news ?? {}), items: [] };
  const newsSec = sectionMap.get('home.news');
  if (rawNews.length > 0) {
    const mappedNews: HomeNewsItemModel[] = rawNews.map((n) => ({
      id: Number(n.id),
      title: n.title || '',
      category: n.category_name || (isEn ? 'Technology News' : 'Tin tức công nghệ'),
      date: formatDate(n.start_time || n.created_time),
      readTime: isEn ? '5 min read' : '5 phút đọc',
      author: isEn ? 'CIC Editorial Team' : 'Ban biên tập CIC',
      desc: n.summary || '',
      img: normalizeImageUrl(n.image),
      featured: false,
      slug: n.alias ? String(n.alias) : undefined,
    }));
    news = { ...news, items: mappedNews };
  }
  const newsCfg = (newsSec?.config ?? {}) as Record<string, unknown>;
  news = {
    badge: typeof newsCfg.badge === 'string' ? newsCfg.badge : news.badge,
    title: typeof newsCfg.title === 'string' ? newsCfg.title : news.title,
    subtitle: typeof newsCfg.subtitle === 'string' ? newsCfg.subtitle : news.subtitle,
    ctaLabel: typeof newsCfg.ctaLabel === 'string' ? newsCfg.ctaLabel : news.ctaLabel,
    ctaUrl: typeof newsCfg.ctaUrl === 'string' ? newsCfg.ctaUrl : news.ctaUrl,
    items: news.items,
  };

  // 9. home.partners
  let partners: HomePartnersModel = legacy.partners ?? { items: [] };
  const partnersSec = sectionMap.get('home.partners');
  if (partnersSec && partnersSec.config) {
    const cfg = partnersSec.config as Record<string, unknown>;
    const rawItems = Array.isArray(cfg.items) ? cfg.items : [];
    const items: readonly HomePartnerItemModel[] =
      rawItems.length > 0
        ? rawItems.map((item: Record<string, unknown>, idx: number) => {
            const logo = normalizeImageUrl(item.logo || item.imageId || item.image);
            const group = item.group === 'client' ? 'client' : item.group === 'partner' ? 'partner' : undefined;
            return {
              id: typeof item.id === 'string' ? item.id : `partner-${idx + 1}`,
              name: typeof item.name === 'string' ? item.name : '',
              logo,
              imageId: typeof item.imageId === 'string' && item.imageId ? item.imageId : (logo || undefined),
              link: typeof item.link === 'string' ? item.link : undefined,
              group,
            };
          })
        : partners.items;
    partners = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : partners.badge,
      title: typeof cfg.title === 'string' ? cfg.title : partners.title,
      subtitle: typeof cfg.subtitle === 'string' ? cfg.subtitle : partners.subtitle,
      items,
    };
  }

  // 10. home.contact_cta
  let contactCta: HomeContactCtaModel = legacy.contactCta ?? {
    title: 'Sẵn sàng kiến tạo Tương lai số',
  };
  const ctaSec = sectionMap.get('home.contact_cta');
  if (ctaSec && ctaSec.config) {
    const cfg = ctaSec.config as Record<string, unknown>;
    contactCta = {
      badge: typeof cfg.badge === 'string' ? cfg.badge : contactCta.badge,
      title: typeof cfg.title === 'string' ? cfg.title : contactCta.title,
      description: typeof cfg.description === 'string' ? cfg.description : contactCta.description,
      phone: typeof cfg.phone === 'string' ? cfg.phone : contactCta.phone,
      email: typeof cfg.email === 'string' ? cfg.email : contactCta.email,
      workingHours: typeof cfg.workingHours === 'string' ? cfg.workingHours : contactCta.workingHours,
      formId: typeof cfg.formId === 'string' ? cfg.formId : contactCta.formId,
      submitLabel: typeof cfg.submitLabel === 'string' ? cfg.submitLabel : contactCta.submitLabel,
    };
  }

  const orderedSections = [...(publishedRev?.sections ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const sectionOrder = orderedSections.map((s) => s.sectionKey);
  const hiddenSectionKeys = orderedSections
    .filter((s) => (s.config as Record<string, unknown> | undefined)?._visible === false)
    .map((s) => s.sectionKey);

  const result: HomePageModel = {
    hero,
    intro,
    stats,
    awards,
    ecosystem,
    developedSoftware,
    projects,
    events,
    news,
    partners,
    contactCta,
    hiddenSectionKeys,
    sectionOrder,
  };
  return result;
}
