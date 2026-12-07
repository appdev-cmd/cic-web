import { z } from 'zod';
import { normalizeEventSlug } from '../domain/slug';
import { parseVietnamTimestampMs } from '@/shared/lib/vietnam-time';

export const eventInputSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề sự kiện không được để trống').max(255),
  alias: z.string().transform(normalizeEventSlug).pipe(
    z.string().min(1, 'Alias sự kiện không được để trống').max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  ),
  chuDe: z.string().trim().max(255).default(''),
  place: z.string().trim().max(255).default(''),
  timeEvent: z.string().min(1, 'Thời gian bắt đầu là bắt buộc'),
  endTime: z.string().min(1, 'Thời gian kết thúc là bắt buộc'),
  specificTime: z.string().trim().max(255).default(''),
  linkDangky: z.string().trim().max(500).default(''),
  summary: z.string().default(''),
  content: z.string().min(1, 'Nội dung sự kiện không được để trống'),
  image: z.string().default(''),
  tags: z.array(z.string()).default([]),
  published: z.boolean().default(false),
  isHot: z.boolean().default(false),
  showInHomepage: z.boolean().default(false),
  ordering: z.number().int().default(1),
  seoTitle: z.string().trim().max(255).default(''),
  seoKeyword: z.string().trim().max(255).default(''),
  seoDescription: z.string().default(''),
  tawkTo: z.string().default(''),
  productsRelated: z.array(z.string()).default([]),
  newsRelated: z.array(z.string()).default([]),
  eventRelated: z.array(z.string()).default([]),
  title_en: z.string().trim().max(255).optional().default(''),
  alias_en: z.string().trim().max(255).optional().default(''),
  chu_de_en: z.string().trim().max(255).optional().default(''),
  place_en: z.string().trim().max(255).optional().default(''),
  summary_en: z.string().optional().default(''),
  content_en: z.string().optional().default(''),
  seo_title_en: z.string().trim().max(255).optional().default(''),
  seo_keyword_en: z.string().trim().max(255).optional().default(''),
  seo_description_en: z.string().optional().default(''),
}).refine((data) => {
  const start = parseVietnamTimestampMs(data.timeEvent);
  const end = parseVietnamTimestampMs(data.endTime);
  return start !== null && end !== null && end > start;
}, {
  message: 'Thời gian kết thúc phải sau thời gian bắt đầu.',
  path: ['endTime'],
});

export type EventInput = z.infer<typeof eventInputSchema>;
