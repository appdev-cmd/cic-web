import { z } from 'zod';

export const CONTACT_PAGE_CONFIG_KEY = 'contact_page_config';

export const contactTrustPointSchema = z.object({
  prefix: z.string().trim().max(40).default(''),
  label: z.string().trim().min(1).max(120),
});

export const contactIntentCardSchema = z.object({
  topicKey: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(180).default(''),
});

export const contactTopicOptionSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
});

export const contactPageLocaleTextSchema = z.object({
  breadcrumbLabel: z.string().trim().min(1).max(60),
  heroEyebrow: z.string().trim().min(1).max(80),
  workingHoursBadge: z.string().trim().min(1).max(80),
  heroTitleLine1: z.string().trim().min(1).max(80),
  heroTitleLine2: z.string().trim().min(1).max(80),
  heroDescription: z.string().trim().min(1).max(400),
  trustPoints: z.array(contactTrustPointSchema).max(4),
  needsLabel: z.string().trim().min(1).max(80),
  intentCards: z.array(contactIntentCardSchema).min(1).max(6),
  channelsTitle: z.string().trim().min(1).max(100),
  zaloTitle: z.string().trim().min(1).max(80),
  zaloSubtitle: z.string().trim().min(1).max(120),
  emailSubtitle: z.string().trim().min(1).max(120),
  branchesTitle: z.string().trim().min(1).max(100),
  mapBarTitle: z.string().trim().min(1).max(100),
  formTitle: z.string().trim().min(1).max(100),
  formSubtitle: z.string().trim().min(1).max(260),
  topicLabel: z.string().trim().min(1).max(80),
  topics: z.array(contactTopicOptionSchema).min(1).max(8),
  defaultTopicKey: z.string().trim().min(1).max(60),
  notePlaceholder: z.string().trim().max(200),
  extraDetailsLabel: z.string().trim().max(120),
  extraDetailsHint: z.string().trim().max(60),
  submitLabel: z.string().trim().min(1).max(80),
  securityFootnote: z.string().trim().max(260),
});

export const contactPageConfigSaveSchema = z.object({
  vi: contactPageLocaleTextSchema,
  en: contactPageLocaleTextSchema,
});

export type ContactTrustPoint = z.infer<typeof contactTrustPointSchema>;
export type ContactIntentCard = z.infer<typeof contactIntentCardSchema>;
export type ContactTopicOption = z.infer<typeof contactTopicOptionSchema>;
export type ContactPageLocaleText = z.infer<typeof contactPageLocaleTextSchema>;
export type ContactPageConfigBilingual = z.infer<typeof contactPageConfigSaveSchema>;
export type ContactPageConfigView = ContactPageLocaleText;

export const DEFAULT_CONTACT_PAGE_CONFIG: ContactPageConfigBilingual = {
  vi: {
    breadcrumbLabel: 'Liên hệ',
    heroEyebrow: 'LIÊN HỆ & KẾT NỐI',
    workingHoursBadge: 'T2–T6 · 08:00–17:00',
    heroTitleLine1: 'KẾT NỐI',
    heroTitleLine2: 'CHUYÊN GIA CIC',
    heroDescription:
      'Bạn cần báo giá, gia hạn hay tư vấn giải pháp? Để lại thông tin để CIC kết nối bạn với bộ phận phù hợp.',
    trustPoints: [
      { prefix: 'Từ 1990', label: 'Đồng hành cùng khách hàng' },
      { prefix: '', label: 'Phần mềm & chuyển đổi số' },
      { prefix: '', label: 'Tư vấn theo nhu cầu' },
    ],
    needsLabel: 'BẠN ĐANG CẦN…',
    intentCards: [
      {
        topicKey: 'quote',
        title: 'Báo giá bản quyền',
        description: 'Tư vấn giấy phép và phương án đầu tư',
      },
      {
        topicKey: 'renewal',
        title: 'Gia hạn & nâng cấp',
        description: 'Kiểm tra thời hạn, bổ sung giấy phép',
      },
      {
        topicKey: 'solution',
        title: 'Tư vấn giải pháp',
        description: 'BIM, CDE, phần mềm & chuyển đổi số',
      },
      {
        topicKey: 'technical',
        title: 'Hỗ trợ kỹ thuật',
        description: 'Cài đặt, kích hoạt và xử lý lỗi',
      },
    ],
    channelsTitle: 'Trao đổi trực tiếp',
    zaloTitle: 'Chat Zalo OA',
    zaloSubtitle: 'CIC Official · Gửi ảnh, tài liệu',
    emailSubtitle: 'Gửi yêu cầu & hồ sơ dự án',
    branchesTitle: 'Văn phòng & Bản đồ',
    mapBarTitle: 'Mở bản đồ Google Maps',
    formTitle: 'Gửi yêu cầu tư vấn',
    formSubtitle: 'Chọn nhu cầu và để lại số điện thoại, email để chuyên gia CIC liên hệ.',
    topicLabel: 'Nhu cầu của bạn',
    topics: [
      { key: 'quote', label: 'Báo giá' },
      { key: 'renewal', label: 'Gia hạn' },
      { key: 'solution', label: 'Tư vấn giải pháp' },
      { key: 'training', label: 'Đào tạo' },
      { key: 'technical', label: 'Hỗ trợ kỹ thuật' },
      { key: 'other', label: 'Khác' },
    ],
    defaultTopicKey: 'solution',
    notePlaceholder: 'Mô tả ngắn nhu cầu của bạn (không bắt buộc)',
    extraDetailsLabel: 'Thêm họ tên, công ty / đơn vị',
    extraDetailsHint: 'Không bắt buộc',
    submitLabel: 'Yêu cầu CIC gọi lại',
    securityFootnote: 'Bảo mật dữ liệu theo tiêu chuẩn ISO/IEC 27001 & Nghị định 13/2023/NĐ-CP.',
  },
  en: {
    breadcrumbLabel: 'Contact',
    heroEyebrow: 'CONTACT & CONNECT',
    workingHoursBadge: 'Mon–Fri · 08:00–17:00',
    heroTitleLine1: 'CONNECT WITH',
    heroTitleLine2: 'CIC EXPERTS',
    heroDescription:
      'Need a license quote, renewal, or solution consultation? Leave your details and CIC will connect you with the right team.',
    trustPoints: [
      { prefix: 'Since 1990', label: 'Trusted industry partner' },
      { prefix: '', label: 'Software & digital transformation' },
      { prefix: '', label: 'Tailored advisory' },
    ],
    needsLabel: 'WHAT DO YOU NEED…',
    intentCards: [
      {
        topicKey: 'quote',
        title: 'License Quotation',
        description: 'Licensing options & investment plan',
      },
      {
        topicKey: 'renewal',
        title: 'Renewal & Upgrade',
        description: 'Check expiry and add seats',
      },
      {
        topicKey: 'solution',
        title: 'Solution Consulting',
        description: 'BIM, CDE, software & digital transformation',
      },
      {
        topicKey: 'technical',
        title: 'Technical Support',
        description: 'Setup, activation & troubleshooting',
      },
    ],
    channelsTitle: 'Direct Channels',
    zaloTitle: 'Zalo OA Chat',
    zaloSubtitle: 'CIC Official · Send images & files',
    emailSubtitle: 'Send inquiries & project briefs',
    branchesTitle: 'Offices & Map',
    mapBarTitle: 'Open in Google Maps',
    formTitle: 'Send Consultation Request',
    formSubtitle: 'Select a topic and leave your phone number and email so our team can reach out.',
    topicLabel: 'Your Requirement',
    topics: [
      { key: 'quote', label: 'Quotation' },
      { key: 'renewal', label: 'Renewal' },
      { key: 'solution', label: 'Solution Consulting' },
      { key: 'training', label: 'Training' },
      { key: 'technical', label: 'Technical Support' },
      { key: 'other', label: 'Other' },
    ],
    defaultTopicKey: 'solution',
    notePlaceholder: 'Briefly describe your requirements (optional)',
    extraDetailsLabel: 'Add full name, company / organization',
    extraDetailsHint: 'Optional',
    submitLabel: 'Request a Callback',
    securityFootnote: 'Data protected under ISO/IEC 27001 and personal data protection regulations.',
  },
};

function parseLocaleJson(
  raw: string | null | undefined,
  fallback: ContactPageLocaleText,
): ContactPageLocaleText {
  if (!raw || !raw.trim()) return fallback;
  try {
    const parsedJson = JSON.parse(raw) as unknown;
    if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
      return fallback;
    }
    const merged = { ...fallback, ...(parsedJson as Record<string, unknown>) };
    const result = contactPageLocaleTextSchema.safeParse(merged);
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

export function mergeContactPageConfig(
  rawVi?: string | null,
  rawEn?: string | null,
): ContactPageConfigBilingual {
  return {
    vi: parseLocaleJson(rawVi, DEFAULT_CONTACT_PAGE_CONFIG.vi),
    en: parseLocaleJson(rawEn, DEFAULT_CONTACT_PAGE_CONFIG.en),
  };
}

export function pickContactPageConfigView(
  config: ContactPageConfigBilingual,
  locale: 'vi' | 'en',
): ContactPageConfigView {
  return locale === 'en' ? config.en : config.vi;
}
