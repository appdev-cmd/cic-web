/**
 * scripts/lib/pg-connection.mjs
 *
 * Shared PostgreSQL URL & SSL option resolver for CLI scripts.
 * Automatically disables TLS for localhost / loopback / Docker hosts or `sslmode=disable`,
 * while requiring TLS for Supabase and remote PostgreSQL hosts.
 */

const LOCAL_PG_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
  'postgres',
  'db',
]);

/**
 * Resolves `postgres` client SSL setting based on environment flags and hostname.
 * @param {string} rawUrl
 * @returns {'require' | false}
 */
export function resolvePostgresSslOption(rawUrl) {
  const envSsl = process.env.DB_SSL?.trim().toLowerCase();
  if (envSsl === 'disable' || envSsl === 'false' || envSsl === '0') {
    return false;
  }
  if (envSsl === 'require' || envSsl === 'true' || envSsl === '1') {
    return 'require';
  }

  try {
    const parsed = new URL(rawUrl);
    const sslmode = parsed.searchParams.get('sslmode')?.trim().toLowerCase();
    if (sslmode === 'disable') return false;
    if (sslmode === 'require' || sslmode === 'verify-full' || sslmode === 'verify-ca') {
      return 'require';
    }
    const host = parsed.hostname.toLowerCase();
    if (LOCAL_PG_HOSTS.has(host)) {
      return false;
    }
  } catch {
    // Fallback to string checks when URL parsing cannot handle special characters
    if (/[?&]sslmode=disable(?:&|$)/i.test(rawUrl)) return false;
    if (/@(?:localhost|127\.0\.0\.1|host\.docker\.internal|postgres|db)(?::|\/|$)/i.test(rawUrl)) {
      return false;
    }
  }

  return 'require';
}

/**
 * Rewrites Supabase pooler port (:6543 -> :5432) only when pointing at pooler.supabase.com.
 * Leaves custom ports (such as Docker 5433) untouched.
 * @param {string} rawUrl
 * @returns {string}
 */
export function resolveDirectPostgresUrl(rawUrl) {
  if (/\.pooler\.supabase\.com/i.test(rawUrl)) {
    return rawUrl.replace(':6543/', ':5432/');
  }
  return rawUrl;
}
