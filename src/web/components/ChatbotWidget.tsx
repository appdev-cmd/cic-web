import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, X, Send, RefreshCw, ExternalLink, AlertTriangle } from 'lucide-react';
import { useI18n } from '@/shared/i18n';
import {
  CHATBOT_MAX_HISTORY_TURNS,
  CHATBOT_MAX_LAST_CITED_IDS,
  CHATBOT_MAX_MESSAGE_LENGTH,
  type ChatbotCitedItem,
  type ChatbotEntityType,
  type ChatbotHistoryTurn,
  type ChatbotResponse,
} from '@/features/chatbot/domain/chatbotContract';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  isError?: boolean;
  citations?: ChatbotCitedItem[];
  suggestions?: string[];
  actionBtn?: {
    label: string;
    action: () => void;
  };
}

interface ChatbotWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenConsultation: () => void;
  onNavigateView: (view: 'products' | 'services' | 'contact' | 'projects') => void;
  onNavigateHref?: (href: string) => void;
  currentPath?: string;
  hotline?: string;
  email?: string;
  address?: string;
}

export function ChatbotWidget({
  isOpen,
  onClose,
  onOpenConsultation,
  onNavigateView,
  onNavigateHref,
  currentPath,
  hotline = '024 3976 1381',
  email = 'info@cic.com.vn',
  address = 'Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Thanh Xuân, Hà Nội',
}: ChatbotWidgetProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId] = useState(() => 'session_' + Math.random().toString(36).substring(2, 9));
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const initialMessages: ChatMessage[] = [
    {
      id: '1',
      sender: 'bot',
      text: isEn
        ? 'Hello! I am the AI Assistant of CIC Technology. How can I assist you with software solutions, BIM consulting, and digital transformation services?'
        : 'Xin chào! Tôi là Trợ lý AI của CIC Technology. Tôi có thể hỗ trợ gì cho bạn về các giải pháp phần mềm, tư vấn BIM và dịch vụ chuyển đổi số?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: isEn
        ? [
            'Explore Construction & BIM Software',
            'Request Solution Consultation',
            'Contact Hotline & Email',
            'Services Offered by CIC'
          ]
        : [
            'Tìm hiểu phần mềm Xây dựng & BIM',
            'Đăng ký tư vấn giải pháp',
            'Liên hệ Hotline & Zalo',
            'Các dịch vụ CIC cung cấp'
          ]
    }
  ];

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);

  // Sync initial message on locale change
  useEffect(() => {
    setMessages(initialMessages);
  }, [locale]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleResetChat = () => {
    setMessages(initialMessages);
  };

  const getLocalFallbackResponse = (query: string): { botResponse: string; suggestions?: string[]; actionBtn?: ChatMessage['actionBtn'] } => {
    const lower = query.toLowerCase();
    let botResponse = '';
    let suggestions: string[] = [];
    let actionBtn: ChatMessage['actionBtn'] = undefined;

    if (lower.includes('xin chào') || lower.includes('hello') || lower.includes('hi')) {
      botResponse = isEn
        ? 'Happy to assist you! CIC Technology is a leading strategic partner in Construction, Transportation, Industrial engineering software and BIM consulting in Vietnam.'
        : 'Rất vui được hỗ trợ bạn! CIC Technology là đối tác chiến lược hàng đầu trong lĩnh vực phần mềm Xây dựng, Giao thông, Công nghiệp và tư vấn ứng dụng BIM tại Việt Nam.';
      suggestions = isEn
        ? ['View Product Catalog', 'Request Quotation', 'BIM Consulting Services']
        : ['Xem danh mục Sản phẩm', 'Đăng ký tư vấn báo giá', 'Dịch vụ Tư vấn BIM'];
    } else if (lower.includes('báo giá') || lower.includes('giá') || lower.includes('tư vấn') || lower.includes('đăng ký') || lower.includes('price') || lower.includes('quote')) {
      botResponse = isEn
        ? `To receive a detailed quotation and direct consultation tailored to your project requirements, you can submit our quick consultation form or call our Hotline at ${hotline}.`
        : `Để nhận báo giá chi tiết và được tư vấn trực tiếp theo nhu cầu dự án của bạn, bạn có thể gửi yêu cầu qua Form tư vấn nhanh hoặc liên hệ Hotline ${hotline}.`;
      actionBtn = {
        label: isEn ? 'Open Consultation Form' : 'Mở Form Đăng ký Tư vấn',
        action: () => {
          onClose();
          onOpenConsultation();
        }
      };
      suggestions = isEn
        ? [`Call Hotline: ${hotline}`, 'Contact Page']
        : [`Gọi Hotline: ${hotline}`, 'Trang liên hệ chi tiết'];
    } else if (lower.includes('bim') || lower.includes('xây dựng') || lower.includes('phần mềm') || lower.includes('sản phẩm') || lower.includes('software')) {
      botResponse = isEn
        ? 'CIC provides a comprehensive ecosystem of licensed engineering software for Construction, Structural analysis, Geotechnical, Infrastructure & advanced BIM solutions. You can browse our full catalog on the website.'
        : 'CIC cung cấp hệ sinh thái phần mềm bản quyền chuyên ngành Xây dựng, Kết cấu, Đất đai, Hạ tầng & giải pháp BIM tiên tiến. Bạn có thể xem danh mục sản phẩm đầy đủ trên website.';
      actionBtn = {
        label: isEn ? 'View Product Catalog' : 'Xem Danh mục Sản phẩm',
        action: () => {
          onClose();
          onNavigateView('products');
        }
      };
      suggestions = isEn
        ? ['BIM Consulting Services', 'Request Software Quote']
        : ['Dịch vụ Tư vấn BIM', 'Yêu cầu Báo giá phần mềm'];
    } else if (lower.includes('dịch vụ') || lower.includes('chuyển đổi số') || lower.includes('kiểm định') || lower.includes('service')) {
      botResponse = isEn
        ? 'CIC offers specialized engineering services: BIM Consulting & Implementation, Enterprise Digital Transformation Solutions, Structural Inspection & Testing, and Professional Training.'
        : 'CIC mang đến các dịch vụ chuyên sâu: Tư vấn & Triển khai BIM, Giải pháp Chuyển đổi số doanh nghiệp, Kiểm định & Thử nghiệm công trình, Đào tạo nhân lực.';
      actionBtn = {
        label: isEn ? 'Explore CIC Services' : 'Khám phá Dịch vụ CIC',
        action: () => {
          onClose();
          onNavigateView('services');
        }
      };
      suggestions = isEn
        ? ['Request Consultation', 'Featured Projects']
        : ['Đăng ký tư vấn', 'Dự án tiêu biểu'];
    } else if (lower.includes('dự án') || lower.includes('công trình') || lower.includes('đã làm') || lower.includes('project')) {
      botResponse = isEn
        ? 'CIC has partnered in over 500+ national key infrastructure, civil, and industrial projects throughout Vietnam.'
        : 'CIC đã đồng hành cùng hơn 500+ dự án trọng điểm quốc gia về giao thông, hạ tầng và dân dụng trên khắp 63 tỉnh thành Việt Nam.';
      actionBtn = {
        label: isEn ? 'View Featured Projects' : 'Xem các Dự án tiêu biểu',
        action: () => {
          onClose();
          onNavigateView('projects');
        }
      };
    } else if (lower.includes('hotline') || lower.includes('liên hệ') || lower.includes('sđt') || lower.includes('điện thoại') || lower.includes('zalo') || lower.includes('contact') || lower.includes('phone')) {
      botResponse = isEn
        ? `Direct contact information of CIC Technology:\n• Hotline: ${hotline}\n• Email: ${email}\n• Address: ${address}.`
        : `Thông tin liên hệ trực tiếp của CIC Technology:\n• Hotline: ${hotline}\n• Email: ${email}\n• Địa chỉ: ${address}.`;
      actionBtn = {
        label: isEn ? 'View Contact Information' : 'Xem thông tin Liên hệ',
        action: () => {
          onClose();
          onNavigateView('contact');
        }
      };
    } else {
      botResponse = isEn
        ? `Our automated assistant is currently unable to match detailed catalog data for this request. You can submit a quick consultation request or call Hotline ${hotline} for direct guidance from CIC specialists.`
        : `Hiện tại trợ lý tự động chưa thể đối chiếu đầy đủ dữ liệu cho yêu cầu này. Bạn có thể gửi yêu cầu tư vấn nhanh hoặc liên hệ Hotline ${hotline} để đội ngũ kỹ sư CIC hỗ trợ trực tiếp.`;
      suggestions = isEn
        ? ['Direct Consultation Request', `Contact Hotline ${hotline}`, 'View Software Products']
        : ['Đăng ký tư vấn trực tiếp', `Liên hệ Hotline ${hotline}`, 'Xem sản phẩm phần mềm'];
      actionBtn = {
        label: isEn ? 'Request Consultation Now' : 'Đăng ký tư vấn ngay',
        action: () => {
          onClose();
          onOpenConsultation();
        }
      };
    }

    return { botResponse, suggestions, actionBtn };
  };

  const navigateToHref = (href: string) => {
    onClose();
    if (onNavigateHref) {
      onNavigateHref(href);
    } else if (typeof window !== 'undefined') {
      window.location.assign(href);
    }
  };

  const getCitationTypeLabel = (type: ChatbotEntityType) => {
    if (isEn) {
      const enMap: Record<ChatbotEntityType, string> = {
        product: 'Product',
        service: 'Service',
        project: 'Project',
        event: 'Event',
      };
      return enMap[type];
    }
    const viMap: Record<ChatbotEntityType, string> = {
      product: 'Sản phẩm',
      service: 'Dịch vụ',
      project: 'Dự án',
      event: 'Sự kiện',
    };
    return viMap[type];
  };

  const handleSendMessage = async (textToSend?: string) => {
    if (isTyping) return;
    const query = (textToSend || input).trim().slice(0, CHATBOT_MAX_MESSAGE_LENGTH);
    if (!query) return;

    const history: ChatbotHistoryTurn[] = messages
      .slice(1)
      .filter((m) => !m.isError && m.text.trim())
      .slice(-CHATBOT_MAX_HISTORY_TURNS)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text.slice(0, CHATBOT_MAX_MESSAGE_LENGTH),
      }));

    const lastCitedMessage = [...messages]
      .reverse()
      .find((m) => m.sender === 'bot' && m.citations && m.citations.length > 0);
    const lastCitedIds = (lastCitedMessage?.citations || [])
      .map((c) => c.refId)
      .slice(0, CHATBOT_MAX_LAST_CITED_IDS);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          message: query,
          sessionId,
          locale: isEn ? 'en' : 'vi',
          currentPath,
          history,
          lastCitedIds,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.status === 429) {
        const rateData = (await response.json().catch(() => ({}))) as { error?: string };
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            isError: true,
            text:
              rateData.error ||
              (isEn
                ? 'You are sending messages too quickly. Please try again in a moment.'
                : 'Bạn đang gửi quá nhanh. Vui lòng thử lại sau ít phút.'),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }

      if (response.ok) {
        const data = (await response.json()) as Partial<ChatbotResponse> & { reply?: string | null };
        if (typeof data.reply === 'string' && data.reply.trim()) {
          const navHref = data.actionBtn?.type === 'navigate' ? data.actionBtn.href : undefined;
          const mappedActionBtn: ChatMessage['actionBtn'] =
            data.actionBtn?.type === 'consultation'
              ? {
                  label: data.actionBtn.label,
                  action: () => {
                    onClose();
                    onOpenConsultation();
                  },
                }
              : navHref && data.actionBtn
                ? {
                    label: data.actionBtn.label,
                    action: () => navigateToHref(navHref),
                  }
                : undefined;

          const botMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: data.reply.trim(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            citations: Array.isArray(data.citations) ? data.citations : undefined,
            suggestions: Array.isArray(data.suggestions) ? data.suggestions : undefined,
            actionBtn: mappedActionBtn,
          };
          setMessages((prev) => [...prev, botMsg]);
          return;
        }
      }

      const fallback = getLocalFallbackResponse(query);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: fallback.botResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: fallback.suggestions,
        actionBtn: fallback.actionBtn,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const fallback = getLocalFallbackResponse(query);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: fallback.botResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: fallback.suggestions,
        actionBtn: fallback.actionBtn,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.25 }}
        className="fixed right-4 sm:right-6 bottom-24 z-[110] w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden font-sans"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 text-white p-3.5 flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9.5 h-9.5 rounded-full bg-white text-orange-600 flex items-center justify-center shadow-md relative">
              <Bot className="w-5.5 h-5.5" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight">
                  {isEn ? 'CIC Assistant' : 'Trợ lý CIC'}
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20 text-white border border-white/30 backdrop-blur-xs">
                  {isEn ? 'Online' : 'Trực tuyến'}
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-orange-100 font-medium truncate max-w-[200px]">
                {isEn ? 'Software, BIM & Consulting Support' : 'Hỗ trợ giải pháp phần mềm & BIM'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleResetChat}
              title={isEn ? "Reset chat session" : "Làm mới cuộc trò chuyện"}
              className="p-1.5 hover:bg-white/15 rounded-lg text-orange-100 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title={isEn ? "Close chat" : "Đóng chat"}
              className="p-1.5 hover:bg-white/15 rounded-lg text-orange-100 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/60 custom-scrollbar text-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-1`}
            >
              <div className="flex items-end gap-2 max-w-[88%]">
                {msg.sender === 'bot' && (
                  <div className={`w-6 h-6 rounded-full ${msg.isError ? 'bg-amber-600' : 'bg-orange-600'} text-white flex items-center justify-center shrink-0 text-[10px] font-bold shadow-sm mb-0.5`}>
                    {msg.isError ? <AlertTriangle className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>
                )}
                <div
                  className={`p-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-orange-600 text-white rounded-br-none shadow-sm'
                      : msg.isError
                      ? 'bg-amber-50 text-amber-900 border border-amber-200 rounded-bl-none shadow-sm'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-none shadow-sm'
                  } whitespace-pre-line leading-relaxed font-medium`}
                >
                  {msg.text}
                </div>
              </div>

              {/* Grounded Entity Citations if available */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="pl-8 flex flex-wrap gap-1.5 pt-1">
                  {msg.citations.map((cite) => (
                    <button
                      key={cite.refId}
                      type="button"
                      onClick={() => navigateToHref(cite.url)}
                      className="inline-flex items-center gap-1.5 bg-orange-50/90 hover:bg-orange-100 text-orange-700 border border-orange-200/90 text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-left"
                    >
                      <span className="text-[10px] font-bold uppercase text-orange-600">
                        {getCitationTypeLabel(cite.type)}:
                      </span>
                      <span className="truncate max-w-[200px]">{cite.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {/* Action Button if available */}
              {msg.actionBtn && (
                <div className="pl-8 pt-0.5">
                  <button
                    onClick={msg.actionBtn.action}
                    className="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    <span>{msg.actionBtn.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Suggestion Pills */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="pl-8 flex flex-wrap gap-1.5 pt-1">
                  {msg.suggestions.map((sug, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(sug)}
                      className="bg-white hover:bg-orange-50 text-slate-700 hover:text-orange-600 border border-slate-200 hover:border-orange-200 text-[11px] font-medium px-2.5 py-1 rounded-full transition-all cursor-pointer shadow-2xs"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}

              <span className="text-[10px] text-slate-400 px-1">{msg.timestamp}</span>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center shrink-0 text-[10px]">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-bl-none shadow-2xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Footer */}
        <div className="p-3 bg-white border-t border-slate-200 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              maxLength={CHATBOT_MAX_MESSAGE_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isEn ? "Type your question..." : "Nhập câu hỏi của bạn..."}
              className="flex-1 bg-slate-100 border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-xl focus:outline-none focus:border-orange-500 focus:bg-white transition-all placeholder-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white p-2.5 rounded-xl transition-all shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
