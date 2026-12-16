import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

import { getServerEnv } from '@/server/config/env';
import { createSupabaseRoutedFetch } from '@/server/supabase/fetch';

/**
 * Reads the JWT `exp` claim from the Supabase SSR auth cookie strictly as a
 * refresh-timing hint (never for authorization). If the access token still has
 * >5 minutes before expiry, the proxy skips its redundant network round-trip
 * and lets the downstream server guard perform the authoritative `getUser()`.
 */
function hasFreshSupabaseAccessToken(request: NextRequest, minRemainingSeconds = 300): boolean {
  try {
    const authCookies = request.cookies
      .getAll()
      .filter((c) => /^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/i.test(c.name));
    if (authCookies.length === 0) return false;

    const baseCookie = authCookies.find((c) => !/\.\d+$/.test(c.name));
    let rawValue = baseCookie?.value ?? '';
    if (!rawValue) {
      rawValue = authCookies
        .sort((a, b) => {
          const ai = Number(a.name.split('.').pop() ?? 0);
          const bi = Number(b.name.split('.').pop() ?? 0);
          return ai - bi;
        })
        .map((c) => c.value)
        .join('');
    }
    if (!rawValue) return false;

    let jsonText = rawValue;
    if (rawValue.startsWith('base64-')) {
      const b64 = rawValue.slice('base64-'.length).replace(/-/g, '+').replace(/_/g, '/');
      jsonText = Buffer.from(b64, 'base64').toString('utf8');
    } else if (rawValue.startsWith('%7B') || rawValue.startsWith('%5B')) {
      jsonText = decodeURIComponent(rawValue);
    }

    const parsed = JSON.parse(jsonText) as { access_token?: string } | [string, ...unknown[]];
    const accessToken = Array.isArray(parsed) ? parsed[0] : parsed?.access_token;
    if (typeof accessToken !== 'string') return false;

    const parts = accessToken.split('.');
    if (parts.length !== 3 || !parts[1]) return false;
    const payloadB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString('utf8')) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;

    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp - nowSeconds > minRemainingSeconds;
  } catch {
    return false;
  }
}

/** Refreshes the Supabase session cookie at the request boundary. */
export async function refreshSupabaseSession(request: NextRequest) {
  const env = getServerEnv();
  let response = NextResponse.next({ request });

  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (!hasAuthCookie) {
    return response;
  }

  // Avoid duplicate Supabase Auth network calls on /cms/* when the access token
  // is still fresh; server guards always execute authoritative `getUser()`.
  if (request.nextUrl.pathname.startsWith('/cms') && hasFreshSupabaseAccessToken(request, 300)) {
    return response;
  }

  const routedFetch = createSupabaseRoutedFetch(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_AUTH_URL);
  const client = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      ...(routedFetch ? { global: { fetch: routedFetch } } : {}),
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Do not insert application work between client creation and getUser(): session refresh depends on it.
  await client.auth.getUser();
  return response;
}
