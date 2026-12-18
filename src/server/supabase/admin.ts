import 'server-only';

import { createClient } from '@supabase/supabase-js';

import { getServerEnv } from '@/server/config/env';
import { createSupabaseRoutedFetch } from '@/server/supabase/fetch';

export function createSupabaseAdminClient() {
  const env = getServerEnv();

  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for approved admin operations.');
  }

  const routedFetch = createSupabaseRoutedFetch(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_AUTH_URL);

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    ...(routedFetch ? { global: { fetch: routedFetch } } : {}),
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
