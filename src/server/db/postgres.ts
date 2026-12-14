import 'server-only';
import postgres, { type Sql } from 'postgres';
import { getServerEnv } from '@/server/config/env';

const VERCEL_POOL_STALE_RECYCLE_MS = 45_000;

declare global {
  var __postgresClient: Sql | undefined;
  var __cicPostgresClientV2: Sql | undefined;
  var __cicPostgresClientV3: Sql | undefined;
  var __cicPostgresClientV4: Sql | undefined;
  var __cicPostgresLastUsedAt: number | undefined;
}

const LOCAL_PG_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
  'postgres',
  'db',
]);

function resolvePostgresSslOption(rawUrl: string): 'require' | false {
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
    if (LOCAL_PG_HOSTS.has(parsed.hostname.toLowerCase())) {
      return false;
    }
  } catch {
    if (/[?&]sslmode=disable(?:&|$)/i.test(rawUrl)) return false;
    if (/@(?:localhost|127\.0\.0\.1|host\.docker\.internal|postgres|db)(?::|\/|$)/i.test(rawUrl)) {
      return false;
    }
  }

  return 'require';
}

function disposeOldClient(client: Sql | undefined): void {
  if (!client) return;
  void client.end({ timeout: 1 }).catch(() => undefined);
}

export function getPostgresClient(): Sql {
  if (globalThis.__postgresClient) {
    disposeOldClient(globalThis.__postgresClient);
    globalThis.__postgresClient = undefined;
  }
  if (globalThis.__cicPostgresClientV2) {
    disposeOldClient(globalThis.__cicPostgresClientV2);
    globalThis.__cicPostgresClientV2 = undefined;
  }
  if (globalThis.__cicPostgresClientV3) {
    disposeOldClient(globalThis.__cicPostgresClientV3);
    globalThis.__cicPostgresClientV3 = undefined;
  }

  const isVercel = Boolean(process.env.VERCEL);
  const now = Date.now();

  // On Vercel serverless, frozen containers pause Node timers while Supavisor/NAT silently drops idle TCP sockets.
  // If a warm lambda wakes up after >45s idle, recycle the client proactively so queries never hang on zombie sockets (504).
  if (
    isVercel &&
    globalThis.__cicPostgresClientV4 &&
    globalThis.__cicPostgresLastUsedAt !== undefined &&
    now - globalThis.__cicPostgresLastUsedAt > VERCEL_POOL_STALE_RECYCLE_MS
  ) {
    disposeOldClient(globalThis.__cicPostgresClientV4);
    globalThis.__cicPostgresClientV4 = undefined;
  }

  globalThis.__cicPostgresLastUsedAt = now;
  if (globalThis.__cicPostgresClientV4) return globalThis.__cicPostgresClientV4;

  const rawUrl = getServerEnv().DATABASE_URL;
  if (!rawUrl) throw new Error('DATABASE_URL is required for PostgreSQL transactions.');
  const explicitMode = process.env.DB_POOL_MODE?.trim().toLowerCase();
  const isSupabasePooler = /\.pooler\.supabase\.com/i.test(rawUrl);
  const useTransactionPooler =
    explicitMode === 'transaction' ||
    (explicitMode !== 'session' && isVercel);

  // On Vercel serverless, route Supabase pooler URLs through Transaction Mode (:6543, prepare: false)
  // while keeping fetch_types: true so PostgreSQL array parameters (ANY($1::int[]), ANY($1::bigint[]))
  // serialize cleanly as "{1,2,3}" instead of failing with 22P02 malformed array literal.
  // IMPORTANT: With prepare: false, postgres.js uses Parse+Describe+Flush (describeFirst) for parameterized
  // queries. Setting max_pipeline: 0 disables wire pipelining so mixed parameterized + unparameterized
  // queries never deadlock on Supavisor :6543 during parallel bursts.
  // On long-lived local/Node processes, default to Session Mode (:5432) with warm idle_timeout (300s)
  // to avoid repeated WAN TLS reconnect handshakes between clicks.
  const url =
    useTransactionPooler && isSupabasePooler
      ? rawUrl.replace(':5432/', ':6543/')
      : !useTransactionPooler && isSupabasePooler
        ? rawUrl.replace(':6543/', ':5432/')
        : rawUrl;
  const dbSchema = process.env.DB_SCHEMA?.trim() || 'cic_web';
  const postgresOptions = {
    max: isVercel ? 8 : 10,
    prepare: !useTransactionPooler,
    max_pipeline: useTransactionPooler ? 0 : 100,
    fetch_types: true,
    ssl: resolvePostgresSslOption(url),
    connect_timeout: isVercel ? 5 : 10,
    idle_timeout: isVercel ? 15 : 300,
    max_lifetime: isVercel ? 60 : 60 * 30,
    keep_alive: isVercel ? 5 : 30,
    connection: {
      search_path: `${dbSchema},public`,
      statement_timeout: isVercel ? 12000 : 25000,
    },
  } satisfies Parameters<typeof postgres>[1] & { max_pipeline?: number };

  const client = postgres(url, postgresOptions);
  globalThis.__cicPostgresClientV4 = client;
  return client;
}

export async function withTransaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
  const sql = getPostgresClient();
  // Use sql.reserve() instead of sql.begin(): when max_pipeline: 0 is active on Supavisor :6543,
  // postgres.js short-circuits onexecute and sql.begin() throws UNSAFE_TRANSACTION.
  const reserved = await sql.reserve();
  let started = false;
  try {
    await reserved`BEGIN`;
    started = true;
    const result = await work(reserved as unknown as Sql);
    await reserved`COMMIT`;
    return result;
  } catch (error) {
    if (started) {
      await reserved`ROLLBACK`.catch(() => undefined);
    }
    throw error;
  } finally {
    reserved.release();
  }
}
