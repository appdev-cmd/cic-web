import 'server-only';

/**
 * Routes Supabase Auth requests (`/auth/v1/*`) to an isolated self-hosted GoTrue
 * container (`SUPABASE_AUTH_URL`, e.g. `http://127.0.0.1:9996`) while keeping
 * Storage (`/storage/v1/*`) on `NEXT_PUBLIC_SUPABASE_URL` (e.g. `http://127.0.0.1:8000`).
 * Returns `undefined` when `SUPABASE_AUTH_URL` is unset (Supabase Cloud / Vercel).
 */
export function createSupabaseRoutedFetch(
  supabaseUrl: string,
  authUrl?: string,
): typeof fetch | undefined {
  const trimmedAuth = authUrl?.trim().replace(/\/+$/, '');
  if (!trimmedAuth) return undefined;

  const authPrefix = `${supabaseUrl.trim().replace(/\/+$/, '')}/auth/v1`;

  return (input, init) => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    if (rawUrl.startsWith(`${authPrefix}/`) || rawUrl === authPrefix) {
      const rewritten = `${trimmedAuth}${rawUrl.slice(authPrefix.length) || '/'}`;
      if (typeof input === 'string' || input instanceof URL) {
        return fetch(rewritten, init);
      }
      return fetch(new Request(rewritten, input), init);
    }

    return fetch(input, init);
  };
}
