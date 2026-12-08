import { z } from 'zod';

export const functionSeoInputSchema = z.object({
  id: z.string().min(1),
  locale: z.enum(['vi', 'en']),
  title: z.string().max(255),
  keywords: z.string().max(1000),
  description: z.string().max(5000),
  canonicalPath: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((val) => !val || (val.startsWith('/') && !val.startsWith('//')), {
      message: 'Canonical Path phải để trống hoặc bắt đầu bằng / (không dùng //).',
    }),
  indexable: z.boolean(),
});

export type FunctionSeoInput = z.infer<typeof functionSeoInputSchema>;

export const functionSeoTemplateInputSchema = z.object({
  recordId: z.string().min(1),
  locale: z.enum(['vi', 'en']),
  templateKey: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/i, 'Mã mẫu SEO không hợp lệ.'),
  titleTemplate: z.string().max(300).optional().default(''),
  keywordsTemplate: z.string().max(1000).optional().default(''),
  descriptionTemplate: z.string().max(1000).optional().default(''),
});

export type FunctionSeoTemplateInput = z.infer<typeof functionSeoTemplateInputSchema>;
