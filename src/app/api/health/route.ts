import { NextResponse } from 'next/server';

import { getPostgresClient } from '@/server/db/postgres';
import { logServerError } from '@/server/logging/logger';

export async function GET() {
  try {
    const sql = getPostgresClient();
    await sql`SELECT id FROM cic_config LIMIT 1`;
    return NextResponse.json({ status: 'ok', database: 'connected', db: 'connected' });
  } catch (error) {
    logServerError('Database health check failed.', error);
    return NextResponse.json({ status: 'error', database: 'unavailable', db: 'unavailable' }, { status: 503 });
  }
}
