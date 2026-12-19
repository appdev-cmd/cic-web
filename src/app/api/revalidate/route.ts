import { createHmac, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { invalidateRedirectCache } from '@/features/function-seo/server/redirectCache';

function verifySignature(
  raw: string,
  timestamp: string,
  signature: string,
  secret: string,
): boolean {
  if (
    secret.length < 32 ||
    !/^\d{10}$/.test(timestamp) ||
    Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
    !/^[a-f0-9]{64}$/.test(signature)
  ) {
    return false;
  }
  const expected = createHmac('sha256', secret)
    .update(`${timestamp}.${raw}`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export async function POST(request: Request) {
  const secret = process.env.CIC_WEB_LEAD_SECRET || '';
  if (secret.length < 32) {
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 });
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 16_384) {
    return NextResponse.json({ ok: false, error: 'payload_too_large' }, { status: 413 });
  }

  const ts = request.headers.get('x-cic-timestamp') || '';
  const sig = request.headers.get('x-cic-signature') || '';
  if (!verifySignature(raw, ts, sig, secret)) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let paths: string[] = ['/'];
  try {
    const parsed = JSON.parse(raw) as { paths?: unknown };
    if (Array.isArray(parsed?.paths)) {
      const cleaned = parsed.paths
        .filter((p): p is string => typeof p === 'string' && p.startsWith('/'))
        .slice(0, 20);
      if (cleaned.length > 0) paths = cleaned;
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  invalidateRedirectCache();
  revalidatePath('/', 'layout');
  for (const p of paths) {
    revalidatePath(p);
  }

  return NextResponse.json(
    { ok: true, revalidated: paths },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
