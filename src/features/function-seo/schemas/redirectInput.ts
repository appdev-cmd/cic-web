import { z } from 'zod';

const RESERVED_SOURCE_PREFIXES = ['/cms', '/api', '/auth', '/_next'];
const RESERVED_SOURCE_EXACT = new Set(['/sitemap.xml', '/robots.txt', '/favicon.ico', '/']);

function isSafeSourcePath(val: string): boolean {
  if (!val.startsWith('/') || val.startsWith('//')) return false;
  const lowered = val.trim().toLowerCase();
  const normalized = lowered === '/' ? '/' : lowered.replace(/\/+$/, '') || '/';
  if (RESERVED_SOURCE_EXACT.has(normalized)) return false;
  return !RESERVED_SOURCE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function isSafeTargetPath(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

export const redirectInputSchema = z.object({
  id: z.number().optional(),
  sourcePath: z
    .string()
    .trim()
    .min(1, 'URL cũ không được để trống')
    .refine((val) => val.startsWith('/') && !val.startsWith('//'), {
      message: 'URL cũ phải bắt đầu bằng dấu / và không được dùng //',
    })
    .refine(isSafeSourcePath, {
      message: 'Không được tạo chuyển hướng cho trang chủ hoặc đường dẫn hệ thống (/cms, /api, /auth, /_next, /sitemap.xml, /robots.txt)',
    }),
  targetPath: z
    .string()
    .trim()
    .min(1, 'URL đích không được để trống')
    .refine(isSafeTargetPath, {
      message: 'URL đích phải bắt đầu bằng / hoặc http(s):// hợp lệ và không được dùng //',
    }),
  statusCode: z.union([z.literal(301), z.literal(302)]),
  source: z.string().optional().default('Thủ công'),
  isActive: z.boolean().optional().default(true),
  note: z.string().nullable().optional(),
});

export type RedirectInput = z.infer<typeof redirectInputSchema>;
