import { NextResponse, type NextRequest } from 'next/server';

import {
  buildSafeRedirectDestination,
  matchActiveRedirect,
} from '@/features/function-seo/server/redirectCache';
import { refreshSupabaseSession } from '@/server/supabase/proxy';

const REDIRECT_BYPASS_PREFIXES = ['/cms', '/api', '/auth', '/_next'];
const REDIRECT_BYPASS_EXACT = new Set(['/sitemap.xml', '/robots.txt', '/favicon.ico']);

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (
    !REDIRECT_BYPASS_EXACT.has(pathname) &&
    !REDIRECT_BYPASS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    const rule = await matchActiveRedirect(pathname);
    if (rule) {
      const destination = buildSafeRedirectDestination(rule.targetPath, request.url);
      if (destination) {
        return NextResponse.redirect(destination, rule.statusCode);
      }
    }
  }

  const isEn = pathname === '/en' || pathname.startsWith('/en/');
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', isEn ? 'en' : 'vi');

  if (pathname.startsWith('/cms') || pathname.startsWith('/auth') || pathname.startsWith('/api/auth')) {
    return refreshSupabaseSession(request);
  }
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
