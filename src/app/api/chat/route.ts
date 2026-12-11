import { NextRequest, NextResponse } from 'next/server';
import { ChatbotRequestSchema } from '@/features/chatbot/domain/chatbotContract';
import { handlePublicChatRequest } from '@/features/chatbot/server/service';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 16 * 1024; // 16 KB

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const expectedHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  ).trim();
  if (!expectedHost) return false;
  try {
    return new URL(origin).host.toLowerCase() === expectedHost.toLowerCase();
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { reply: null, mode: 'forbidden', error: 'Forbidden origin.' },
      { status: 403 }
    );
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`public-chat:${ip}`, {
    maxRequests: 25,
    windowSeconds: 60,
  });

  if (!limit.success) {
    return NextResponse.json(
      {
        reply: null,
        mode: 'rate_limited',
        error: 'Bạn đang gửi quá nhanh. Vui lòng thử lại sau ít phút.',
      },
      { status: 429 }
    );
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { reply: null, mode: 'invalid', error: 'Dữ liệu gửi lên vượt quá giới hạn cho phép.' },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { reply: null, mode: 'invalid', error: 'Dữ liệu gửi lên vượt quá giới hạn cho phép.' },
        { status: 413 }
      );
    }
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ reply: null, mode: 'invalid' }, { status: 400 });
  }

  const parsed = ChatbotRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { reply: null, mode: 'invalid', error: 'Dữ liệu câu hỏi không hợp lệ.' },
      { status: 400 }
    );
  }

  const result = await handlePublicChatRequest(parsed.data);
  return NextResponse.json(result);
}
