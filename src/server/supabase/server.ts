import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import { getServerEnv } from '@/server/config/env';
import { createSupabaseRoutedFetch } from '@/server/supabase/fetch';

export async function createSupabaseServerClient() {
  const env = getServerEnv();
  const cookieStore = await cookies();
  const routedFetch = createSupabaseRoutedFetch(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_AUTH_URL);

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    ...(routedFetch ? { global: { fetch: routedFetch } } : {}),
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. The request proxy owns session refresh.
        }
      },
    },
  });
}
