import { z } from 'zod';

export interface SelfAccountAgency {
  id: string;
  code: string;
  name: string;
}

export interface SelfAccountProfile {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  summary: string;
  avatar: string;
  accountStatus: 'active' | 'deactivated' | 'suspended';
  roleLabel: string;
  agencies: SelfAccountAgency[];
  lastVisitTime: string | null;
  passwordChangedAt: string | null;
}

function isSafeAvatarUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const updateMyAccountProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên cần tối thiểu 2 ký tự.')
    .max(120, 'Họ và tên tối đa 120 ký tự.'),
  phone: z.string().trim().max(40, 'Số điện thoại tối đa 40 ký tự.').optional().default(''),
  address: z.string().trim().max(255, 'Địa chỉ tối đa 255 ký tự.').optional().default(''),
  summary: z.string().trim().max(1000, 'Ghi chú tối đa 1000 ký tự.').optional().default(''),
  avatar: z
    .string()
    .trim()
    .max(500, 'Đường dẫn ảnh đại diện tối đa 500 ký tự.')
    .refine(isSafeAvatarUrl, 'Đường dẫn ảnh đại diện không hợp lệ (chỉ chấp nhận /api/media/... hoặc http(s)://).')
    .optional()
    .default(''),
});

export type UpdateMyAccountProfileInput = z.infer<typeof updateMyAccountProfileSchema>;

export function splitVietnameseFullName(fullName: string): { lname: string; fname: string } {
  const normalized = fullName.trim().replace(/\s+/g, ' ');
  if (!normalized) return { lname: '', fname: '' };
  const lastSpaceIndex = normalized.lastIndexOf(' ');
  if (lastSpaceIndex <= 0) {
    return { lname: '', fname: normalized };
  }
  return {
    lname: normalized.slice(0, lastSpaceIndex).trim(),
    fname: normalized.slice(lastSpaceIndex + 1).trim(),
  };
}
