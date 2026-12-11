import 'server-only';
import {
  stripVietnameseDiacritics,
  type ChatbotActionDirective,
  type ChatbotEngine,
  type ChatbotRequest,
  type ChatbotResponse,
} from '../domain/chatbotContract';
import { GroundedLlmChatbotEngine } from './groundedLlmEngine';
import {
  applyBrandPostCheck,
  getDefaultSuggestions,
} from './guardrails';
import { getChatbotMasterContext } from './retriever';

function extractExternalReplyText(data: unknown): string {
  if (typeof data === 'string') return data.trim();
  if (Array.isArray(data) && data.length > 0) {
    return extractExternalReplyText(data[0]);
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    for (const key of ['reply', 'output', 'response', 'message', 'text']) {
      if (typeof record[key] === 'string' && record[key].trim()) {
        return record[key].trim();
      }
    }
  }
  return '';
}

/**
 * Lean adapter stub preserving CIC_CHATBOT_WEBHOOK_URL compatibility so CIC
 * can swap in a dedicated external/internal AI Chatbot HTTP service via env config.
 */
export class ExternalApiChatbotEngine implements ChatbotEngine {
  public readonly name = 'external-api';

  async reply(input: ChatbotRequest): Promise<ChatbotResponse> {
    const endpoint = (process.env.CIC_CHATBOT_WEBHOOK_URL || '').trim();
    if (!endpoint) {
      throw new Error('CIC_CHATBOT_WEBHOOK_URL is not configured.');
    }

    const parsedUrl = new URL(endpoint);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      throw new Error('Invalid CIC_CHATBOT_WEBHOOK_URL protocol.');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/plain, */*',
    };
    const bearer = (process.env.CIC_CHATBOT_API_KEY || '').trim();
    if (bearer) {
      headers.Authorization = `Bearer ${bearer}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: input.message,
          chatInput: input.message,
          sessionId: input.sessionId ?? 'anonymous',
          locale: input.locale,
          currentPath: input.currentPath,
          history: input.history,
          lastCitedIds: input.lastCitedIds,
          timestamp: new Date().toISOString(),
        }),
        signal: controller.signal,
      });

      if (!upstream.ok) {
        throw new Error(`External chatbot API returned HTTP ${upstream.status}`);
      }

      const contentType = upstream.headers.get('content-type') || '';
      const reply = contentType.includes('application/json')
        ? extractExternalReplyText(await upstream.json())
        : (await upstream.text()).trim();

      if (!reply) {
        throw new Error('External chatbot API returned empty reply.');
      }

      const master = await getChatbotMasterContext();
      const brandCheck = applyBrandPostCheck(
        reply,
        master.brands.map((b) => b.name),
        master.configBlacklist
      );

      if (brandCheck.blocked) {
        return {
          reply:
            input.locale === 'en'
              ? `CIC focuses exclusively on our authorized portfolio, so we cannot comment on external brands. Please submit a consultation request or call ${master.contact.hotline}.`
              : `CIC chỉ tư vấn các giải pháp chính hãng thuộc danh mục phân phối của công ty. Bạn vui lòng đăng ký tư vấn hoặc gọi Hotline ${master.contact.hotline} để được hỗ trợ trực tiếp.`,
          intent: 'COMPETITOR_MENTION',
          citations: [],
          suggestions: getDefaultSuggestions(input.locale),
          actionBtn: {
            type: 'consultation',
            label: input.locale === 'en' ? 'Open Consultation Form' : 'Đăng ký tư vấn ngay',
          },
          mode: 'external_api',
        };
      }

      return {
        reply,
        intent: 'PRODUCT_CONSULT',
        citations: [],
        suggestions: getDefaultSuggestions(input.locale),
        actionBtn: null,
        mode: 'external_api',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Deterministic DB-backed fallback engine used when AI provider/external API
 * is unavailable, timed out, or explicitly set via CHATBOT_ENGINE=rule_fallback.
 */
export class RuleFallbackChatbotEngine implements ChatbotEngine {
  public readonly name = 'rule-fallback';

  async reply(input: ChatbotRequest): Promise<ChatbotResponse> {
    const isEn = input.locale === 'en';
    const prefix = isEn ? '/en' : '';
    const ascii = stripVietnameseDiacritics(input.message);

    let hotline = '024 3976 1381';
    let email = 'info@cic.com.vn';
    let address = isEn
      ? '4th Floor, VG Building, 235 Nguyen Trai, Thanh Xuan, Hanoi'
      : 'Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Thanh Xuân, Hà Nội';
    let serviceNames = isEn
      ? 'BIM Consulting & Implementation, Digital Transformation, Structural Inspection & Testing, Engineering Training'
      : 'Tư vấn & Triển khai BIM, Chuyển đổi số doanh nghiệp, Kiểm định & Thử nghiệm, Đào tạo kỹ sư';

    try {
      const master = await getChatbotMasterContext();
      hotline = master.contact.hotline;
      email = master.contact.email;
      address = isEn ? master.contact.addressEn : master.contact.addressVi;
      const titles = master.services
        .map((s) => (isEn ? s.titleEn : s.titleVi))
        .filter(Boolean)
        .slice(0, 4);
      if (titles.length > 0) {
        serviceNames = titles.join(', ');
      }
    } catch {
      // Retain safe static CIC contact fallback if Postgres is temporarily unreachable.
    }

    let intent: ChatbotResponse['intent'] = 'PRODUCT_CONSULT';
    let reply: string;
    let actionBtn: ChatbotActionDirective = {
      type: 'consultation',
      label: isEn ? 'Open Consultation Form' : 'Đăng ký tư vấn ngay',
    };

    if (/\b(xin chao|chao|hello|hi|hey)\b/i.test(ascii) && ascii.length < 40) {
      intent = 'GREETING';
      reply = isEn
        ? 'Hello! CIC Technology specializes in Construction/BIM engineering software and digital transformation consulting in Vietnam. What solution can I help you look up today?'
        : 'Xin chào! Tôi là Trợ lý AI của CIC Technology — đơn vị hàng đầu về phần mềm bản quyền Xây dựng, Kết cấu, BIM và dịch vụ chuyển đổi số tại Việt Nam. Bạn đang quan tâm đến giải pháp nào?';
      actionBtn = {
        type: 'navigate',
        label: isEn ? 'View Product Catalog' : 'Xem Danh mục Sản phẩm',
        href: `${prefix}/products`,
      };
    } else if (/\b(bao gia|gia|chi phi|tu van|dang ky|demo|price|quote|cost)\b/i.test(ascii)) {
      intent = 'CONTACT_OR_QUOTE';
      reply = isEn
        ? `To receive tailored pricing and technical consultation for your team, please submit our quick consultation form or call Hotline ${hotline}.`
        : `Để nhận báo giá bản quyền và tư vấn kỹ thuật phù hợp với nhu cầu triển khai, bạn có thể gửi thông tin qua Form tư vấn nhanh hoặc gọi Hotline ${hotline}.`;
    } else if (/\b(dich vu|bim|chuyen doi so|kiem dinh|dao tao|service|consulting)\b/i.test(ascii)) {
      intent = 'SERVICE_CONSULT';
      reply = isEn
        ? `CIC provides specialized engineering services including: ${serviceNames}. You can explore our service portfolio or request a specialist call.`
        : `CIC hiện cung cấp các nhóm dịch vụ chuyên sâu: ${serviceNames}. Bạn có thể xem chi tiết từng dịch vụ hoặc đăng ký để chuyên gia CIC liên hệ trao đổi.`;
      actionBtn = {
        type: 'navigate',
        label: isEn ? 'Explore CIC Services' : 'Khám phá Dịch vụ CIC',
        href: `${prefix}/services`,
      };
    } else if (/\b(du an|cong trinh|project|projects|su kien|hoi thao|event|webinar)\b/i.test(ascii)) {
      intent = 'PROJECT_OR_EVENT';
      reply = isEn
        ? 'CIC has partnered on major infrastructure, civil, industrial projects and regular technical webinars across Vietnam. You can browse our latest projects and events on the website.'
        : 'CIC đã triển khai nhiều dự án trọng điểm về hạ tầng, giao thông, dân dụng cùng các hội thảo chuyên đề BIM/chuyển đổi số. Bạn có thể xem chi tiết danh sách dự án hoặc sự kiện mới nhất trên website.';
      actionBtn = {
        type: 'navigate',
        label: isEn ? 'View Featured Projects' : 'Xem Dự án tiêu biểu',
        href: `${prefix}/projects`,
      };
    } else if (/\b(hotline|lien he|sdt|dien thoai|zalo|dia chi|email|contact|phone|address)\b/i.test(ascii)) {
      intent = 'CONTACT_OR_QUOTE';
      reply = isEn
        ? `CIC Technology direct contact:\n- Hotline: ${hotline}\n- Email: ${email}\n- Address: ${address}`
        : `Thông tin liên hệ trực tiếp CIC Technology:\n- Hotline: ${hotline}\n- Email: ${email}\n- Địa chỉ: ${address}`;
      actionBtn = {
        type: 'navigate',
        label: isEn ? 'View Contact Page' : 'Xem Trang Liên hệ',
        href: `${prefix}/contact`,
      };
    } else {
      reply = isEn
        ? `Our automated assistant currently does not have enough catalog context to answer this directly. Please submit a quick consultation request or call Hotline ${hotline} so CIC engineers can recommend the best-fit solution for your workflow.`
        : `Hiện tại trợ lý tự động chưa có đủ dữ liệu đối chiếu cho câu hỏi này. Để kỹ sư CIC kiểm tra thông số, khả năng tương thích và giải pháp phù hợp nhất với bài toán của bạn, vui lòng đăng ký tư vấn nhanh hoặc gọi Hotline ${hotline}.`;
    }

    return {
      reply,
      intent,
      citations: [],
      suggestions: getDefaultSuggestions(input.locale),
      actionBtn,
      mode: 'rule_fallback',
    };
  }
}

export function resolveChatbotEngine(): ChatbotEngine {
  const configured = (process.env.CHATBOT_ENGINE || '').toLowerCase().trim();
  const hasWebhook = Boolean((process.env.CIC_CHATBOT_WEBHOOK_URL || '').trim());

  if (configured === 'external_api' || (!configured && hasWebhook)) {
    return new ExternalApiChatbotEngine();
  }
  if (configured === 'rule_fallback') {
    return new RuleFallbackChatbotEngine();
  }
  return new GroundedLlmChatbotEngine();
}
