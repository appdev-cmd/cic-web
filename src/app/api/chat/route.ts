import { NextRequest, NextResponse } from 'next/server';
import { ChatbotRequestSchema } from '@/features/chatbot/domain/chatbotContract';
import { handlePublicChatRequest } from '@/features/chatbot/server/service';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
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
