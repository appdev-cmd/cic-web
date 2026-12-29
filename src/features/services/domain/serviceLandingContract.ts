import { z } from 'zod';
import {
  diagnosticLedgerItemSchema,
  ecosystemSpecRowSchema,
  isometricSlabItemSchema,
  monumentalProofItemSchema,
  sectorCadMarkSchema,
  sequenceCompareSchema,
  workbenchDeliverableSchema,
  workbenchSheetSchema,
} from './serviceMonographContract';

export * from './serviceMonographContract';

/**
 * CIC Services Landing Page Builder — Single Source of Truth
 * Pure TypeScript + Zod contract shared by DB queries, Server Actions, Public Web, and CMS.
 */

export const SERVICE_LAYOUT_MODES = ['article', 'landing'] as const;
export type ServiceLayoutMode = (typeof SERVICE_LAYOUT_MODES)[number];

export const SERVICE_THEME_ACCENTS = ['orange', 'green', 'teal'] as const;
export type ServiceThemeAccent = (typeof SERVICE_THEME_ACCENTS)[number];

export const SERVICE_VISUAL_PRESETS = [
  'image',
  'bim',
  'cost',
  'building',
  'green',
  'wind',
  'digital',
  'ai',
  'isometric_stack',
] as const;
export type ServiceVisualPreset = (typeof SERVICE_VISUAL_PRESETS)[number];

export const SERVICE_BLOCK_SURFACES = ['white', 'soft', 'dark'] as const;
export type ServiceBlockSurface = (typeof SERVICE_BLOCK_SURFACES)[number];

export const SERVICE_LAYOUT_MODE_OPTIONS: ReadonlyArray<{
  value: ServiceLayoutMode;
  labelVi: string;
  labelEn: string;
  descVi: string;
}> = [
  {
    value: 'article',
    labelVi: 'Bài viết (RichText)',
    labelEn: 'Article (RichText)',
    descVi: 'Trình soạn thảo HTML truyền thống, tương thích ngược toàn bộ dịch vụ cũ.',
  },
  {
    value: 'landing',
    labelVi: 'Landing Page theo Block',
    labelEn: 'Landing Page (Blocks)',
    descVi: 'Bố cục hiện đại gồm Hero kỹ thuật, mục lục dính, 8 loại block tái sử dụng và form tư vấn.',
  },
];

export const SERVICE_THEME_ACCENT_OPTIONS: ReadonlyArray<{
  value: ServiceThemeAccent;
  labelVi: string;
  swatchClass: string;
}> = [
  { value: 'orange', labelVi: 'Cam CIC (Kỹ thuật & BIM)', swatchClass: 'bg-orange-600' },
  { value: 'green', labelVi: 'Xanh lá (Phát triển bền vững)', swatchClass: 'bg-emerald-700' },
  { value: 'teal', labelVi: 'Xanh ngọc (Năng lượng & Điện gió)', swatchClass: 'bg-cyan-700' },
];

export const SERVICE_VISUAL_PRESET_OPTIONS: ReadonlyArray<{
  value: ServiceVisualPreset;
  labelVi: string;
}> = [
  { value: 'image', labelVi: 'Ảnh đại diện upload' },
  { value: 'bim', labelVi: 'Đồ họa BIM & Digital Twin' },
  { value: 'cost', labelVi: 'Đồ họa Hệ dữ liệu chi phí' },
  { value: 'building', labelVi: 'Đồ họa Mô hình kiến trúc' },
  { value: 'green', labelVi: 'Đồ họa Net Zero 2050' },
  { value: 'wind', labelVi: 'Đồ họa Tuabin điện gió (EYA)' },
  { value: 'digital', labelVi: 'Đồ họa Chuyển đổi số (Digital)' },
  { value: 'ai', labelVi: 'Đồ họa CNTT & Trí tuệ nhân tạo (AI)' },
  { value: 'isometric_stack', labelVi: 'Mặt cắt kiến trúc 3 tầng tương tác (Isometric)' },
];

export type ServiceFallbackGraphicPreset = Exclude<ServiceVisualPreset, 'image'>;

export const SERVICE_FALLBACK_GRAPHIC_OPTIONS: ReadonlyArray<{
  value: ServiceFallbackGraphicPreset;
  labelVi: string;
}> = SERVICE_VISUAL_PRESET_OPTIONS.filter(
  (opt): opt is { value: ServiceFallbackGraphicPreset; labelVi: string } =>
    opt.value !== 'image',
);

export const serviceLayoutModeSchema = z.enum(SERVICE_LAYOUT_MODES);
export const serviceThemeAccentSchema = z.enum(SERVICE_THEME_ACCENTS);
export const serviceVisualPresetSchema = z.enum(SERVICE_VISUAL_PRESETS);
export const serviceBlockSurfaceSchema = z.enum(SERVICE_BLOCK_SURFACES);

const shortStr = (max = 300) => z.string().trim().max(max);
const optStr = (max = 300) => z.string().trim().max(max).optional().default('');
const optHtml = (max = 100_000) => z.string().max(max).optional().default('');

export const serviceLandingHeroProofItemSchema = z.object({
  value: shortStr(40),
  label: shortStr(120),
});

export const serviceLandingHeroSchema = z.object({
  eyebrow: optStr(160),
  titleLine1: shortStr(160).min(1, 'Vui lòng nhập dòng tiêu đề chính'),
  titleLine2: optStr(160),
  description: optStr(600),
  primaryCtaLabel: optStr(80),
  primaryCtaHref: optStr(300),
  secondaryCtaLabel: optStr(80),
  secondaryCtaHref: optStr(300),
  tags: z.array(shortStr(60)).max(8).optional().default([]),
  visualPreset: serviceVisualPresetSchema.optional().default('image'),
  visualImage: optStr(1000),
  visualImageAlt: optStr(200),
  visualLabel: optStr(100),
  visualInfoCaption: optStr(120),
  visualInfoTitle: optStr(120),
  visualMiniTags: z.array(shortStr(24)).max(6).optional().default([]),
  proofItems: z.array(serviceLandingHeroProofItemSchema).max(4).optional().default([]),
  docRef: optStr(120),
  isometricHeaderLeft: optStr(100),
  isometricHeaderRight: optStr(100),
  isometricSlabs: z.array(isometricSlabItemSchema).max(3).optional().default([]),
});

export type ServiceLandingHero = z.infer<typeof serviceLandingHeroSchema>;

const baseBlockFields = {
  id: z.string().trim().min(1).max(80),
  navLabel: optStr(60),
  visible: z.boolean().optional().default(true),
  surface: serviceBlockSurfaceSchema.optional().default('white'),
  eyebrow: optStr(160),
  title: optStr(240),
};

export const overviewHighlightsBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('overview_highlights'),
  introHtml: optHtml(50_000),
  panelStyle: z.enum(['dark', 'soft', 'editorial', 'diagnostic_ledger']).optional().default('dark'),
  highlightsTitle: optStr(120),
  highlights: z.array(shortStr(400)).max(12).optional().default([]),
  statValue: optStr(40),
  statCaption: optStr(260),
  statLinkLabel: optStr(80),
  statLinkHref: optStr(400),
  sequenceCompare: sequenceCompareSchema.optional(),
  diagnosticItems: z.array(diagnosticLedgerItemSchema).max(12).optional().default([]),
});

export const solutionsGroupItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: shortStr(200).min(1),
  subtitle: optStr(200),
  tabShortTitle: optStr(80),
  bodyHtml: optHtml(40_000),
  bullets: z.array(shortStr(500)).max(20).optional().default([]),
  image: optStr(1000),
  imageCaption: optStr(300),
  href: optStr(300),
  deliverablesHeading: optStr(120),
  deliverables: z.array(workbenchDeliverableSchema).max(8).optional().default([]),
  workbenchSheet: workbenchSheetSchema.optional(),
  cadMark: sectorCadMarkSchema.optional(),
  challengeLabel: optStr(80),
  challengeText: optStr(600),
  focusLabel: optStr(80),
  focusText: optStr(600),
});

export const solutionsGroupBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('solutions_group'),
  description: optStr(800),
  displayMode: z.enum(['tabs', 'grid', 'accordion', 'workbench', 'editorial_faq']).default('grid'),
  gridVariant: z.enum(['cards', 'reasons', 'sectors', 'directory', 'matrix_2x2']).optional().default('cards'),
  featuredFirst: z.boolean().optional().default(false),
  specCode: optStr(60),
  footnoteHtml: optHtml(5_000),
  jumpLabel: optStr(120),
  jumpHref: optStr(300),
  items: z.array(solutionsGroupItemSchema).max(16).default([]),
});

export const featureGalleryBulletSchema = z.object({
  title: optStr(160),
  text: shortStr(1000),
});

export const featureGalleryImageSchema = z.object({
  url: shortStr(1000).min(1),
  caption: optStr(400),
  href: optStr(500),
  sourceLabel: optStr(120),
  sourceUrl: optStr(500),
});

export const featureGalleryBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('feature_gallery'),
  lead: optStr(800),
  bodyHtml: optHtml(50_000),
  bullets: z.array(featureGalleryBulletSchema).max(16).optional().default([]),
  metrics: z.array(serviceLandingHeroProofItemSchema).max(4).optional().default([]),
  layout: z.enum(['split_right', 'split_left', 'columns']).optional().default('split_right'),
  imageFit: z.enum(['cover', 'contain']).optional().default('cover'),
  images: z.array(featureGalleryImageSchema).max(12).optional().default([]),
});

export const timelineStepItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  stepLabel: optStr(40),
  title: shortStr(200).min(1),
  description: shortStr(800),
  gateLabel: optStr(40),
  deliverable: optStr(300),
  colStart: z.number().int().min(1).max(8).optional(),
  colEnd: z.number().int().min(2).max(9).optional(),
  barTone: z.enum(['accent', 'muted']).optional().default('accent'),
});

export const timelineStepsBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('timeline_steps'),
  description: optStr(800),
  displayMode: z.enum(['grid', 'gantt_gates']).optional().default('grid'),
  phaseHeaderLabel: optStr(80),
  gateHeaderLabel: optStr(80),
  columnHeaders: z.array(shortStr(24)).max(8).optional().default([]),
  steps: z.array(timelineStepItemSchema).max(16).default([]),
});

export const metricsTableBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('metrics_table'),
  description: optStr(800),
  displayMode: z.enum(['table', 'stats', 'tags', 'checklist', 'monumental_proof']).default('table'),
  tableCaption: optStr(200),
  tableHeaders: z.array(shortStr(120)).max(6).optional().default([]),
  tableRows: z.array(z.array(shortStr(400)).max(6)).max(30).optional().default([]),
  stats: z.array(serviceLandingHeroProofItemSchema).max(6).optional().default([]),
  tags: z.array(shortStr(100)).max(40).optional().default([]),
  checklist: z.array(featureGalleryBulletSchema).max(12).optional().default([]),
  proofMetrics: z.array(monumentalProofItemSchema).max(6).optional().default([]),
  ecosystemRows: z.array(ecosystemSpecRowSchema).max(6).optional().default([]),
  footnote: optStr(500),
  image: optStr(1000),
  imageCaption: optStr(300),
});

export const projectsShowcaseFeaturedItemSchema = z.object({
  title: optStr(200),
  description: shortStr(800),
  image: optStr(1000),
  imageCaption: optStr(300),
  href: optStr(500),
});

export const projectsShowcaseRecordSchema = z.object({
  title: optStr(220),
  description: shortStr(800),
  href: optStr(500),
});

export const projectsShowcaseGroupSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: shortStr(240).min(1),
  badge: optStr(80),
  featured: z.array(projectsShowcaseFeaturedItemSchema).max(8).optional().default([]),
  records: z.array(projectsShowcaseRecordSchema).max(20).optional().default([]),
});

export const projectsShowcaseBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('projects_showcase'),
  description: optStr(800),
  imageFit: z.enum(['cover', 'contain']).optional().default('contain'),
  groups: z.array(projectsShowcaseGroupSchema).max(8).default([]),
  footerNote: optStr(500),
});

export const relatedProductsBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('related_products'),
  description: optStr(600),
});

export const contactCtaBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('contact_cta'),
  titleLine1: optStr(160),
  titleLine2: optStr(160),
  description: optStr(600),
  hotline: optStr(80),
  secondaryHotline: optStr(80),
  email: optStr(160),
  address: optStr(600),
  formHeading: optStr(160),
  formDescription: optStr(400),
  ctaCode: optStr(120),
  useInlineForm: z.boolean().optional().default(true),
});

export const serviceLandingBlockSchema = z.discriminatedUnion('type', [
  overviewHighlightsBlockSchema,
  solutionsGroupBlockSchema,
  featureGalleryBlockSchema,
  timelineStepsBlockSchema,
  metricsTableBlockSchema,
  projectsShowcaseBlockSchema,
  relatedProductsBlockSchema,
  contactCtaBlockSchema,
]);

export type ServiceLandingBlock = z.infer<typeof serviceLandingBlockSchema>;
export type ServiceLandingBlockType = ServiceLandingBlock['type'];

export type OverviewHighlightsBlock = z.infer<typeof overviewHighlightsBlockSchema>;
export type SolutionsGroupBlock = z.infer<typeof solutionsGroupBlockSchema>;
export type FeatureGalleryBlock = z.infer<typeof featureGalleryBlockSchema>;
export type TimelineStepsBlock = z.infer<typeof timelineStepsBlockSchema>;
export type MetricsTableBlock = z.infer<typeof metricsTableBlockSchema>;
export type ProjectsShowcaseBlock = z.infer<typeof projectsShowcaseBlockSchema>;
export type RelatedProductsBlock = z.infer<typeof relatedProductsBlockSchema>;
export type ContactCtaBlock = z.infer<typeof contactCtaBlockSchema>;

export const serviceLandingConfigSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  showStickyNav: z.boolean().optional().default(true),
  showRelatedServices: z.boolean().optional().default(true),
  wayfindingCode: optStr(40),
  hero: serviceLandingHeroSchema,
  blocks: z.array(serviceLandingBlockSchema).max(24).default([]),
});

export type ServiceLandingConfig = z.infer<typeof serviceLandingConfigSchema>;

export function parseServiceLandingConfig(raw?: string | null): ServiceLandingConfig | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsedJson = JSON.parse(trimmed);
    const result = serviceLandingConfigSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function serializeServiceLandingConfig(
  config?: ServiceLandingConfig | null,
): string | null {
  if (!config) return null;
  const result = serviceLandingConfigSchema.safeParse(config);
  if (!result.success) return null;
  return JSON.stringify(result.data);
}

export function resolveServiceFallbackVisualPreset(input: {
  cardVisualPreset?: ServiceVisualPreset | null;
  landingConfig?: string | ServiceLandingConfig | null;
  categoryKey?: string | null;
  slug?: string | null;
}): ServiceFallbackGraphicPreset {
  if (input.cardVisualPreset && input.cardVisualPreset !== 'image') {
    return input.cardVisualPreset;
  }

  const parsedLanding =
    typeof input.landingConfig === 'string'
      ? parseServiceLandingConfig(input.landingConfig)
      : input.landingConfig ?? null;
  const heroPreset = parsedLanding?.hero?.visualPreset;
  if (heroPreset && heroPreset !== 'image') {
    return heroPreset;
  }

  const slug = (input.slug ?? '').trim().toLowerCase();
  const categoryKey = (input.categoryKey ?? '').trim().toLowerCase();

  if (/(^|-)(ai|cntt)(-|$)/i.test(slug)) return 'ai';
  if (categoryKey === 'digital' || slug.includes('chuyen-doi-so')) return 'digital';
  if (slug.includes('dien-gio') || slug.includes('wind')) return 'wind';
  if (
    categoryKey === 'sustainability' ||
    slug.includes('khi-nha-kinh') ||
    slug.includes('ben-vung')
  ) {
    return 'green';
  }
  if (slug.includes('don-gia') || slug.includes('chi-so-gia')) return 'cost';
  if (slug.includes('xay-dung')) return 'building';
  return 'bim';
}
