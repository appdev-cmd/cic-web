import { z } from 'zod';

const NO_CRLF_REGEX = /[\r\n]/;
const GEMINI_MODEL_REGEX = /^[a-zA-Z0-9._-]{2,80}$/;
const SMTP_HOSTNAME_REGEX = /^[a-zA-Z0-9.-]{1,253}$/;

const BLOCKED_SMTP_HOSTS = new Set([
  'localhost',
  'localhost.localdomain',
  '0.0.0.0',
  '::1',
  '[::1]',
  '127.0.0.1',
  '169.254.169.254',
  'metadata.google.internal',
  'metadata',
]);

export function isBlockedSmtpHost(rawHost: string): boolean {
  const normalized = rawHost.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!normalized) return false;
  if (BLOCKED_SMTP_HOSTS.has(normalized)) return true;
  if (normalized.endsWith('.localhost')) return true;
  if (normalized.startsWith('127.')) return true;
  if (normalized.startsWith('169.254.')) return true;
  if (normalized.startsWith('fe80:')) return true;
  return false;
}

const noCrLfString = (label: string, maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `${label} tối đa ${maxLength} ký tự.`)
    .refine((val) => !NO_CRLF_REGEX.test(val), `${label} không được chứa ký tự xuống dòng.`);

export const saveGeminiIntegrationSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .max(500, 'Gemini API Key tối đa 500 ký tự.')
    .refine((val) => !val || !/\s/.test(val), 'Gemini API Key không hợp lệ (không được chứa khoảng trắng).')
    .optional(),
  clearApiKey: z.boolean().optional(),
  model: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || GEMINI_MODEL_REGEX.test(val),
      'Tên model Gemini chỉ được chứa chữ, số, ".", "_" hoặc "-" (2–80 ký tự).'
    )
    .optional(),
  fallbackModel: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || GEMINI_MODEL_REGEX.test(val),
      'Tên model dự phòng chỉ được chứa chữ, số, ".", "_" hoặc "-" (2–80 ký tự).'
    )
    .optional(),
});

export const saveSmtpIntegrationSchema = z.object({
  host: z
    .string()
    .trim()
    .max(253, 'SMTP Host tối đa 253 ký tự.')
    .refine(
      (val) => val === '' || (!NO_CRLF_REGEX.test(val) && !/\s/.test(val) && SMTP_HOSTNAME_REGEX.test(val)),
      'SMTP Host không đúng định dạng tên miền hoặc IP hợp lệ.'
    )
    .refine(
      (val) => val === '' || !isBlockedSmtpHost(val),
      'SMTP Host không được trỏ tới địa chỉ loopback hoặc metadata nội bộ.'
    )
    .optional(),
  port: z
    .string()
    .trim()
    .refine((val) => {
      if (val === '') return true;
      if (!/^\d{1,5}$/.test(val)) return false;
      const num = Number(val);
      return Number.isInteger(num) && num >= 1 && num <= 65535;
    }, 'SMTP Port phải là số nguyên từ 1 đến 65535.')
    .optional(),
  secure: z.enum(['', 'auto', 'true', 'false']).optional(),
  user: noCrLfString('Tài khoản SMTP', 254).optional(),
  pass: noCrLfString('Mật khẩu SMTP', 500).optional(),
  clearPass: z.boolean().optional(),
  fromName: noCrLfString('Tên người gửi', 120).optional(),
  fromAddress: z
    .string()
    .trim()
    .max(254, 'Email người gửi tối đa 254 ký tự.')
    .refine((val) => !NO_CRLF_REGEX.test(val), 'Email người gửi không được chứa ký tự xuống dòng.')
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Email người gửi không đúng định dạng.'
    )
    .optional(),
  adminNotificationEmail: z
    .string()
    .trim()
    .max(500, 'Email nhận thông báo tối đa 500 ký tự.')
    .refine((val) => !NO_CRLF_REGEX.test(val), 'Email nhận thông báo không được chứa ký tự xuống dòng.')
    .refine((val) => {
      if (val === '') return true;
      const emails = val
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      return emails.length > 0 && emails.every((addr) => z.string().email().safeParse(addr).success);
    }, 'Email nhận thông báo phải là địa chỉ email hợp lệ (nhiều email cách nhau bằng dấu phẩy).')
    .optional(),
});

export const clearIntegrationGroupSchema = z.object({
  category: z.enum(['gemini', 'smtp']),
});

export const testSmtpEmailSchema = z.object({
  recipientEmail: z
    .string()
    .trim()
    .max(254, 'Email nhận thử nghiệm quá dài.')
    .refine((val) => !NO_CRLF_REGEX.test(val), 'Email không hợp lệ.')
    .refine((val) => z.string().email().safeParse(val).success, 'Vui lòng nhập địa chỉ email nhận hợp lệ.'),
});

export type SaveGeminiIntegrationInput = z.infer<typeof saveGeminiIntegrationSchema>;
export type SaveSmtpIntegrationInput = z.infer<typeof saveSmtpIntegrationSchema>;
export type ClearIntegrationGroupInput = z.infer<typeof clearIntegrationGroupSchema>;
export type TestSmtpEmailInput = z.infer<typeof testSmtpEmailSchema>;
