import { z } from 'zod';

const id = z.coerce.number().int().positive();
const text = (max = 255) => z.string().trim().max(max).optional().default('');

export const newsLocaleSchema = z.enum(['vi', 'en']);
export const newsIdSchema = id;
export const newsInputSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề bài viết.').max(500),
  alias: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập đường dẫn (alias).')
    .max(500)
    .regex(/^[^\s/]+$/, 'Đường dẫn (alias) không được chứa khoảng trắng hoặc dấu gạch chéo.'),
  other_languages1: text(2_000),
  categoryId: id,
  summary: text(20_000),
  content: text(2_000_000),
  image: text(2_000),
  video: text(100_000),
  fileUpload: text(2_000),
  tags: z.array(z.string().trim().min(1).max(100)).max(50),
  relatedNewsIds: z.array(id).max(100),
  relatedProductIds: z.array(id).max(100),
  startTime: z
    .string()
    .trim()
    .transform((v) => v || new Date().toISOString()),
  endTime: z.string().trim().optional().default(''),
  published: z.boolean(),
  isHot: z.boolean(),
  showInHomepage: z.boolean(),
  ordering: z.coerce.number().int().min(0).max(1_000_000),
  seoTitle: text(500),
  seoKeyword: text(2_000),
  seoDescription: text(10_000),
  tawkTo: text(100_000),
  title_en: text(500),
  alias_en: text(500),
  summary_en: text(20_000),
  content_en: text(2_000_000),
  seo_title_en: text(500),
  seo_keyword_en: text(2_000),
  seo_description_en: text(10_000),
});

export type NewsInput = z.infer<typeof newsInputSchema>;
