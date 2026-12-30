import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd } from '@/features/seo/components';
import { loadEmbedFormPageData } from '@/features/embed-form/server/loadEmbedFormContext';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import {
  buildEmbedFormPageHref,
  EMBED_FORM_ENTITY_LABELS,
} from '@/shared/embedFormContract';
import { EmbedFormPageView } from './EmbedFormPageView';

export async function buildEmbedFormRouteMetadata(params: {
  locale: 'vi' | 'en';
  ctaCode: string;
  entityType?: string | null;
  slug?: string | null;
}): Promise<Metadata> {
  const data = await loadEmbedFormPageData(params);
  if (!data) notFound();

  const viPath = buildEmbedFormPageHref({
    locale: 'vi',
    ctaCode: data.cta.code,
    entityType: data.entity?.entityType,
    slug: data.entity?.slug,
  });
  const enPath = buildEmbedFormPageHref({
    locale: 'en',
    ctaCode: data.cta.code,
    entityType: data.entity?.entityType,
    slug: data.entity?.slug,
  });

  const title = data.entity
    ? `${data.cta.pageTitle} — ${data.entity.title}`
    : data.cta.pageTitle;
  const description =
    data.entity?.summary || data.cta.description || data.cta.pageTitle;

  return buildPublicPageMetadata({
    locale: params.locale,
    title,
    description,
    path: params.locale === 'en' ? enPath : viPath,
    image: data.entity?.image ?? undefined,
    imageAlt: data.entity?.title ?? data.cta.pageTitle,
    noIndex: true,
    alternatePaths: { vi: viPath, en: enPath },
  });
}

export async function renderEmbedFormRoute(params: {
  locale: 'vi' | 'en';
  ctaCode: string;
  entityType?: string | null;
  slug?: string | null;
}) {
  const data = await loadEmbedFormPageData(params);
  if (!data) notFound();

  const isEn = params.locale === 'en';
  const breadcrumbItems: { name: string; url?: string }[] = [
    { name: isEn ? 'Home' : 'Trang chủ', url: isEn ? '/en' : '/' },
  ];

  if (data.entity) {
    const labels = EMBED_FORM_ENTITY_LABELS[data.entity.entityType];
    const prefix = isEn ? '/en' : '';
    breadcrumbItems.push({
      name: isEn ? labels.listEn : labels.listVi,
      url: `${prefix}/${data.entity.entityType}`,
    });
    breadcrumbItems.push({
      name: data.entity.title,
      url: `${prefix}/${data.entity.entityType}/${encodeURIComponent(data.entity.slug)}`,
    });
  }

  breadcrumbItems.push({ name: data.cta.pageTitle });

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <EmbedFormPageView data={data} />
    </>
  );
}
