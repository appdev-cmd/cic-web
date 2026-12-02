import { NextResponse } from 'next/server';
import { getPublicFormByCodeOrId } from '@/features/forms/server/queries';
import type { FormWorkspace } from '@/features/forms/types';
import { createSafeErrorResponse } from '@/server/errors';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const { searchParams } = new URL(req.url);
    const workspace = (searchParams.get('workspace') === 'en' ? 'en' : 'vi') as FormWorkspace;

    const form = await getPublicFormByCodeOrId(code, workspace);
    if (!form) {
      return NextResponse.json({ error: 'Biểu mẫu không tồn tại hoặc chưa kích hoạt.' }, { status: 404 });
    }

    return NextResponse.json(form);
  } catch (error: unknown) {
    return createSafeErrorResponse(error, 'Lỗi nạp biểu mẫu.');
  }
}
