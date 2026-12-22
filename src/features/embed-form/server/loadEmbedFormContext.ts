import 'server-only';
import { getCtaByCode } from '@/features/cta/server/queries';
import { getPublishedNewsBySlug } from '@/features/news/server/queries';
import { getPublishedEventBySlug } from '@/features/events/server/queries';
import { getPublishedServiceBySlug } from '@/features/services/server/queries';
import { getPublishedProductBySlugForReference } from '@/features/products/server/queries';
import { getPublishedProjectBySlug } from '@/features/projects/server/queries';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import {
  isValidEmbedFormKey,
  normalizeEmbedFormKey,
  resolveEmbedFormEntityType,
  type EmbedFormEntityType,
} from '@/shared/embedFormContract';

export interface EmbedFormEntityContext {
  entityType: EmbedFormEntityType;
  id: string;
  slug: string;
  title: string;
  summary?: string | null;
  image?: string | null;
  metaLabel?: string | null;
  dateLabel?: string | null;
}

export interface LoadedEmbedFormPageData {
  locale: 'vi' | 'en';
  cta: {
    id: string;
    code: string;
    displayText: string;
    description?: string;
    embedFormKey: string;
    pageTitle: string;
  };
  entity: EmbedFormEntityContext | null;
  support: {
    hotline: string;
    email: string;
    workingHours?: string;
  };
}

function formatDate(value: string | null | undefined, locale: 'vi' | 'en'): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: locale === 'en' ? 'short' : '2-digit',
    year: 'numeric',
  }).format(date);
}

async function resolveEntityContext(
  entityType: EmbedFormEntityType,
  rawSlug: string,
  locale: 'vi' | 'en',
): Promise<EmbedFormEntityContext | null> {
  const slug = rawSlug.trim();
  if (!slug) return null;

  switch (entityType) {
    case 'news': {
      let item = await getPublishedNewsBySlug(slug, locale);
      if (!item && /-n\d+$/i.test(slug)) {
        item = await getPublishedNewsBySlug(slug.replace(/-n\d+$/i, ''), locale);
      }
      if (!item) return null;
      return {
        entityType: 'news',
        id: item.id,
        slug: item.slug || slug,
        title: item.title,
        summary: item.summary,
        image: item.image,
        metaLabel: item.categoryName,
        dateLabel: formatDate(item.date, locale),
      };
    }
    case 'events': {
      const event = await getPublishedEventBySlug(slug, locale);
      if (!event) return null;
      return {
        entityType: 'events',
        id: event.id,
        slug: event.slug || slug,
        title: event.title,
        summary: event.summary || event.chuDe,
        image: event.image,
        metaLabel: event.place || null,
        dateLabel: event.timeEvent ? formatDate(event.timeEvent, locale) : null,
      };
    }
    case 'services': {
      const service = await getPublishedServiceBySlug(slug, locale);
      if (!service) return null;
      return {
        entityType: 'services',
        id: service.id,
        slug: service.slug || slug,
        title: service.title,
        summary: service.summary,
        image: service.image,
        metaLabel: null,
        dateLabel: null,
      };
    }
    case 'products': {
      const product = await getPublishedProductBySlugForReference(slug, locale);
      if (!product) return null;
      return {
        entityType: 'products',
        id: String(product.id),
        slug: product.slug || slug,
        title: product.name,
        summary: product.desc,
        image: product.img,
        metaLabel: product.brand || product.field || null,
        dateLabel: null,
      };
    }
    case 'projects': {
      const project = await getPublishedProjectBySlug(slug, locale);
      if (!project) return null;
      return {
        entityType: 'projects',
        id: project.id,
        slug: project.slug || slug,
        title: project.title,
        summary: project.summary || project.tagline,
        image: project.image,
        metaLabel: project.sector || project.customerName || null,
        dateLabel: project.timeDisplay || null,
      };
    }
  }
}

export async function loadEmbedFormPageData(params: {
  locale: 'vi' | 'en';
  ctaCode: string;
  entityType?: string | null;
  slug?: string | null;
}): Promise<LoadedEmbedFormPageData | null> {
  let decodedCode = params.ctaCode;
  try {
    decodedCode = decodeURIComponent(params.ctaCode).trim();
  } catch {
    decodedCode = params.ctaCode.trim();
  }
  if (!decodedCode) return null;

  const cta = await getCtaByCode(params.locale, decodedCode);
  if (!cta || cta.status !== 'active' || cta.actionType !== 'embed_form_page') {
    return null;
  }

  const rawKey =
    typeof cta.actionConfig?.embedFormKey === 'string'
      ? cta.actionConfig.embedFormKey
      : '';
  const embedFormKey = normalizeEmbedFormKey(rawKey);
  if (!isValidEmbedFormKey(embedFormKey)) {
    return null;
  }

  let entity: EmbedFormEntityContext | null = null;
  if (params.entityType != null && params.slug != null) {
    const entityType = resolveEmbedFormEntityType(params.entityType);
    if (!entityType) return null;

    let decodedSlug = params.slug;
    try {
      decodedSlug = decodeURIComponent(params.slug).trim();
    } catch {
      decodedSlug = params.slug.trim();
    }
    entity = await resolveEntityContext(entityType, decodedSlug, params.locale);
    if (!entity && params.locale === 'en') {
      entity = await resolveEntityContext(entityType, decodedSlug, 'vi');
    }
    if (!entity) return null;
  }

  const settings = await getPublicSystemSettings(params.locale);
  const headOffice = settings.branches
    .filter((b) => b.published)
    .sort((a, b) => a.ordering - b.ordering)[0];

  const customTitle =
    typeof cta.actionConfig?.embedFormTitle === 'string'
      ? cta.actionConfig.embedFormTitle.trim()
      : '';

  return {
    locale: params.locale,
    cta: {
      id: cta.id,
      code: cta.code,
      displayText: cta.displayText,
      description: cta.description,
      embedFormKey,
      pageTitle: customTitle || cta.displayText,
    },
    entity,
    support: {
      hotline:
        settings.values.tel?.trim() ||
        headOffice?.phone?.trim() ||
        '024 3976 1381',
      email:
        settings.values.public_email?.trim() ||
        headOffice?.email?.trim() ||
        'info@cic.com.vn',
      workingHours: headOffice?.workingHours?.trim() || undefined,
    },
  };
}
