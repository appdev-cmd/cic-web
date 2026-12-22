export const CONSULTATION_NEEDS_EN = [
  'Product & Solution Pricing Consultation',
  'Download Software & Request Trial',
  'Purchase Software License / Equipment',
  'Digital Transformation & BIM Consultation',
  'Training & Technical Support',
  'Other Inquiry',
] as const;

export const CONSULTATION_NEEDS_VI = [
  'Tư vấn báo giá sản phẩm & giải pháp',
  'Tải phần mềm & dùng thử',
  'Đăng ký mua bản quyền / thiết bị',
  'Tư vấn chuyển đổi số & BIM',
  'Đào tạo & Hỗ trợ kỹ thuật',
  'Nhu cầu khác',
] as const;

export function getConsultationNeeds(locale: 'vi' | 'en'): readonly string[] {
  return locale === 'en' ? CONSULTATION_NEEDS_EN : CONSULTATION_NEEDS_VI;
}
