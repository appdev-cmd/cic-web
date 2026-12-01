import 'server-only';
import postgres, { type Sql } from 'postgres';
import { getServerEnv } from '@/server/config/env';

declare global {
  var __postgresClient: Sql | undefined;
  var __cicPostgresClientV2: Sql | undefined;
}

export function getPostgresClient(): Sql {
  if (globalThis.__postgresClient) {
    const oldClient = globalThis.__postgresClient;
    globalThis.__postgresClient = undefined;
    void oldClient.end({ timeout: 5 }).catch(() => undefined);
  }
  if (globalThis.__cicPostgresClientV2) return globalThis.__cicPostgresClientV2;
  const rawUrl = getServerEnv().DATABASE_URL;
  if (!rawUrl) throw new Error('DATABASE_URL is required for PostgreSQL transactions.');
  const isVercel = Boolean(process.env.VERCEL);
  const explicitMode = process.env.DB_POOL_MODE?.trim().toLowerCase();
  const isSupabasePooler = /\.pooler\.supabase\.com/i.test(rawUrl);
  const useTransactionPooler =
    explicitMode === 'transaction' ||
    (explicitMode !== 'session' && (isVercel || rawUrl.includes(':6543/')));

  // On Vercel serverless, automatically route Supabase pooler URLs through Transaction Mode (:6543, prepare: false)
  // so concurrent lambdas never exhaust the 15-client Session Mode limit (EMAXCONNSESSION).
  const url =
    useTransactionPooler && isSupabasePooler
      ? rawUrl.replace(':5432/', ':6543/')
      : !useTransactionPooler
        ? rawUrl.replace(':6543/', ':5432/')
        : rawUrl;
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';
  const client = postgres(url, {
    max: useTransactionPooler ? 3 : 4,
    prepare: !useTransactionPooler,
    ssl: 'require',
    connect_timeout: 15,
    idle_timeout: isVercel ? 5 : 20,
    max_lifetime: isVercel ? 60 * 2 : 60 * 5,
    keep_alive: isVercel ? 0 : 10,
    connection: {
      search_path: `${dbSchema},public`,
    },
  });
  globalThis.__cicPostgresClientV2 = client;
  return client;
}

export async function withTransaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
  const sql = getPostgresClient();
  return sql.begin(async (tx) => work(tx as unknown as Sql)) as Promise<T>;
}
