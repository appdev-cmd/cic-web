import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeMediaUrl } from '@/shared/lib/content';
import type { ServiceLocale } from '../types';
import {
  resolveServiceDomainKey,
  type ServicesPageCtaOption,
} from '../domain/serviceCatalogContract';
import {
  serviceLayoutModeSchema,
  serviceThemeAccentSchema,
  serviceVisualPresetSchema,
} from '../domain/serviceLandingContract';
import { getCmsServicesPageConfig } from './pageConfig';

interface RawCtaOptionRow {
  id: number | string;
  workspace: string;
  code: string;
  admin_name: string;
  display_text: string;
  action_type: string;
  action_config: Record<string, unknown> | null;
  status: string;
  form_code: string | null;
  form_title: string | null;
}

export async function getCmsServices(locale: ServiceLocale) {
  const sql = getPostgresClient();
  const isEn = locale === 'en';
  const [rows, products, activity, pageConfig, ctaRows] = await Promise.all([
    sql.unsafe(
      `SELECT s.id,s.title,s.alias,s.summary,s.content,s.tags,s.category_name,s.image,s.seo_title,s.seo_keyword,s.seo_description,s.title_en,s.alias_en,s.summary_en,s.content_en,s.seo_title_en,s.seo_keyword_en,s.seo_description_en,s.layout_mode,s.theme_accent,s.card_visual_preset,s.landing_config,s.landing_config_en,s.published,s.ordering,s.created_time,s.updated_time,(SELECT array_agg(product_id ORDER BY ordering,product_id) FROM cic_services_products_rel WHERE service_id=s.id) related_product_ids FROM cic_services s ORDER BY coalesce(s.updated_time, s.created_time) DESC NULLS LAST, s.ordering, s.id`
    ),
    sql.unsafe(
      `SELECT id,name,name_en,alias,alias_en,image,published FROM cic_products WHERE name NOT ILIKE '[Du lieu da bi xoa%' ORDER BY name,id`
    ),
    sql`SELECT id,entity_id,entity_title,actor_label,action_code,occurred_at FROM cic_activity_logs WHERE entity_type='service' AND workspace=${locale} ORDER BY occurred_at DESC LIMIT 200`,
    getCmsServicesPageConfig(),
    sql<RawCtaOptionRow[]>`
      SELECT
        c.id,
        c.workspace,
        c.code,
        c.admin_name,
        c.display_text,
        c.action_type,
        c.action_config,
        c.status,
        f.code AS form_code,
        f.title AS form_title
      FROM cic_ctas c
      LEFT JOIN cic_forms f ON f.id = c.form_id AND f.deleted_at IS NULL
      WHERE c.deleted_at IS NULL
      ORDER BY
        CASE WHEN c.status = 'active' THEN 0 ELSE 1 END ASC,
        c.is_system DESC,
        c.admin_name ASC,
        c.id ASC
    `,
  ]);

  const ctaOptionsByLocale: { vi: ServicesPageCtaOption[]; en: ServicesPageCtaOption[] } = {
    vi: [],
    en: [],
  };
  for (const cta of ctaRows) {
    const rawUrl =
      cta.action_config && typeof cta.action_config.url === 'string'
        ? cta.action_config.url.trim()
        : null;
    const option: ServicesPageCtaOption = {
      id: String(cta.id),
      code: String(cta.code || '').trim(),
      adminName: String(cta.admin_name || '').trim(),
      displayText: String(cta.display_text || '').trim(),
      actionType: String(cta.action_type || '').trim(),
      formCode: cta.form_code ? String(cta.form_code).trim() : null,
      formTitle: cta.form_title ? String(cta.form_title).trim() : null,
      targetUrl: rawUrl || null,
      status: String(cta.status || 'draft'),
    };
    if (cta.workspace === 'en') {
      ctaOptionsByLocale.en.push(option);
    } else if (cta.workspace === 'vi') {
      ctaOptionsByLocale.vi.push(option);
    }
  }

  const pick = (enVal: unknown, viVal: unknown) => {
    if (isEn) {
      const enStr = String(enVal ?? '').trim();
      if (enStr) return enStr;
    }
    return String(viVal ?? '');
  };

  return {
    pageConfig,
    ctaOptionsByLocale,
    services: rows.map((r: Record<string, unknown>) => {
      const resolvedTitle = pick(r.title_en, r.title);
      const resolvedSlug = pick(r.alias_en, r.alias);
      const rawTags = String(r.tags ?? '');
      return {
        id: String(r.id),
        title: resolvedTitle,
        slug: resolvedSlug,
        summary: pick(r.summary_en, r.summary),
        tags: rawTags,
        category_key: resolveServiceDomainKey(
          {
            categoryKey: String(r.category_name ?? ''),
            slug: resolvedSlug,
            title: resolvedTitle,
            tags: rawTags.split(',').map((t) => t.trim()).filter(Boolean),
          },
          pageConfig.domains,
        ),
        description: pick(r.content_en, r.content),
      thumbnail_url: normalizeMediaUrl(String(r.image ?? '')),
      meta_title: pick(r.seo_title_en, r.seo_title),
      meta_description: pick(r.seo_description_en, r.seo_description),
      meta_keywords: pick(r.seo_keyword_en, r.seo_keyword),
      title_en: String(r.title_en ?? ''),
      alias_en: String(r.alias_en ?? ''),
      summary_en: String(r.summary_en ?? ''),
      content_en: String(r.content_en ?? ''),
      seo_title_en: String(r.seo_title_en ?? ''),
      seo_keyword_en: String(r.seo_keyword_en ?? ''),
      seo_description_en: String(r.seo_description_en ?? ''),
      layout_mode: serviceLayoutModeSchema.safeParse(String(r.layout_mode ?? 'article').trim()).data ?? 'article',
      theme_accent: serviceThemeAccentSchema.safeParse(String(r.theme_accent ?? 'orange').trim()).data ?? 'orange',
      card_visual_preset: serviceVisualPresetSchema.safeParse(String(r.card_visual_preset ?? 'image').trim()).data ?? 'image',
      landing_config: String(r.landing_config ?? ''),
      landing_config_en: String(r.landing_config_en ?? ''),
      editorial_status: r.published === true || r.published === 1 ? ('published' as const) : ('draft' as const),
      display_order: Number(r.ordering ?? 0),
      created_at: r.created_time ? new Date(String(r.created_time)).toISOString() : '',
      updated_at: r.updated_time ? new Date(String(r.updated_time)).toISOString() : '',
      related_product_ids: Array.isArray(r.related_product_ids) ? r.related_product_ids.map(String) : [],
      };
    }),
    productOptions: products.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      label: pick(r.name_en, r.name ?? r.alias ?? r.id),
      image: normalizeMediaUrl(String(r.image ?? '')),
      published: r.published === true,
    })),
    activityLogs: activity.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      service_id: String(r.entity_id),
      user_name: String(r.actor_label ?? 'Hệ thống'),
      action_type: String(r.action_code).endsWith('.created')
        ? ('create' as const)
        : String(r.action_code).endsWith('.status_changed')
        ? ('publish' as const)
        : ('update' as const),
      description: String(r.action_code),
      created_at: r.occurred_at ? new Date(String(r.occurred_at)).toISOString() : '',
    })),
    versions: [],
    usedByReferences: [],
    relatedContacts: [],
  };
}
