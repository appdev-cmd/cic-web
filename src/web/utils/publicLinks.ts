export type PublicLinkLocale = 'vi' | 'en';

export type PublicDetailSection = 'products' | 'services' | 'projects' | 'news' | 'events';

export function getPublicLocalePrefix(locale: string): '' | '/en' {
  return locale === 'en' ? '/en' : '';
}

export function buildPublicDetailHref(
  locale: string,
  section: PublicDetailSection,
  slugOrId: string | number | null | undefined,
): string {
  const prefix = getPublicLocalePrefix(locale);
  const cleaned = String(slugOrId ?? '').trim();
  if (!cleaned) {
    return `${prefix}/${section}`;
  }
  return `${prefix}/${section}/${encodeURIComponent(cleaned)}`;
}

export function buildEventRegistrationHref(
  locale: string,
  slugOrId: string | number | null | undefined,
): string {
  const prefix = getPublicLocalePrefix(locale);
  const cleaned = String(slugOrId ?? '').trim();
  if (!cleaned) {
    return `${prefix}/events`;
  }
  return `${prefix}/events/${encodeURIComponent(cleaned)}/register`;
}

export function buildConsultationHref(locale: string): string {
  return locale === 'en' ? '/en/consultation' : '/consultation';
}

export function buildNewsConsultationHref(
  locale: string,
  slugOrId?: string | number | null,
): string {
  const prefix = getPublicLocalePrefix(locale);
  const cleaned = String(slugOrId ?? '').trim();
  if (!cleaned) {
    return buildConsultationHref(locale);
  }
  return `${prefix}/news/${encodeURIComponent(cleaned)}/consultation`;
}

export function buildAboutTabHref(
  locale: string,
  tab: 'overview' | 'structure' | 'experience',
): string {
  if (locale === 'en') {
    if (tab === 'structure') return '/en/about?tab=structure';
    if (tab === 'experience') return '/en/about?tab=experience';
    return '/en/about';
  }
  if (tab === 'structure') return '/gioi-thieu/co-cau-to-chuc';
  if (tab === 'experience') return '/gioi-thieu/nang-luc-kinh-nghiem';
  return '/gioi-thieu';
}

export function buildLocalizedStaticHref(
  locale: string,
  viPath: string,
  enPath: string,
): string {
  return locale === 'en' ? enPath : viPath;
}

export function resolveLanguageSwitchHref(
  pathname: string | null | undefined,
  targetLang: PublicLinkLocale,
): string {
  const current = (pathname || '/').trim() || '/';
  if (targetLang === 'en') {
    if (current === '/') return '/en';
    if (current === '/gioi-thieu') return '/en/about';
    if (current === '/gioi-thieu/co-cau-to-chuc') return '/en/about?tab=structure';
    if (current === '/gioi-thieu/nang-luc-kinh-nghiem') return '/en/about?tab=experience';
    if (current === '/lien-he') return '/en/contact';
    if (current === '/tu-van') return '/en/consultation';
    if (current === '/en' || current.startsWith('/en/')) return current;
    return `/en${current}`;
  }
  if (current === '/en') return '/';
  if (current === '/en/about') return '/gioi-thieu';
  if (current.startsWith('/en/')) return current.replace(/^\/en/, '') || '/';
  return current;
}
