import { NextResponse, type NextRequest } from 'next/server';

import {
  resolveLegacyPathRedirect,
  resolveLegacyQueryRedirect,
  resolveProductExternalRedirect,
} from '@/features/function-seo/server/legacyUrlResolver';
import {
  buildSafeRedirectDestination,
  matchActiveRedirect,
} from '@/features/function-seo/server/redirectCache';
import { refreshSupabaseSession } from '@/server/supabase/proxy';
import { THANK_YOU_COOKIE_NAME, verifyThankYouToken } from '@/server/forms/thankYouGate';

const REDIRECT_BYPASS_PREFIXES = ['/cms', '/api', '/auth', '/_next', '/flipbook', '/en/flipbook'];
const REDIRECT_BYPASS_EXACT = new Set([
  '/sitemap.xml',
  '/robots.txt',
  '/llms.txt',
  '/llms-full.txt',
  '/favicon.ico',
  '/pdf.worker.min.mjs',
]);

function isNonProductionPreviewHost(rawHost: string | null): boolean {
  const host = (rawHost || '').split(',')[0]?.trim().toLowerCase().split(':')[0] || '';
  return host.endsWith('.vercel.app') || host.startsWith('staging.');
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (
    !REDIRECT_BYPASS_EXACT.has(pathname) &&
    !REDIRECT_BYPASS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    // 1. Legacy query-based routes (/index.php?module=..., /san-pham.html?linhvuc=...) first
    const queryTarget = await resolveLegacyQueryRedirect(pathname, request.nextUrl.searchParams);
    if (queryTarget) {
      const destination = new URL(queryTarget, request.url);
      if (destination.pathname !== pathname || destination.search !== request.nextUrl.search) {
        return NextResponse.redirect(destination, 301);
      }
    }

    // 2. CMS-managed redirect registry (cic_redirects + hit tracking)
    const rule = await matchActiveRedirect(pathname);
    if (rule) {
      const destination = buildSafeRedirectDestination(rule.targetPath, request.url);
      if (destination) {
        return NextResponse.redirect(destination, rule.statusCode);
      }
    }

    // 2b. External product landing pages (/products/:slug, /en/products/:slug) -> real HTTP 301
    const externalProductTarget = await resolveProductExternalRedirect(pathname);
    if (externalProductTarget) {
      const destination = buildSafeRedirectDestination(externalProductTarget, request.url);
      if (destination) {
        return NextResponse.redirect(destination, 301);
      }
    }

    // 3. Dynamic legacy cic.com.vn URL resolution (-n{id}, -p{id}, -s{id}, -k{id}, -cn/-cp/-c, -pageN, .html)
    const legacyTarget = await resolveLegacyPathRedirect(pathname, request.nextUrl.searchParams);
    if (legacyTarget) {
      const destination = buildSafeRedirectDestination(legacyTarget, request.url);
      if (destination) {
        return NextResponse.redirect(destination, 301);
      }
    }
  }

  const isEn = pathname === '/en' || pathname.startsWith('/en/');

  if (pathname === '/thank-you' || pathname === '/en/thank-you') {
    const rawThankYouToken = request.cookies.get(THANK_YOU_COOKIE_NAME)?.value;
    const verifiedThankYou = verifyThankYouToken(rawThankYouToken);
    if (!verifiedThankYou) {
      const previewParam = request.nextUrl.searchParams.get('preview');
      const isPreviewRequested = previewParam === '1' || previewParam === 'true';
      const hasCmsSessionCookie = request.cookies
        .getAll()
        .some((cookie) => cookie.name.startsWith('sb-'));
      if (!(isPreviewRequested && hasCmsSessionCookie)) {
        const redirectRes = NextResponse.redirect(new URL(isEn ? '/en' : '/', request.url), 307);
        redirectRes.headers.set('Cache-Control', 'no-store');
        return redirectRes;
      }
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', isEn ? 'en' : 'vi');

  if (pathname.startsWith('/cms') || pathname.startsWith('/auth') || pathname.startsWith('/api/auth')) {
    return refreshSupabaseSession(request);
  }
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  if (isNonProductionPreviewHost(request.headers.get('x-forwarded-host') || request.headers.get('host'))) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
