import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

const AI_CRAWLER_DIRECTIVES = [
  'User-agent: GPTBot',
  'Allow: /',
  'Disallow: /cms',
  'Disallow: /api/',
  '',
  'User-agent: OAI-SearchBot',
  'Allow: /',
  'Disallow: /cms',
  'Disallow: /api/',
  '',
  'User-agent: ClaudeBot',
  'Allow: /',
  'Disallow: /cms',
  'Disallow: /api/',
  '',
  'User-agent: PerplexityBot',
  'Allow: /',
  'Disallow: /cms',
  'Disallow: /api/',
  '',
  'User-agent: Google-Extended',
  'Allow: /',
  'Disallow: /cms',
  'Disallow: /api/',
].join('\n');

function normalizeRobotsTxt(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    // Remove any stale or non-canonical Sitemap directives; we append the canonical one below
    .filter((line) => !/^\s*sitemap\s*:/i.test(line));

  const lowered = lines.map((line) => line.trim().toLowerCase());
  const hasDisallowCms = lowered.some((line) => line === 'disallow: /cms' || line === 'disallow: /cms/');
  const hasDisallowApi = lowered.some((line) => line === 'disallow: /api' || line === 'disallow: /api/');
  const hasDisallowIndexPhp = lowered.some((line) => line === 'disallow: /index.php');

  if (!hasDisallowCms) {
    lines.push('Disallow: /cms');
  }
  if (!hasDisallowApi) {
    lines.push('Disallow: /api/');
  }
  if (!hasDisallowIndexPhp) {
    lines.push('Disallow: /index.php');
  }

  const hasAiBots = lowered.some((line) => line === 'user-agent: gptbot');
  const body = lines.join('\n').trim();
  return `${body}${hasAiBots ? '' : `\n\n${AI_CRAWLER_DIRECTIVES}`}\n\nSitemap: ${CANONICAL_SITE_URL}/sitemap.xml\n`;
}

export async function GET() {
  try {
    const settings = await getPublicSystemSettings('vi');
    const dbRobots = settings.values.robots_txt?.trim();
    if (dbRobots) {
      return new Response(normalizeRobotsTxt(dbRobots), {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }
  } catch (error) {
    console.error('Failed to load robots.txt from system settings:', error);
  }

  const fallbackRobots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cms',
    'Disallow: /api/',
    'Disallow: /index.php',
    '',
    AI_CRAWLER_DIRECTIVES,
    '',
    `Sitemap: ${CANONICAL_SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');

  return new Response(fallbackRobots, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
