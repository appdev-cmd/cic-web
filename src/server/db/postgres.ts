import 'server-only';
import postgres, { type Sql } from 'postgres';
import { getServerEnv } from '@/server/config/env';

declare global {
  var __postgresClient: Sql | undefined;
  var __cicPostgresClientV2: Sql | undefined;
  var __cicPostgresClientV3: Sql | undefined;
}

export function getPostgresClient(): Sql {
  if (globalThis.__postgresClient) {
    const oldClient = globalThis.__postgresClient;
    globalThis.__postgresClient = undefined;
    void oldClient.end({ timeout: 5 }).catch(() => undefined);
  }
  if (globalThis.__cicPostgresClientV2) {
    const oldClient = globalThis.__cicPostgresClientV2;
    globalThis.__cicPostgresClientV2 = undefined;
    void oldClient.end({ timeout: 5 }).catch(() => undefined);
  }
  if (globalThis.__cicPostgresClientV3) return globalThis.__cicPostgresClientV3;

  const rawUrl = getServerEnv().DATABASE_URL;
  if (!rawUrl) throw new Error('DATABASE_URL is required for PostgreSQL transactions.');
  const isVercel = Boolean(process.env.VERCEL);
  const explicitMode = process.env.DB_POOL_MODE?.trim().toLowerCase();
  const isSupabasePooler = /\.pooler\.supabase\.com/i.test(rawUrl);
  const useTransactionPooler =
    explicitMode === 'transaction' ||
    (explicitMode !== 'session' && isVercel);

  // On Vercel serverless, route Supabase pooler URLs through Transaction Mode (:6543, prepare: false, fetch_types: false)
  // so concurrent lambdas never exhaust the Session Mode limit (EMAXCONNSESSION).
  // On long-lived local/Node processes, default to Session Mode (:5432) with warm idle_timeout (300s)
  // to avoid repeated ~2.5s WAN TLS reconnect handshakes between clicks.
  const url =
    useTransactionPooler && isSupabasePooler
      ? rawUrl.replace(':5432/', ':6543/')
      : !useTransactionPooler && isSupabasePooler
        ? rawUrl.replace(':6543/', ':5432/')
        : rawUrl;
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';
  const client = postgres(url, {
    max: useTransactionPooler ? 10 : 10,
    prepare: !useTransactionPooler,
    fetch_types: !useTransactionPooler,
    ssl: 'require',
    connect_timeout: 10,
    idle_timeout: isVercel ? 20 : 300,
    max_lifetime: isVercel ? 60 * 2 : 60 * 30,
    keep_alive: 30,
    connection: {
      search_path: `${dbSchema},public`,
      statement_timeout: 25000,
    },
  });
  globalThis.__cicPostgresClientV3 = client;
  return client;
}

export async function withTransaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
  const sql = getPostgresClient();
  return sql.begin(async (tx) => work(tx as unknown as Sql)) as Promise<T>;
}
