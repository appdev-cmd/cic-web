export type FormLocale = 'vi' | 'en';

export const FORM_CONSENT_COPY: Record<FormLocale, string> = {
  vi: 'Tôi đồng ý để CIC sử dụng thông tin trên để liên hệ tư vấn giải pháp theo yêu cầu',
  en: 'I agree to allow CIC to use the information above to contact and consult on solutions as requested',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateFullName(value: string, locale: FormLocale = 'vi'): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return locale === 'en' ? 'Please enter your full name.' : 'Vui lòng nhập họ và tên.';
  }
  if (trimmed.length < 2) {
    return locale === 'en'
      ? 'Full name must be at least 2 characters.'
      : 'Họ và tên cần tối thiểu 2 ký tự.';
  }
  return null;
}

export function validatePhone(
  value: string,
  locale: FormLocale = 'vi',
  required = true
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required
      ? locale === 'en'
        ? 'Please enter your phone number.'
        : 'Vui lòng nhập số điện thoại liên hệ.'
      : null;
  }
  const normalized = trimmed.replace(/[\s.\-()]/g, '');
  if (!/^\+?[0-9]{9,15}$/.test(normalized)) {
    return locale === 'en'
      ? 'Invalid phone number (9–15 digits).'
      : 'Số điện thoại không hợp lệ (cần từ 9–15 chữ số).';
  }
  return null;
}

export function validateEmail(
  value: string,
  locale: FormLocale = 'vi',
  required = false
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required
      ? locale === 'en'
        ? 'Please enter your email address.'
        : 'Vui lòng nhập địa chỉ email.'
      : null;
  }
  if (!EMAIL_RE.test(trimmed)) {
    return locale === 'en'
      ? 'Please enter a valid email address.'
      : 'Địa chỉ email không đúng định dạng.';
  }
  return null;
}

export function validateRequiredText(
  value: string,
  labelVi: string,
  labelEn: string,
  locale: FormLocale = 'vi',
  minLength = 1
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return locale === 'en' ? `Please enter ${labelEn}.` : `Vui lòng nhập ${labelVi}.`;
  }
  if (minLength > 1 && trimmed.length < minLength) {
    return locale === 'en'
      ? `${labelEn} must be at least ${minLength} characters.`
      : `${labelVi} cần tối thiểu ${minLength} ký tự.`;
  }
  return null;
}

export function validateConsent(checked: boolean, locale: FormLocale = 'vi'): string | null {
  if (!checked) {
    return locale === 'en'
      ? 'Please confirm your consent so CIC can contact you regarding your request.'
      : 'Vui lòng tích đồng ý để CIC sử dụng thông tin và liên hệ tư vấn cho bạn.';
  }
  return null;
}
