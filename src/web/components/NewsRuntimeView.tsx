'use client';

import { useRouter } from 'next/navigation';
import type { EventItem, Product } from '@/shared/types';
import type { DetailedNewsItem, NewsRelatedProject, PublicNewsCategoryItem } from '../features/news/types';
import { NewsListView } from '../features/news/components/list/NewsListView';
import { NewsDetailView } from '../features/news/components/detail/NewsDetailView';
import { useI18n } from '@/shared/i18n';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { resolveProductPublicLink } from '@/shared/lib/productExternalLink';
import { isShareholderCategory as isShareholderCat } from '@/web/features/news/newsCategoryMatch';
import { buildConsultationHref, buildNewsConsultationHref } from '@/web/utils/publicLinks';
import type { NewsUrlFilters } from '@/web/utils/catalogFilterUrl';

export interface DatabaseNewsItem {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  content: string;
  image: string | null;
  video: string | null;
  fileUpload: string | null;
  date: string;
  views: number;
  categoryId?: string | null;
  category: string;
  categoryName: string;
  tags: string[];
  productsRelated: string[];
  newsRelated: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeyword: string | null;
  isHot: boolean;
  showInHomepage?: boolean;
  ordering?: number;
}

const videoFor = (html: string | null, locale: string = 'vi') => {
  if (!html) return undefined;
  const source = html.match(/src=["']([^"']+)["']/i)?.[1] ?? (/^https?:\/\//i.test(html.trim()) ? html.trim() : '');
  return source ? { title: locale === 'en' ? 'Article Video' : 'Video bài viết', embedUrl: source, thumbnail: '' } : undefined;
};

const shortDate = (value: string, locale: string = 'vi') => {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? value
    : new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
        day: '2-digit',
        month: locale === 'en' ? 'short' : '2-digit',
        year: 'numeric',
      }).format(date);
};

const mapItem = (item: DatabaseNewsItem, locale: string = 'vi'): DetailedNewsItem => {
  const isShareholder = isShareholderCat(item.category, item.categoryName);
  return {
    id: item.id,
    slug: item.slug,
    category: item.category || 'tin-cong-ty',
    categoryName: decodeHtmlEntities(item.categoryName) || (locale === 'en' ? 'News' : 'Tin tức'),
    categoryId: item.categoryId ?? undefined,
    title: decodeHtmlEntities(item.title),
    date: shortDate(item.date, locale),
    rawDate: item.date,
    shortDesc: decodeHtmlEntities(item.summary),
    img: item.image ?? '',
    views: item.views,
    tags: item.tags,
    contentMarkdown: item.content,
    gallery: item.image ? [item.image] : [],
    video: videoFor(item.video, locale),
    attachments: item.fileUpload ? [{ title: locale === 'en' ? 'Attached Document' : 'Tài liệu đính kèm', size: '', url: item.fileUpload }] : [],
    relatedProductIds: item.productsRelated.map(Number).filter(Number.isFinite),
    relatedArticleIds: item.newsRelated,
    seoTitle: item.seoTitle ?? undefined,
    seoDesc: item.seoDescription ?? undefined,
    seoKeywords: item.seoKeyword?.split(',').map((value) => value.trim()).filter(Boolean),
    isHot: item.isHot,
    ordering: item.ordering ?? 0,
    docType: isShareholder ? item.categoryName : undefined,
    year: isShareholder && item.date ? new Date(item.date).getFullYear() : undefined,
    pdfUrl: isShareholder ? item.fileUpload ?? undefined : undefined,
  };
};

type RuntimeProduct = Product & { slug: string };

export interface NewsRuntimeViewProps {
  items: DatabaseNewsItem[];
  categories?: PublicNewsCategoryItem[];
  products: RuntimeProduct[];
  relatedProjects?: NewsRelatedProject[];
  relatedEvents?: EventItem[];
  initialSlug?: string;
  initialCategory?: string | null;
  initialFilters?: NewsUrlFilters;
}

export function NewsRuntimeView({
  items,
  categories = [],
  products,
  relatedProjects = [],
  relatedEvents = [],
  initialSlug,
  initialCategory,
  initialFilters,
}: NewsRuntimeViewProps) {
  const router = useRouter();
  const { locale } = useI18n();

  const newsBase = locale === 'en' ? '/en/news' : '/news';
  const projectsBase = locale === 'en' ? '/en/projects' : '/projects';
  const eventsBase = locale === 'en' ? '/en/events' : '/events';
  const homePath = locale === 'en' ? '/en' : '/';
  const consultationPath = buildConsultationHref(locale);

  const mappedItems = items.map((item) => mapItem(item, locale));

  if (initialSlug) {
    const targetSlug = decodeURIComponent(initialSlug).trim().toLowerCase();
    const activeItem =
      mappedItems.find((_, idx) => {
        const itemSlug = decodeURIComponent(items[idx]?.slug || '').trim().toLowerCase();
        return itemSlug === targetSlug || items[idx]?.id === initialSlug;
      }) || mappedItems[0];
    if (activeItem) {
      return (
        <NewsDetailView
          article={activeItem}
          items={mappedItems}
          relatedProducts={products}
          relatedProjects={relatedProjects}
          relatedEvents={relatedEvents}
          onBackToList={() => router.push(newsBase)}
          onSelectNews={(id: string) => {
            const target = items.find((item) => item.id === id);
            if (target) router.push(`${newsBase}/${target.slug}`);
          }}
          onNavigateHome={() => router.push(homePath)}
          onNavigateToProduct={(id) => {
            const target = products.find(
              (product) => String(product.id) === String(id) || product.slug === String(id),
            );
            const resolved = resolveProductPublicLink(
              target ?? { id },
              locale,
            );
            if (resolved.isExternal) {
              window.open(resolved.href, '_blank', 'noopener,noreferrer');
            } else {
              router.push(resolved.href);
            }
          }}
          onNavigateToProject={(projectId) => {
            router.push(`${projectsBase}/${projectId}`);
          }}
          onNavigateToEvent={(eventId) => {
            router.push(`${eventsBase}/${eventId}`);
          }}
          onOpenConsultation={() =>
            router.push(buildNewsConsultationHref(locale, activeItem.slug || activeItem.id))
          }
        />
      );
    }
  }

  return (
    <NewsListView
      items={mappedItems}
      categories={categories}
      initialCategory={initialCategory || 'all'}
      initialFilters={initialFilters}
      syncUrl={!initialSlug}
      onSelectNews={(id: string) => {
        const target = items.find((item) => item.id === id);
        if (target) router.push(`${newsBase}/${target.slug}`);
      }}
      onOpenConsultation={() => router.push(consultationPath)}
    />
  );
}
