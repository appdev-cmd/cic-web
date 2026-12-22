import type { EmailTemplate } from '../../email_templates/types';
import {
  extractEmbedFormKeyFromInput,
  isValidEmbedFormKey,
} from '@/shared/embedFormContract';
import type { CtaFormData } from './types';

const SAFE_CODE_REGEX = /^[a-z0-9][a-z0-9_-]*$/i;

function isValidHttpUrl(trimmed: string): boolean {
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.trim();
    if (!host) return false;
    return host === 'localhost' || host.includes('.');
  } catch {
    return false;
  }
}

function isSafeRedirectUrl(url: string, type: 'redirect_internal' | 'redirect_external'): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^(?:javascript|vbscript|data):/i.test(trimmed)) return false;
  if (type === 'redirect_internal') {
    if (trimmed.startsWith('/')) {
      return !trimmed.startsWith('//');
    }
    return isValidHttpUrl(trimmed);
  }
  return isValidHttpUrl(trimmed);
}

/**
 * Pure validation helper for CTA draft & publish actions.
 * Returns a human-readable Vietnamese error message, or null when valid.
 */
export function validateCtaForm(
  formData: CtaFormData,
  action: 'draft' | 'publish',
  selectedEmailTemplate?: EmailTemplate
): string | null {
  const missingCore: string[] = [];
  if (!formData.adminName.trim()) missingCore.push('Tên quản trị');
  if (!formData.displayText.trim()) missingCore.push('Nội dung hiển thị');
  if (!formData.code.trim()) missingCore.push('Mã CTA');

  if (missingCore.length > 0) {
    return `Vui lòng nhập đầy đủ thông tin bắt buộc: ${missingCore.join(', ')}.`;
  }

  if (!SAFE_CODE_REGEX.test(formData.code.trim())) {
    return 'Mã CTA chỉ được chứa chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).';
  }

  const config = formData.actionConfig;
  if (
    (config.type === 'redirect_internal' || config.type === 'redirect_external') &&
    config.url?.trim() &&
    !isSafeRedirectUrl(config.url, config.type)
  ) {
    return config.type === 'redirect_external'
      ? 'Đường dẫn liên kết ngoài chưa hợp lệ (ví dụ: https://cic.com.vn).'
      : 'Đường dẫn nội bộ không hợp lệ (cần bắt đầu bằng / hoặc https://tên-miền, không dùng //).';
  }

  if (config.type === 'embed_form_page') {
    const extracted = extractEmbedFormKeyFromInput(config.embedFormKey || '');
    if (extracted && !isValidEmbedFormKey(extracted)) {
      return 'Mã Form nhúng không hợp lệ (chỉ gồm chữ thường a-z, số 0-9 và dấu gạch ngang -, dài 3–60 ký tự).';
    }
    if (action === 'publish' && !extracted) {
      return 'Hãy nhập mã Form nhúng (data-cic-form-embed) trước khi xuất bản CTA.';
    }
  }

  if (action !== 'publish') {
    return null;
  }

  const missingActionValue =
    (config.type === 'open_form' && !config.formId) ||
    ((config.type === 'redirect_internal' || config.type === 'redirect_external') && !config.url?.trim()) ||
    (config.type === 'scroll_to_section' && !config.sectionId?.trim()) ||
    (config.type === 'download_file' && !config.fileId) ||
    (config.type === 'call_phone' && !config.phoneNumber?.trim());

  if (missingActionValue) {
    return 'Hãy điền đầy đủ cấu hình hành động trước khi xuất bản CTA.';
  }

  if (config.type === 'send_email') {
    if (!config.emailAddress?.trim() || !config.emailTemplateId) {
      return 'CTA gửi email phải có địa chỉ nhận và mẫu email trước khi xuất bản.';
    }
    if (!selectedEmailTemplate || selectedEmailTemplate.status !== 'active') {
      return 'Chỉ được xuất bản CTA khi mẫu email đã ở trạng thái Đang sử dụng.';
    }
    if (config.reviewBeforeSend !== true) {
      return 'CTA gửi email trực tiếp phải bật bước xem trước trước khi gửi.';
    }
  }

  return null;
}
