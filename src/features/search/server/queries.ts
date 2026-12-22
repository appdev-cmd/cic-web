import 'server-only';
import { listPublishedProducts } from '@/features/products/server/queries';
import { listPublishedProjects } from '@/features/projects/server/queries';
import { listPublishedServices } from '@/features/services/server/queries';
import { listPublishedNews } from '@/features/news/server/queries';
import { listPublishedEvents } from '@/features/events/server/queries';
import { resolveProductPublicLink } from '@/shared/lib/productExternalLink';

export type SearchResult = {
  id: string;
  type: 'product' | 'project' | 'service' | 'news' | 'event';
  title: string;
  summary: string | null;
  href: string;
  isExternal?: boolean;
};

export async function searchPublishedContent(
  query: string,
  locale: 'vi' | 'en' = 'vi'
): Promise<SearchResult[]> {
  const keyword = query.trim().toLocaleLowerCase(locale);
  if (!keyword) return [];
  const prefix = locale === 'en' ? '/en' : '';
  const [products, projects, services, news, events] = await Promise.all([
    listPublishedProducts(locale),
    listPublishedProjects(locale),
    listPublishedServices(locale),
    listPublishedNews({ locale, query, pageSize: 30 }),
    listPublishedEvents(locale),
  ]);
  const results: SearchResult[] = [
    ...products.map((item) => {
      const link = resolveProductPublicLink(
        { id: item.id, slug: item.slug, landingPage: item.landingPage },
        locale,
      );
      return {
        id: item.id,
        type: 'product' as const,
        title: item.title,
        summary: item.summary,
        href: link.href,
        isExternal: link.isExternal,
      };
    }),
    ...projects.map((item) => ({
      id: item.id,
      type: 'project' as const,
      title: item.title,
      summary: item.summary,
      href: `${prefix}/projects/${item.slug}`,
    })),
    ...services.map((item) => ({
      id: item.id,
      type: 'service' as const,
      title: item.title,
      summary: item.summary,
      href: `${prefix}/services/${item.slug}`,
    })),
    ...news.items.map((item) => ({
      id: item.id,
      type: 'news' as const,
      title: item.title,
      summary: item.summary,
      href: `${prefix}/news/${item.slug}`,
    })),
    ...events.map((item) => ({
      id: item.id,
      type: 'event' as const,
      title: item.title,
      summary: item.summary,
      href: `${prefix}/events/${item.slug}`,
    })),
  ];
  return results
    .filter((item) => `${item.title} ${item.summary ?? ''}`.toLocaleLowerCase(locale).includes(keyword))
    .slice(0, 100);
}
