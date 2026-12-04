import { NextResponse } from 'next/server';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { normalizeServerError } from '@/server/errors';
import { getGoogleServiceAccountEmail } from '@/lib/integrations/google-sheets/credentials';

export async function GET() {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'view')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    try {
      const email = getGoogleServiceAccountEmail();
      return NextResponse.json({ configured: true, email });
    } catch {
      return NextResponse.json({ configured: false, email: null });
    }
  } catch (err: unknown) {
    const normalized = normalizeServerError(err);
    if (normalized.code === 'UNAUTHENTICATED') {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (normalized.code === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }
    return NextResponse.json({ configured: false, email: null });
  }
}
