import { NextResponse } from 'next/server';
import { z } from 'zod';
import { submitDynamicForm } from '@/features/forms/server/mutations';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import { createSafeErrorResponse } from '@/server/errors';
import { setThankYouCookieOnResponse, type ThankYouLeadType } from '@/server/forms/thankYouGate';

const MAX_BODY_BYTES = 64 * 1024; // 64 KB
const MAX_FIELD_COUNT = 50;

const fieldValueSchema = z.union([
  z.string().max(5000, 'Giá trị trường vượt quá độ dài cho phép.'),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().max(500)).max(30),
  z.null(),
]);

const submitFormPayloadSchema = z.object({
  formId: z.union([z.number().int().positive(), z.string().trim().min(1).max(100)]),
  sourceType: z.string().trim().max(60).optional(),
  sourceId: z.union([z.string().trim().max(120), z.number().int().nonnegative()]).optional(),
  sourcePath: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || (v.startsWith('/') && !v.startsWith('//')), 'Đường dẫn nguồn không hợp lệ.')
    .optional(),
  ctaId: z.union([z.number().int().positive(), z.string().trim().regex(/^\d+$/)]).optional(),
  placementKey: z.string().trim().max(120).optional(),
  honeypot: z.string().max(200).optional(),
  _hp: z.string().max(200).optional(),
  values: z
    .record(z.string().trim().min(1).max(100), fieldValueSchema)
    .refine((obj) => Object.keys(obj).length <= MAX_FIELD_COUNT, 'Số lượng trường vượt quá giới hạn cho phép.'),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req.headers);
    const rateLimit = checkRateLimit(`form-submit:${ip}`, { maxRequests: 10, windowSeconds: 60 });
    if (!rateLimit.success) {
      return NextResponse.json(
        { success: false, error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' },
        { status: 429 }
      );
    }

    const contentLength = Number(req.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Dữ liệu gửi lên vượt quá giới hạn cho phép.' },
        { status: 413 }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Dữ liệu gửi lên vượt quá giới hạn cho phép.' },
        { status: 413 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Định dạng dữ liệu JSON không hợp lệ.' },
        { status: 400 }
      );
    }

    const parsed = submitFormPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { success: false, error: firstIssue?.message || 'Dữ liệu biểu mẫu không hợp lệ.' },
        { status: 400 }
      );
    }

    const body = parsed.data;

    // Honeypot anti-spam: silently drop bot submissions without polluting database
    if (body.honeypot || body._hp || body.values._hp) {
      return NextResponse.json({
        success: true,
        submissionId: 'filtered',
        successMessage: 'Cảm ơn bạn đã gửi thông tin!',
      });
    }

    const result = await submitDynamicForm({
      formId: body.formId,
      sourceType: body.sourceType || 'website_form',
      sourceId: body.sourceId !== undefined ? String(body.sourceId) : undefined,
      sourcePath: body.sourcePath || undefined,
      ctaId: body.ctaId !== undefined ? String(body.ctaId) : undefined,
      placementKey: body.placementKey || undefined,
      values: body.values as Record<string, unknown>,
    });

    const normalizedTitle = `${result.formTitle || ''} ${result.formCode || ''}`.toLowerCase();
    const leadType: ThankYouLeadType =
      normalizedTitle.includes('báo giá') || normalizedTitle.includes('quote')
        ? 'quote'
        : normalizedTitle.includes('sự kiện') || normalizedTitle.includes('event')
        ? 'event'
        : normalizedTitle.includes('liên hệ') || normalizedTitle.includes('contact')
        ? 'contact'
        : 'consultation';

    const locale: 'vi' | 'en' =
      result.workspace === 'en' || body.sourcePath?.startsWith('/en') ? 'en' : 'vi';

    const response = NextResponse.json(result);
    setThankYouCookieOnResponse(response, {
      requestId: `form:${result.submissionId}`,
      referenceCode: `BM-${result.submissionId}`,
      formId: result.formCode || String(result.formId),
      formName: result.formTitle || 'Biểu mẫu website',
      leadType,
      locale,
      customMessage: result.successMessage,
    });

    return response;
  } catch (error: unknown) {
    return createSafeErrorResponse(error, 'Có lỗi xảy ra khi gửi biểu mẫu.');
  }
}
