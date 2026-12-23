import { z } from 'zod';

/**
 * CIC Projects Visual Page Builder — Single Source of Truth
 * Pure TypeScript + Zod contract shared by DB queries, Server Actions, Public Web, and CMS.
 */

export const PROJECT_LAYOUT_MODES = ['classic', 'bim', 'css'] as const;
export type ProjectLayoutMode = (typeof PROJECT_LAYOUT_MODES)[number];

export const PROJECT_SIDEBAR_MODES = ['overview', 'sticky-column'] as const;
export type ProjectSidebarMode = (typeof PROJECT_SIDEBAR_MODES)[number];

export const PROJECT_BLOCK_TYPES = [
  'overview',
  'timeline',
  'model_timeline',
  'checklist',
  'results_split',
  'gallery',
] as const;
export type ProjectBlockType = (typeof PROJECT_BLOCK_TYPES)[number];

export const PROJECT_BLOCK_SURFACES = ['white', 'soft'] as const;
export type ProjectBlockSurface = (typeof PROJECT_BLOCK_SURFACES)[number];

export const PROJECT_HERO_IMAGE_POSITIONS = ['center', 'top', 'center-40'] as const;
export type ProjectHeroImagePosition = (typeof PROJECT_HERO_IMAGE_POSITIONS)[number];

export const PROJECT_TAGS_STYLES = ['bullets', 'pills'] as const;
export type ProjectTagsStyle = (typeof PROJECT_TAGS_STYLES)[number];

export const PROJECT_LAYOUT_MODE_OPTIONS: ReadonlyArray<{
  value: ProjectLayoutMode;
  labelVi: string;
  labelEn: string;
  descVi: string;
}> = [
  {
    value: 'classic',
    labelVi: 'Bài viết (RichText)',
    labelEn: 'Article (RichText)',
    descVi: 'Trình soạn thảo HTML truyền thống, giữ nguyên toàn bộ dự án cũ.',
  },
  {
    value: 'bim',
    labelVi: 'Page Builder – BIM',
    labelEn: 'Page Builder – BIM',
    descVi: 'Hero + thanh 3 chỉ số, section xen kẽ, khung xem mô hình BIM và quy trình.',
  },
  {
    value: 'css',
    labelVi: 'Page Builder – CSS (Net Zero)',
    labelEn: 'Page Builder – CSS (Net Zero)',
    descVi: 'Hero + thanh 4 chỉ số, case study 1 thẻ đánh số 1→4 kèm sidebar dính.',
  },
];

export const PROJECT_BLOCK_META: Record<
  ProjectBlockType,
  {
    labelVi: string;
    labelEn: string;
    descVi: string;
  }
> = {
  overview: {
    labelVi: 'Tổng quan / Bối cảnh',
    labelEn: 'Overview / Context',
    descVi: 'Các đoạn văn mô tả bối cảnh, phạm vi kèm ảnh minh họa tùy chọn.',
  },
  timeline: {
    labelVi: 'Quy trình triển khai',
    labelEn: 'Implementation Timeline',
    descVi: 'Danh sách bước đánh số 01 → N với đường nối dọc và hiệu ứng cuộn.',
  },
  model_timeline: {
    labelVi: 'Mô hình tương tác & Quy trình',
    labelEn: 'Model Viewer & Timeline',
    descVi: 'Khung tối chuyển nhiều góc nhìn phối cảnh BIM đi kèm timeline các bước.',
  },
  checklist: {
    labelVi: 'Kết quả & Giá trị (Checklist)',
    labelEn: 'Results Checklist',
    descVi: 'Danh sách đầu mục kết quả có dấu tích cam và tiêu đề nổi bật.',
  },
  results_split: {
    labelVi: 'Hiệu quả & Kết luận kèm ảnh',
    labelEn: 'Results Split & Conclusion',
    descVi: 'Bố cục 2 cột: nội dung kết quả + kết luận sticky đi cùng ảnh thực tế.',
  },
  gallery: {
    labelVi: 'Thư viện ảnh thực tế',
    labelEn: 'Photo Gallery',
    descVi: 'Lưới 2 hoặc 3 cột ảnh có chú thích và hỗ trợ phóng to lightbox.',
  },
};

const shortStr = (max = 300) => z.string().trim().max(max);
const optStr = (max = 600) => z.string().trim().max(max).optional().default('');

export const projectFactItemSchema = z.object({
  label: shortStr(120),
  value: shortStr(120),
  highlight: z.boolean().optional().default(false),
});
export type ProjectFactItem = z.infer<typeof projectFactItemSchema>;

export const projectHeroConfigSchema = z.object({
  eyebrow: optStr(160),
  title: optStr(260),
  tagline: optStr(600),
  image: optStr(1000),
  imageAlt: optStr(240),
  imagePosition: z.enum(PROJECT_HERO_IMAGE_POSITIONS).optional().default('center'),
  ctaLabel: optStr(80),
  ctaHref: optStr(200),
});
export type ProjectHeroConfig = z.infer<typeof projectHeroConfigSchema>;

export const projectSidebarConfigSchema = z.object({
  title: optStr(120),
  tagsHeading: optStr(160),
  tagsStyle: z.enum(PROJECT_TAGS_STYLES).optional().default('bullets'),
  showRelatedLinks: z.boolean().optional().default(true),
  showConsultationButton: z.boolean().optional().default(true),
  ctaLabel: optStr(80),
});
export type ProjectSidebarConfig = z.infer<typeof projectSidebarConfigSchema>;

export const projectCtaBannerConfigSchema = z.object({
  title: optStr(220),
  description: optStr(400),
  primaryLabel: optStr(80),
  secondaryLabel: optStr(80),
});
export type ProjectCtaBannerConfig = z.infer<typeof projectCtaBannerConfigSchema>;

export const projectTimelineStepSchema = z.object({
  number: optStr(12),
  title: shortStr(200),
  description: optStr(1200),
});
export type ProjectTimelineStep = z.infer<typeof projectTimelineStepSchema>;

export const projectModelViewSchema = z.object({
  label: shortStr(80),
  image: optStr(1000),
  alt: optStr(240),
  caption: optStr(400),
  href: optStr(500),
});
export type ProjectModelView = z.infer<typeof projectModelViewSchema>;

export const projectChecklistItemSchema = z.object({
  lead: optStr(220),
  text: optStr(1200),
});
export type ProjectChecklistItem = z.infer<typeof projectChecklistItemSchema>;

export const projectGalleryItemSchema = z.object({
  image: optStr(1000),
  alt: optStr(240),
  caption: optStr(400),
  href: optStr(500),
});
export type ProjectGalleryItem = z.infer<typeof projectGalleryItemSchema>;

const baseBlockFields = {
  id: shortStr(80).min(1),
  visible: z.boolean().optional().default(true),
  surface: z.enum(PROJECT_BLOCK_SURFACES).optional().default('white'),
  heading: optStr(220),
};

export const projectOverviewBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('overview'),
  paragraphs: z.array(z.string().trim().max(4000)).max(12).optional().default([]),
  image: optStr(1000),
  imageAlt: optStr(240),
  imageCaption: optStr(400),
  imageHref: optStr(500),
  showSidebar: z.boolean().optional().default(true),
});

export const projectTimelineBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('timeline'),
  steps: z.array(projectTimelineStepSchema).max(16).optional().default([]),
});

export const projectModelTimelineBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('model_timeline'),
  anchorId: optStr(80),
  viewerTitle: optStr(160),
  views: z.array(projectModelViewSchema).max(10).optional().default([]),
  timelineTitle: optStr(160),
  steps: z.array(projectTimelineStepSchema).max(16).optional().default([]),
});

export const projectChecklistBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('checklist'),
  items: z.array(projectChecklistItemSchema).max(20).optional().default([]),
});

export const projectResultsSplitBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('results_split'),
  paragraphs: z.array(z.string().trim().max(4000)).max(12).optional().default([]),
  conclusionLabel: optStr(80),
  conclusionText: optStr(2000),
  image: optStr(1000),
  imageAlt: optStr(240),
  imageCaption: optStr(400),
  imageHref: optStr(500),
});

export const projectGalleryBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('gallery'),
  columns: z.union([z.literal(2), z.literal(3)]).optional().default(2),
  fit: z.enum(['cover', 'contain']).optional().default('cover'),
  items: z.array(projectGalleryItemSchema).max(24).optional().default([]),
});

export const projectPageBlockSchema = z.discriminatedUnion('type', [
  projectOverviewBlockSchema,
  projectTimelineBlockSchema,
  projectModelTimelineBlockSchema,
  projectChecklistBlockSchema,
  projectResultsSplitBlockSchema,
  projectGalleryBlockSchema,
]);
export type ProjectPageBlock = z.infer<typeof projectPageBlockSchema>;

export const projectPageConfigSchema = z.object({
  version: z.literal(1).optional().default(1),
  sidebarMode: z.enum(PROJECT_SIDEBAR_MODES).optional().default('overview'),
  hero: projectHeroConfigSchema.optional().default({
    eyebrow: '',
    title: '',
    tagline: '',
    image: '',
    imageAlt: '',
    imagePosition: 'center',
    ctaLabel: '',
    ctaHref: '',
  }),
  facts: z.array(projectFactItemSchema).max(4).optional().default([]),
  sidebar: projectSidebarConfigSchema.optional().default({
    title: '',
    tagsHeading: '',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: '',
  }),
  blocks: z.array(projectPageBlockSchema).max(20).optional().default([]),
  showRelatedProjects: z.boolean().optional().default(true),
  showCtaBanner: z.boolean().optional().default(true),
  ctaBanner: projectCtaBannerConfigSchema.optional().default({
    title: '',
    description: '',
    primaryLabel: '',
    secondaryLabel: '',
  }),
});
export type ProjectPageConfig = z.infer<typeof projectPageConfigSchema>;

export function parseProjectPageConfig(raw?: string | null): ProjectPageConfig | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsedJson = JSON.parse(trimmed);
    const result = projectPageConfigSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function serializeProjectPageConfig(cfg: ProjectPageConfig): string {
  return JSON.stringify(cfg);
}

/** Extracts all non-empty image URLs referenced inside a serialized ProjectPageConfig. */
export function collectProjectConfigMediaUrls(raw?: string | null): string[] {
  const cfg = parseProjectPageConfig(raw);
  if (!cfg) return [];
  const urls = new Set<string>();
  const add = (value?: string) => {
    const trimmed = value?.trim();
    if (trimmed) urls.add(trimmed);
  };
  add(cfg.hero.image);
  for (const block of cfg.blocks) {
    if (block.type === 'overview' || block.type === 'results_split') {
      add(block.image);
    } else if (block.type === 'model_timeline') {
      for (const view of block.views) add(view.image);
    } else if (block.type === 'gallery') {
      for (const item of block.items) add(item.image);
    }
  }
  return Array.from(urls);
}
