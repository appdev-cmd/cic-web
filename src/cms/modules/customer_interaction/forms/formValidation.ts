import type { EmailTemplate } from '../../email_templates/types';
import type { FormFormData } from './types';

const SAFE_CODE_REGEX = /^[a-z0-9][a-z0-9_-]*$/i;

export interface FormValidationResult {
  error: string | null;
  focusTab?: 'fields' | 'basic' | 'submit_actions';
}

/**
 * Pure validation helper for Form Builder draft & publish actions.
 * Returns a Vietnamese error message + the tab to focus when invalid.
 */
export function validateFormBuilder(
  formData: FormFormData,
  action: 'draft' | 'publish',
  emailTemplates: EmailTemplate[]
): FormValidationResult {
  const missingCore: string[] = [];
  if (!formData.adminName.trim()) missingCore.push('Tên quản trị');
  if (!formData.title.trim()) missingCore.push('Tiêu đề hiển thị');
  if (!formData.code.trim()) missingCore.push('Mã biểu mẫu');

  if (missingCore.length > 0) {
    return {
      error: `Vui lòng nhập đầy đủ thông tin bắt buộc: ${missingCore.join(', ')}.`,
      focusTab: 'basic',
    };
  }

  if (!SAFE_CODE_REGEX.test(formData.code.trim())) {
    return {
      error: 'Mã biểu mẫu chỉ được chứa chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).',
      focusTab: 'basic',
    };
  }

  if (formData.fields.length === 0 || formData.fields.some((field) => !field.fieldKey.trim() || !field.label.trim())) {
    return {
      error: 'Biểu mẫu phải có ít nhất một trường và mỗi trường phải có mã cùng nhãn hiển thị.',
      focusTab: 'fields',
    };
  }

  if (action !== 'publish') {
    return { error: null };
  }

  const keys = formData.fields.map((field) => field.fieldKey.trim().toLowerCase());
  const positions = formData.fields.map((field) => field.position);
  if (new Set(keys).size !== keys.length || new Set(positions).size !== positions.length) {
    return {
      error: 'Mã trường và thứ tự hiển thị không được trùng nhau.',
      focusTab: 'fields',
    };
  }

  if (
    !formData.submitConfig.saveToDatabase ||
    !formData.submitConfig.submitButtonText?.trim() ||
    !formData.submitConfig.successMessage.trim()
  ) {
    return {
      error: 'Cần bật lưu submission, có tên nút gửi và thông báo thành công trước khi xuất bản.',
      focusTab: 'submit_actions',
    };
  }

  const redirectUrl = (formData.submitConfig.redirectUrl || '').trim();
  if (redirectUrl) {
    const validInternal = redirectUrl.startsWith('/') && !redirectUrl.startsWith('//');
    let validExternal = false;
    if (/^https?:\/\//i.test(redirectUrl)) {
      try {
        const parsed = new URL(redirectUrl);
        validExternal = Boolean(parsed.hostname && (parsed.hostname === 'localhost' || parsed.hostname.includes('.')));
      } catch {
        validExternal = false;
      }
    }
    if (!validInternal && !validExternal) {
      return {
        error: 'URL chuyển hướng sau khi gửi không hợp lệ (chỉ dùng đường dẫn nội bộ /... hoặc https://tên-miền).',
        focusTab: 'submit_actions',
      };
    }
  }

  const activeSheetsDest = (formData.destinations || []).find(
    (dest) => dest.destinationType === 'google_sheets' && dest.isEnabled
  );
  if (activeSheetsDest) {
    const spreadsheetId =
      typeof (activeSheetsDest.config as { spreadsheetId?: unknown })?.spreadsheetId === 'string'
        ? ((activeSheetsDest.config as { spreadsheetId?: string }).spreadsheetId ?? '').trim()
        : '';
    if (!spreadsheetId) {
      return {
        error: 'Vui lòng nhập đường dẫn hoặc Spreadsheet ID Google Sheets trước khi xuất bản (hoặc tắt đồng bộ Google Sheets).',
        focusTab: 'submit_actions',
      };
    }
  }

  const adminTemplateId = (formData.submitConfig.adminEmailTemplate || '').trim();
  const adminTemplate = adminTemplateId
    ? emailTemplates.find((item) => item.id === adminTemplateId)
    : undefined;
  if (formData.submitConfig.sendAdminEmail) {
    if (!formData.submitConfig.adminEmails.length) {
      return {
        error: 'Email quản trị cần ít nhất một địa chỉ người nhận.',
        focusTab: 'submit_actions',
      };
    }
    // Empty adminEmailTemplate means "Gửi bảng dữ liệu mặc định" (supported by email adapter).
    if (adminTemplateId && (!adminTemplate || adminTemplate.status !== 'active')) {
      return {
        error: 'Mẫu email quản trị đã chọn không tồn tại hoặc chưa ở trạng thái Đang sử dụng.',
        focusTab: 'submit_actions',
      };
    }
  }

  const customerTemplateId = (formData.submitConfig.confirmationEmailTemplate || '').trim();
  const customerTemplate = customerTemplateId
    ? emailTemplates.find((item) => item.id === customerTemplateId)
    : undefined;
  if (formData.submitConfig.sendConfirmationEmail && (!customerTemplate || customerTemplate.status !== 'active')) {
    return {
      error: 'Email xác nhận cần một mẫu khách hàng đang sử dụng.',
      focusTab: 'submit_actions',
    };
  }

  return { error: null };
}
