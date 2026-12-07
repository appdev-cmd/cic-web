import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { can, getCurrentCmsPrincipal } from '@/server/auth/guards';
import { AppError, createSafeErrorResponse } from '@/server/errors';
import { getFormById } from '@/features/forms/server/queries';
import { updateForm, updateFormStatus, deleteForms } from '@/features/forms/server/mutations';
import type { FormStatus } from '@/features/forms/types';

function handleFormItemError(error: unknown, fallback: string) {
  if (error instanceof ZodError) {
    return createSafeErrorResponse(
      new AppError(error.issues[0]?.message || 'Dữ liệu biểu mẫu không hợp lệ.', 'VALIDATION_ERROR'),
      fallback
    );
  }
  return createSafeErrorResponse(error, fallback);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'view') && !can(principal, 'contents', 'view')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const form = await getFormById(id);
    if (!form) {
      return NextResponse.json({ error: 'Không tìm thấy biểu mẫu.' }, { status: 404 });
    }

    return NextResponse.json({ form });
  } catch (err) {
    return handleFormItemError(err, 'Không thể tải thông tin biểu mẫu.');
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'edit') && !can(principal, 'contents', 'edit')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    if (!body.adminName || !body.title || !body.fields || !body.submitConfig) {
      return NextResponse.json(
        { error: 'Thiếu các trường bắt buộc (adminName, title, fields, submitConfig).' },
        { status: 400 }
      );
    }

    const form = await updateForm(
      id,
      {
        adminName: body.adminName.trim(),
        title: body.title.trim(),
        description: body.description?.trim(),
        status: body.status,
        incrementVersion: Boolean(body.incrementVersion),
        submitConfig: body.submitConfig,
        destinations: body.destinations,
        fields: body.fields,
      },
      principal
    );

    return NextResponse.json({ form });
  } catch (err) {
    return handleFormItemError(err, 'Không thể cập nhật biểu mẫu.');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'edit') && !can(principal, 'contents', 'edit')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    if (!body.status) {
      return NextResponse.json({ error: 'Thiếu trường status.' }, { status: 400 });
    }

    const form = await updateFormStatus(id, body.status as FormStatus, principal);
    return NextResponse.json({ form });
  } catch (err) {
    return handleFormItemError(err, 'Không thể cập nhật trạng thái biểu mẫu.');
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getCurrentCmsPrincipal();
    if (!principal.isAdministrator && !can(principal, 'forms', 'delete') && !can(principal, 'contents', 'delete')) {
      return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
    }

    const { id } = await params;
    const { count } = await deleteForms([id], principal);
    if (count === 0) {
      return NextResponse.json({ error: 'Không tìm thấy biểu mẫu để xóa.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleFormItemError(err, 'Không thể xóa biểu mẫu.');
  }
}
