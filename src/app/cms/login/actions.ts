'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { invalidateAllAuthCaches } from '@/server/auth/guards';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import { recordCmsUserLogin, recordCmsUserLogout } from '@/server/auth/login-tracker';

const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1), returnTo: z.string().optional() });
const safeCmsReturnTo = (value: string | undefined) => {
  if (!value || value === '/cms' || value === '/cms/') return '/cms/dashboard';
  return value.startsWith('/cms/') && !value.startsWith('//') ? value : '/cms/dashboard';
};
export async function loginAction(formData: FormData) {
  const headersList = await headers();
  const ip = getClientIp(headersList);

  // Rate limit: 5 attempts per 60 seconds per IP
  const rateLimit = checkRateLimit(`login:${ip}`, { maxRequests: 5, windowSeconds: 60 });
  if (!rateLimit.success) {
    redirect('/cms/login?error=rate_limited');
  }

  const parsed = loginSchema.safeParse({ email: formData.get('email'), password: formData.get('password'), returnTo: formData.get('returnTo') || undefined });
  if (!parsed.success) redirect('/cms/login?error=validation');

  // Additional per-account throttling to prevent distributed brute-force against a single email
  const accountLimit = checkRateLimit(`login:email:${parsed.data.email.toLowerCase()}`, {
    maxRequests: 5,
    windowSeconds: 60,
  });
  if (!accountLimit.success) {
    redirect('/cms/login?error=rate_limited');
  }

  const client = await createSupabaseServerClient();
  const { email, password, returnTo } = parsed.data;
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) redirect(`/cms/login?error=${error.code === 'invalid_credentials' ? 'invalid' : 'unavailable'}`);
  if (data.user?.id) {
    await recordCmsUserLogin(data.user.id, email);
  }
  redirect(safeCmsReturnTo(returnTo));
}

export async function logoutAction() {
  invalidateAllAuthCaches();
  const client = await createSupabaseServerClient();
  const { data: userData } = await client.auth.getUser();
  if (userData.user?.id) {
    await recordCmsUserLogout(userData.user.id);
  }
  const { error } = await client.auth.signOut();
  if (error) redirect('/cms/login?error=logout');
  redirect('/cms/login');
}
