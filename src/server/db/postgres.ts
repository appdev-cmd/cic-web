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
  const useTransactionPooler = process.env.DB_POOL_MODE?.trim().toLowerCase() === 'transaction';
  // Default to Session Mode (:5432, prepare: true) so postgres.js type/array serialization works reliably on Node/VPS;
  // set DB_POOL_MODE=transaction for serverless environments using Supabase Transaction Pooler (:6543, prepare: false).
  const url = useTransactionPooler ? rawUrl : rawUrl.replace(':6543/', ':5432/');
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';
  const client = postgres(url, {
    max: useTransactionPooler ? 3 : 5,
    prepare: !useTransactionPooler,
    ssl: 'require',
    connect_timeout: 15,
    idle_timeout: 20,
    max_lifetime: 60 * 5,
    keep_alive: 10,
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
