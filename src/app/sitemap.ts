import type { MetadataRoute } from 'next';
import { getPublicSitemapUrls } from '@/features/function-seo/server/queries';
import { getPublicServicesPageConfig } from '@/features/services/server/pageConfig';
import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const [entries, servicesConfig] = await Promise.all([
      getPublicSitemapUrls(CANONICAL_SITE_URL),
      getPublicServicesPageConfig('vi'),
    ]);

    const mappedEntries: MetadataRoute.Sitemap = entries.map((entry) => ({
      url: entry.url,
      lastModified: entry.lastModified,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      ...(entry.alternates ? { alternates: entry.alternates } : {}),
    }));

    const existingUrls = new Set(mappedEntries.map((entry) => entry.url));
    const groupEntries: MetadataRoute.Sitemap = [];
    for (const domain of servicesConfig.domains) {
      const viUrl = `${CANONICAL_SITE_URL}/services/${domain.slugVi}`;
      const enUrl = `${CANONICAL_SITE_URL}/en/services/${domain.slugEn}`;
      const languages = {
        vi: viUrl,
        en: enUrl,
        'x-default': viUrl,
      };
      if (!existingUrls.has(viUrl)) {
        groupEntries.push({
          url: viUrl,
          changeFrequency: 'weekly',
          priority: 0.75,
          alternates: { languages },
        });
      }
      if (!existingUrls.has(enUrl)) {
        groupEntries.push({
          url: enUrl,
          changeFrequency: 'weekly',
          priority: 0.65,
          alternates: { languages },
        });
      }
    }

    return [...mappedEntries, ...groupEntries];
  } catch (err) {
    console.warn('[sitemap] Database unavailable, falling back to core routes:', err);
    const now = new Date();
    const corePaths = ['/', '/en', '/gioi-thieu', '/news', '/events', '/products', '/services', '/projects', '/contact'];
    return corePaths.map((p) => ({
      url: `${CANONICAL_SITE_URL}${p === '/' ? '' : p}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: p === '/' ? 1 : 0.8,
    }));
  }
}
