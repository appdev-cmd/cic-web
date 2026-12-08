import { z } from 'zod';
import { validateSmtpHostFormat } from '@/shared/security/smtpHostValidation';

const CONTROL_OR_INVISIBLE_REGEX = /[\x00-\x1F\x7F\u200B-\u200D\uFEFF]/;
const PRINTABLE_ASCII_NO_SPACE_REGEX = /^[\x21-\x7E]{1,500}$/;
const GEMINI_MODEL_REGEX = /^[a-zA-Z0-9._-]{2,80}$/;
const RFC5322_UNSAFE_DISPLAY_CHARS = /[\x00-\x1F\x7F\u200B-\u200D\uFEFF"\\<>]/;

const cleanString = (label: string, maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `${label} tối đa ${maxLength} ký tự.`)
    .refine(
      (val) => !CONTROL_OR_INVISIBLE_REGEX.test(val),
      `${label} chứa ký tự điều khiển hoặc ký tự ẩn không hợp lệ.`
    );

export const saveGeminiIntegrationSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .max(500, 'Gemini API Key tối đa 500 ký tự.')
    .refine(
      (val) => val === '' || PRINTABLE_ASCII_NO_SPACE_REGEX.test(val),
      'Gemini API Key chỉ được chứa ký tự ASCII chuẩn (không chứa khoảng trắng, xuống dòng hoặc ký tự ẩn).'
    )
    .optional(),
  clearApiKey: z.boolean().optional(),
  model: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (!CONTROL_OR_INVISIBLE_REGEX.test(val) && GEMINI_MODEL_REGEX.test(val)),
      'Tên model Gemini chỉ được chứa chữ, số, ".", "_" hoặc "-" (2–80 ký tự).'
    )
    .optional(),
  fallbackModel: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (!CONTROL_OR_INVISIBLE_REGEX.test(val) && GEMINI_MODEL_REGEX.test(val)),
      'Tên model dự phòng chỉ được chứa chữ, số, ".", "_" hoặc "-" (2–80 ký tự).'
    )
    .optional(),
});

export const saveSmtpIntegrationSchema = z.object({
  host: z
    .string()
    .trim()
    .max(253, 'SMTP Host tối đa 253 ký tự.')
    .superRefine((val, ctx) => {
      if (val === '') return;
      const res = validateSmtpHostFormat(val);
      if ('reason' in res) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.reason });
      }
    })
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
  user: cleanString('Tài khoản SMTP', 254).optional(),
  pass: cleanString('Mật khẩu SMTP', 500).optional(),
  clearPass: z.boolean().optional(),
  fromName: z
    .string()
    .trim()
    .max(120, 'Tên người gửi tối đa 120 ký tự.')
    .refine(
      (val) => !RFC5322_UNSAFE_DISPLAY_CHARS.test(val),
      'Tên người gửi không được chứa dấu ngoặc kép ("), dấu < >, \\ hoặc ký tự xuống dòng.'
    )
    .optional(),
  fromAddress: z
    .string()
    .trim()
    .max(254, 'Email người gửi tối đa 254 ký tự.')
    .refine(
      (val) => !CONTROL_OR_INVISIBLE_REGEX.test(val),
      'Email người gửi chứa ký tự điều khiển không hợp lệ.'
    )
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Email người gửi không đúng định dạng.'
    )
    .optional(),
  adminNotificationEmail: z
    .string()
    .trim()
    .max(500, 'Email nhận thông báo tối đa 500 ký tự.')
    .refine(
      (val) => !CONTROL_OR_INVISIBLE_REGEX.test(val),
      'Email nhận thông báo chứa ký tự điều khiển không hợp lệ.'
    )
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
    .refine((val) => !CONTROL_OR_INVISIBLE_REGEX.test(val), 'Email không hợp lệ.')
    .refine((val) => z.string().email().safeParse(val).success, 'Vui lòng nhập địa chỉ email nhận hợp lệ.'),
});

export type SaveGeminiIntegrationInput = z.infer<typeof saveGeminiIntegrationSchema>;
export type SaveSmtpIntegrationInput = z.infer<typeof saveSmtpIntegrationSchema>;
export type ClearIntegrationGroupInput = z.infer<typeof clearIntegrationGroupSchema>;
export type TestSmtpEmailInput = z.infer<typeof testSmtpEmailSchema>;
