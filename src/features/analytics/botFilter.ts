const BOT_USER_AGENT_REGEX =
  /bot|crawler|spider|slurp|mediapartners|adsbot|bingpreview|facebookexternalhit|facebot|zalo|telegrambot|twitterbot|linkedinbot|whatsapp|slackbot|discordbot|pinterest|applebot|yandex|baidu|duckduckbot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|oai-searchbot|chatgpt-user|claudebot|anthropic-ai|perplexitybot|ccbot|cohere-ai|headlesschrome|playwright|puppeteer|phantomjs|selenium|lighthouse|pagespeed|gtmetrix|curl\/|wget\/|python-requests|python-urllib|axios\/|node-fetch|go-http-client|java\/|okhttp|postmanruntime|insomnia/i;

interface HeaderLookup {
  get(name: string): string | null;
}

/**
 * Filters known search crawlers, AI scrapers, social link-preview fetchers,
 * headless automation tools, and browser speculative prefetches.
 */
export function isLikelyAutomatedTraffic(headers: HeaderLookup): boolean {
  const userAgent = (headers.get('user-agent') ?? '').trim();
  if (!userAgent || userAgent.length < 12) return true;
  if (BOT_USER_AGENT_REGEX.test(userAgent)) return true;

  // Reject speculative browser prefetch / prerender requests
  const purpose = (headers.get('sec-purpose') ?? headers.get('purpose') ?? '').toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return true;

  return false;
}
