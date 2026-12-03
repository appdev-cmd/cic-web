import { z } from 'zod';
import { APPROVED_SETTINGS_BY_KEY } from '../domain/settingsManifest';

export const settingChangeLocaleSchema = z.enum(['global', 'vi', 'en']);

export const settingChangeSchema = z
  .object({
    key: z.string().trim().toLowerCase().min(1).max(100),
    locale: settingChangeLocaleSchema,
    value: z.string().max(50_000),
  })
  .superRefine((change, context) => {
    const definition = APPROVED_SETTINGS_BY_KEY.get(change.key);
    if (!definition) {
      context.addIssue({
        code: 'custom',
        path: ['key'],
        message: 'Cấu hình không thuộc danh sách được phép.',
      });
      return;
    }

    if (!definition.bilingual && change.locale !== 'global') {
      context.addIssue({
        code: 'custom',
        path: ['locale'],
        message: `Khóa "${change.key}" là cấu hình dùng chung toàn website.`,
      });
    }

    if (definition.bilingual && change.locale === 'global') {
      context.addIssue({
        code: 'custom',
        path: ['locale'],
        message: `Khóa "${change.key}" yêu cầu chỉ định ngôn ngữ VI hoặc EN.`,
      });
    }

    if (change.value.length > definition.validation.maxLength) {
      context.addIssue({
        code: 'custom',
        path: ['value'],
        message: `Giá trị tối đa ${definition.validation.maxLength} ký tự.`,
      });
    }

    if (definition.type === 'email' && change.value && !z.string().email().safeParse(change.value).success) {
      context.addIssue({ code: 'custom', path: ['value'], message: 'Email không hợp lệ.' });
    }

    if (definition.type === 'url' && change.value && !z.string().url().safeParse(change.value).success) {
      context.addIssue({ code: 'custom', path: ['value'], message: 'URL không hợp lệ.' });
    }
  });

export const branchSchema = z.object({
  id: z.string().trim().max(100),
  code: z.string().trim().min(1).max(100).regex(/^[a-z0-9_-]+$/i),
  name: z.string().trim().min(1).max(255),
  address: z.string().trim().min(1).max(5000),
  phone: z.string().trim().max(255),
  email: z.string().trim().email().max(255).or(z.literal('')),
  fax: z.string().trim().max(100).optional().default(''),
  workingHours: z.string().trim().max(255),
  mapEmbedUrl: z.string().trim().max(5000),
  mapSearchQuery: z.string().trim().max(5000).optional().default(''),
  isHeadOffice: z.boolean(),
  published: z.boolean(),
  ordering: z.number().int().min(0),
});

export const branchBatchSchema = z.object({
  workspace: z.enum(['vi', 'en']),
  items: z.array(branchSchema).max(100),
});

export const saveSettingsSchema = z
  .object({
    changes: z.array(settingChangeSchema).max(80),
    branchBatches: z.array(branchBatchSchema).max(2).optional(),
  })
  .refine(
    (value) => value.changes.length > 0 || (value.branchBatches?.length ?? 0) > 0,
    'Không có thay đổi để lưu.',
  );

export type SaveSettingsInput = z.infer<typeof saveSettingsSchema>;
