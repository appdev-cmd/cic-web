import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { AppError, createSafeErrorResponse } from '@/server/errors';
import { listForms } from '@/features/forms/server/queries';
import { createForm } from '@/features/forms/server/mutations';
import type { FormFilterParams, FormStatus, FormWorkspace } from '@/features/forms/types';

function handleFormsApiError(error: unknown, fallback: string) {
  if (error instanceof ZodError) {
    return createSafeErrorResponse(
      new AppError(error.issues[0]?.message || 'Dữ liệu biểu mẫu không hợp lệ.', 'VALIDATION_ERROR'),
      fallback
    );
  }
  return createSafeErrorResponse(error, fallback);
}

export async function GET(request: NextRequest) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'view') && !can(principal, 'contents', 'view')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const workspace = (searchParams.get('workspace') as FormWorkspace) || 'vi';
    const status = (searchParams.get('status') as FormStatus) || undefined;
    const search = searchParams.get('search') || undefined;
    const dateFrom = searchParams.get('dateFrom') || undefined;
    const dateTo = searchParams.get('dateTo') || undefined;
    const sortBy = (searchParams.get('sortBy') as FormFilterParams['sortBy']) || undefined;

    const forms = await listForms({
      workspace,
      status,
      search,
      dateFrom,
      dateTo,
      sortBy,
    });

    return NextResponse.json({ forms });
  } catch (err) {
    return handleFormsApiError(err, 'Không thể tải danh sách biểu mẫu.');
  }
}

export async function POST(request: NextRequest) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'create') && !can(principal, 'contents', 'create')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const body = await request.json();
    if (!body.adminName?.trim() || !body.title?.trim() || !body.code?.trim() || !body.fields || !body.submitConfig) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ Tên quản trị, Tiêu đề biểu mẫu, Mã biểu mẫu và cấu hình trường.' },
        { status: 400 }
      );
    }

    const form = await createForm(
      {
        workspace: body.workspace || 'vi',
        code: body.code.trim(),
        adminName: body.adminName.trim(),
        title: body.title.trim(),
        description: body.description?.trim(),
        status: body.status || 'draft',
        submitConfig: body.submitConfig,
        destinations: body.destinations,
        fields: body.fields,
      },
      principal
    );

    return NextResponse.json({ form }, { status: 201 });
  } catch (err) {
    return handleFormsApiError(err, 'Không thể tạo biểu mẫu.');
  }
}
