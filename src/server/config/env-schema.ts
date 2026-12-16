import { z } from 'zod';

const optionalSecret = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.url().optional(),
);

export const serverEnvSchema = z.object({
  APP_URL: z.url().refine((value) => !value.endsWith('/'), 'APP_URL must not end with a slash'),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_AUTH_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: optionalSecret,
  DATABASE_URL: optionalSecret,
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const rawAppUrl =
    source.APP_URL?.trim() ||
    source.NEXT_PUBLIC_SITE_URL?.trim() ||
    (source.VERCEL_PROJECT_PRODUCTION_URL?.trim()
      ? `https://${source.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : undefined) ||
    (source.VERCEL_URL?.trim() ? `https://${source.VERCEL_URL.trim()}` : undefined) ||
    'https://www.cic.com.vn';

  const normalizedSource: Record<string, string | undefined> = {
    ...source,
    APP_URL: rawAppUrl.replace(/\/+$/, ''),
  };

  const result = serverEnvSchema.safeParse(normalizedSource);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server environment: ${details}`);
  }

  return result.data;
}
