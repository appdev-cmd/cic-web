import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { createSafeErrorResponse } from '@/server/errors';
import { findCtasUsingEmbedFormKey } from '@/features/cta/server/queries';
import {
  extractEmbedFormKeyFromInput,
  isValidEmbedFormKey,
} from '@/shared/embedFormContract';

const querySchema = z.object({
  key: z.string().trim().min(1).max(500),
  excludeId: z.string().trim().regex(/^\d+$/).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (
      !principal.isAdministrator &&
      !can(principal, 'cta', 'view') &&
      !can(principal, 'contents', 'view')
    ) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      key: searchParams.get('key') ?? '',
      excludeId: searchParams.get('excludeId') ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json({ key: '', matches: [] });
    }

    const normalizedKey = extractEmbedFormKeyFromInput(parsed.data.key);
    if (!isValidEmbedFormKey(normalizedKey)) {
      return NextResponse.json({ key: normalizedKey, matches: [] });
    }

    const matches = await findCtasUsingEmbedFormKey(
      normalizedKey,
      parsed.data.excludeId,
    );

    return NextResponse.json({ key: normalizedKey, matches });
  } catch (err) {
    return createSafeErrorResponse(err, 'Không thể kiểm tra CTA đang dùng mã form nhúng.');
  }
}
