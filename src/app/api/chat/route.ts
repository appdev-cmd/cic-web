import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';

const chatPayloadSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  sessionId: z.string().trim().min(1).max(120).optional(),
  locale: z.enum(['vi', 'en']).optional(),
});

function extractReplyText(data: unknown): string {
  if (typeof data === 'string') return data.trim();
  if (Array.isArray(data) && data.length > 0) {
    return extractReplyText(data[0]);
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    for (const key of ['output', 'response', 'reply', 'message', 'text']) {
      if (typeof record[key] === 'string' && record[key].trim()) {
        return record[key].trim();
      }
    }
  }
  return '';
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`public-chat:${ip}`, {
    maxRequests: 25,
    windowSeconds: 60,
  });
  if (!limit.success) {
    return NextResponse.json(
      { reply: null, mode: 'rate_limited', error: 'Bạn đang gửi quá nhanh. Vui lòng thử lại sau ít phút.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ reply: null, mode: 'invalid' }, { status: 400 });
  }

  const parsed = chatPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ reply: null, mode: 'invalid' }, { status: 400 });
  }

  const webhookUrl = (process.env.CIC_CHATBOT_WEBHOOK_URL || '').trim();
  if (!webhookUrl) {
    return NextResponse.json({ reply: null, mode: 'assistant' });
  }

  try {
    const parsedUrl = new URL(webhookUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return NextResponse.json({ reply: null, mode: 'assistant' });
    }
  } catch {
    return NextResponse.json({ reply: null, mode: 'assistant' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/plain, */*',
      },
      body: JSON.stringify({
        message: parsed.data.message,
        chatInput: parsed.data.message,
        sessionId: parsed.data.sessionId ?? 'anonymous',
        locale: parsed.data.locale ?? 'vi',
        timestamp: new Date().toISOString(),
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      return NextResponse.json({ reply: null, mode: 'assistant' });
    }

    const contentType = upstream.headers.get('content-type') || '';
    const reply = contentType.includes('application/json')
      ? extractReplyText(await upstream.json())
      : (await upstream.text()).trim();

    if (!reply) {
      return NextResponse.json({ reply: null, mode: 'assistant' });
    }

    return NextResponse.json({ reply, mode: 'live' });
  } catch {
    return NextResponse.json({ reply: null, mode: 'assistant' });
  } finally {
    clearTimeout(timeoutId);
  }
}
