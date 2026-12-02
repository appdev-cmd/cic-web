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

  const adminTemplate = emailTemplates.find((item) => item.id === formData.submitConfig.adminEmailTemplate);
  const customerTemplate = emailTemplates.find((item) => item.id === formData.submitConfig.confirmationEmailTemplate);
  if (
    formData.submitConfig.sendAdminEmail &&
    (!formData.submitConfig.adminEmails.length || !adminTemplate || adminTemplate.status !== 'active')
  ) {
    return {
      error: 'Email quản trị cần người nhận và một mẫu nội bộ đang sử dụng.',
      focusTab: 'submit_actions',
    };
  }
  if (formData.submitConfig.sendConfirmationEmail && (!customerTemplate || customerTemplate.status !== 'active')) {
    return {
      error: 'Email xác nhận cần một mẫu khách hàng đang sử dụng.',
      focusTab: 'submit_actions',
    };
  }

  return { error: null };
}
