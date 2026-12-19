import { createHash, createHmac } from 'node:crypto';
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

function deterministicUuid(seed: string): string {
  const hex = createHash('sha256').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function pickField(vals: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(vals);
  for (const key of candidates) {
    const found = entries.find(([k]) => k.toLowerCase() === key);
    if (found && found[1] !== null && found[1] !== undefined) {
      const s = Array.isArray(found[1]) ? found[1].join(', ') : String(found[1]);
      if (s.trim()) return s.trim();
    }
  }
  for (const key of candidates) {
    const found = entries.find(([k]) => k.toLowerCase().includes(key));
    if (found && found[1] !== null && found[1] !== undefined) {
      const s = Array.isArray(found[1]) ? found[1].join(', ') : String(found[1]);
      if (s.trim()) return s.trim();
    }
  }
  return '';
}

function forwardCicWebLeadToErp(params: {
  submissionId: string | number;
  formTitle?: string | null;
  formCode?: string | null;
  sourcePath?: string;
  ip: string;
  values: Record<string, unknown>;
}): void {
  const secret = process.env.CIC_WEB_LEAD_SECRET || '';
  if (secret.length < 32) return;
  const endpoint = process.env.CIC_WEB_LEAD_ERP_ENDPOINT || 'https://erp.cic.com.vn/api/website/lead';

  const vals = params.values;
  let email = pickField(vals, ['email', 'e_mail', 'mail']);
  let phone = pickField(vals, ['phone', 'phonenumber', 'phone_number', 'so_dien_thoai', 'sdt', 'tel', 'mobile']);
  const name =
    pickField(vals, ['full_name', 'fullname', 'name', 'ho_ten', 'ho_va_ten', 'contact_name']) ||
    (email ? email.split('@')[0] : 'Khách hàng website CIC');
  const company = pickField(vals, ['company', 'organization', 'cong_ty', 'don_vi', 'org', 'enterprise']);
  const message = pickField(vals, ['message', 'content', 'note', 'notes', 'noi_dung', 'yeu_cau', 'description']);

  if (!email || !phone) {
    for (const v of Object.values(vals)) {
      if (typeof v !== 'string') continue;
      const trimmed = v.trim();
      if (!email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)) email = trimmed;
      if (!phone && /^(0|\+84)[235789][0-9\s.-]{7,13}$/.test(trimmed)) phone = trimmed;
    }
  }

  if (!email && !phone) return;

  const normalized = `${params.formTitle || ''} ${params.formCode || ''}`.toLowerCase();
  const formKey =
    normalized.includes('hỗ trợ') || normalized.includes('support') || normalized.includes('ky-thuat')
      ? 'ho-tro-ky-thuat'
      : 'lien-he-cic';

  const sign = (text: string) => createHmac('sha256', secret).update(text).digest('hex');
  const pageUrl = params.sourcePath ? `https://www.cic.com.vn${params.sourcePath}` : 'https://www.cic.com.vn';
  const touch = { source: 'cic.com.vn', medium: 'website' };
  const payloadText = JSON.stringify({
    siteKey: 'cic-web',
    formKey,
    submissionId: deterministicUuid(`cic-web:${params.submissionId}`),
    ipHash: sign(params.ip || 'unknown'),
    pageUrl,
    payload: {
      name: name.slice(0, 150),
      ...(phone ? { phone: phone.slice(0, 64) } : {}),
      ...(email ? { email: email.slice(0, 200) } : {}),
      ...(company ? { company: company.slice(0, 300) } : {}),
      message: [params.formTitle, message].filter(Boolean).join(' — ').slice(0, 3000),
      product_hint: (params.formTitle || 'Tư vấn giải pháp CIC').slice(0, 200),
      consent: true,
    },
    touch: { first: touch, last: touch },
  });

  const timestamp = String(Math.floor(Date.now() / 1000));
  void fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      'X-CIC-Timestamp': timestamp,
      'X-CIC-Signature': sign(`${timestamp}.${payloadText}`),
    },
    body: payloadText,
    signal: AbortSignal.timeout(6000),
  }).catch(() => undefined);
}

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

    forwardCicWebLeadToErp({
      submissionId: result.submissionId,
      formTitle: result.formTitle,
      formCode: result.formCode,
      sourcePath: body.sourcePath,
      ip,
      values: body.values as Record<string, unknown>,
    });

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
