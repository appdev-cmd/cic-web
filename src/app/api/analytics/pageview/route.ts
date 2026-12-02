import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/server/auth/rate-limit';
import { isLikelyAutomatedTraffic } from '@/features/analytics/botFilter';
import { normalizeTrackablePath } from '@/features/analytics/pathGuard';
import { recordPageView } from '@/features/analytics/server/recordPageView';

export const runtime = 'nodejs';

/**
 * First-party pageview ingestion endpoint.
 * Intentionally lightweight (204 No Content), validates same-origin/browser headers,
 * filters bots/prefetch/404/probe paths, and enforces per-IP + F5 rate limits.
 */
export async function POST(request: NextRequest) {
  try {
    if (isLikelyAutomatedTraffic(request.headers)) {
      return new NextResponse(null, { status: 204 });
    }

    // Require same-origin when Origin header is present (prevents cross-site fake traffic spam)
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return new NextResponse(null, { status: 204 });
        }
      } catch {
        return new NextResponse(null, { status: 204 });
      }
    }

    const rawText = await request.text();
    if (!rawText || rawText.length > 1024) {
      return new NextResponse(null, { status: 204 });
    }

    let parsed: { path?: unknown };
    try {
      parsed = JSON.parse(rawText) as { path?: unknown };
    } catch {
      return new NextResponse(null, { status: 204 });
    }

    const target = normalizeTrackablePath(parsed.path);
    if (!target) {
      return new NextResponse(null, { status: 204 });
    }

    const clientIp = getClientIp(request.headers);
    const userAgent = request.headers.get('user-agent') ?? '';
    await recordPageView({ target, clientIp, userAgent });

    return new NextResponse(null, { status: 204 });
  } catch {
    // Analytics must never disrupt user browsing or throw visible errors
    return new NextResponse(null, { status: 204 });
  }
}
