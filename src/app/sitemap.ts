import type { MetadataRoute } from 'next';
import { getPublicSitemapUrls } from '@/features/function-seo/server/queries';

import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const entries = await getPublicSitemapUrls(CANONICAL_SITE_URL);

    return entries.map((entry) => ({
      url: entry.url,
      lastModified: entry.lastModified,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      ...(entry.alternates ? { alternates: entry.alternates } : {}),
    }));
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
