import { z } from 'zod';

/**
 * CIC Services Landing Page Builder — Single Source of Truth
 * Pure TypeScript + Zod contract shared by DB queries, Server Actions, Public Web, and CMS.
 */

export const SERVICE_LAYOUT_MODES = ['article', 'landing'] as const;
export type ServiceLayoutMode = (typeof SERVICE_LAYOUT_MODES)[number];

export const SERVICE_THEME_ACCENTS = ['orange', 'green', 'teal'] as const;
export type ServiceThemeAccent = (typeof SERVICE_THEME_ACCENTS)[number];

export const SERVICE_VISUAL_PRESETS = ['image', 'bim', 'cost', 'building', 'green', 'wind'] as const;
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
];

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
  panelStyle: z.enum(['dark', 'soft', 'editorial']).optional().default('dark'),
  highlightsTitle: optStr(120),
  highlights: z.array(shortStr(400)).max(12).optional().default([]),
  statValue: optStr(40),
  statCaption: optStr(260),
  statLinkLabel: optStr(80),
  statLinkHref: optStr(400),
});

export const solutionsGroupItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: shortStr(200).min(1),
  subtitle: optStr(200),
  bodyHtml: optHtml(40_000),
  bullets: z.array(shortStr(500)).max(20).optional().default([]),
  image: optStr(1000),
  imageCaption: optStr(300),
  href: optStr(300),
});

export const solutionsGroupBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('solutions_group'),
  description: optStr(800),
  displayMode: z.enum(['tabs', 'grid', 'accordion']).default('grid'),
  gridVariant: z.enum(['cards', 'reasons', 'sectors', 'directory']).optional().default('cards'),
  featuredFirst: z.boolean().optional().default(false),
  items: z.array(solutionsGroupItemSchema).max(16).default([]),
});

export const featureGalleryBulletSchema = z.object({
  title: optStr(160),
  text: shortStr(1000),
});

export const featureGalleryImageSchema = z.object({
  url: shortStr(1000).min(1),
  caption: optStr(400),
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
});

export const timelineStepsBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('timeline_steps'),
  description: optStr(800),
  steps: z.array(timelineStepItemSchema).max(16).default([]),
});

export const metricsTableBlockSchema = z.object({
  ...baseBlockFields,
  type: z.literal('metrics_table'),
  description: optStr(800),
  displayMode: z.enum(['table', 'stats', 'tags', 'checklist']).default('table'),
  tableCaption: optStr(200),
  tableHeaders: z.array(shortStr(120)).max(6).optional().default([]),
  tableRows: z.array(z.array(shortStr(400)).max(6)).max(30).optional().default([]),
  stats: z.array(serviceLandingHeroProofItemSchema).max(6).optional().default([]),
  tags: z.array(shortStr(100)).max(40).optional().default([]),
  checklist: z.array(featureGalleryBulletSchema).max(12).optional().default([]),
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
  address: optStr(300),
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
  hero: serviceLandingHeroSchema,
  blocks: z.array(serviceLandingBlockSchema).max(24).default([]),
});

export type ServiceLandingConfig = z.infer<typeof serviceLandingConfigSchema>;

export const SERVICE_BLOCK_META: Record<
  ServiceLandingBlockType,
  { labelVi: string; descVi: string; defaultSurface: ServiceBlockSurface }
> = {
  overview_highlights: {
    labelVi: 'Tổng quan & Hộp điểm nhấn',
    descVi: '2 cột giới thiệu + hộp giá trị cốt lõi hoặc con số nổi bật.',
    defaultSurface: 'white',
  },
  solutions_group: {
    labelVi: 'Nhóm giải pháp (Tabs / Lưới / Accordion)',
    descVi: 'Danh sách giải pháp theo vai trò hoặc phạm vi, đổi kiểu hiển thị linh hoạt.',
    defaultSurface: 'soft',
  },
  feature_gallery: {
    labelVi: 'Nội dung chuyên sâu & Gallery ảnh',
    descVi: 'Đoạn mô tả, bullet và bộ ảnh hỗ trợ phóng to Lightbox.',
    defaultSurface: 'white',
  },
  timeline_steps: {
    labelVi: 'Quy trình / Lộ trình (Timeline)',
    descVi: 'Các bước triển khai dạng lưới 2 cột có đánh số.',
    defaultSurface: 'soft',
  },
  metrics_table: {
    labelVi: 'Bảng năng lực / Số liệu / Địa phương',
    descVi: 'Hiển thị bảng chuẩn, dải 3 con số lớn, hoặc danh sách thẻ tỉnh thành.',
    defaultSurface: 'dark',
  },
  projects_showcase: {
    labelVi: 'Dự án & Năng lực kinh nghiệm',
    descVi: 'Các nhóm dự án tiêu biểu có ảnh + danh sách dự án rút gọn.',
    defaultSurface: 'soft',
  },
  related_products: {
    labelVi: 'Phần mềm & Sản phẩm liên quan',
    descVi: 'Tự động lấy danh sách sản phẩm đã gắn cho dịch vụ này.',
    defaultSurface: 'white',
  },
  contact_cta: {
    labelVi: 'Liên hệ & Form tư vấn',
    descVi: 'Khu vực #lien-he kết nối trực tiếp hệ thống Form CRM của CIC.',
    defaultSurface: 'soft',
  },
};

export function createBlockId(prefix = 'blk'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyBlock(type: ServiceLandingBlockType): ServiceLandingBlock {
  const id = createBlockId(type.slice(0, 4));
  switch (type) {
    case 'overview_highlights':
      return {
        id,
        type,
        navLabel: 'Tổng quan',
        visible: true,
        surface: 'white',
        eyebrow: 'TỔNG QUAN DỊCH VỤ',
        title: 'Tiêu đề tổng quan',
        introHtml: '<p>Nhập mô tả ngắn gọn về dịch vụ và bài toán doanh nghiệp.</p>',
        panelStyle: 'dark',
        highlightsTitle: 'GIÁ TRỊ TRIỂN KHAI',
        highlights: ['Tiết kiệm thời gian và chi phí đầu tư.', 'Đội ngũ chuyên gia giàu kinh nghiệm.'],
        statValue: '',
        statCaption: '',
        statLinkLabel: '',
        statLinkHref: '',
      };
    case 'solutions_group':
      return {
        id,
        type,
        navLabel: 'Giải pháp',
        visible: true,
        surface: 'soft',
        eyebrow: 'PHẠM VI TƯ VẤN',
        title: 'Các nhóm giải pháp trọng tâm',
        description: '',
        displayMode: 'grid',
        gridVariant: 'cards',
        featuredFirst: false,
        items: [
          {
            id: createBlockId('item'),
            title: 'Hạng mục giải pháp 1',
            subtitle: '',
            bodyHtml: '<p>Mô tả phạm vi và đầu ra của hạng mục.</p>',
            bullets: [],
            image: '',
            imageCaption: '',
            href: '',
          },
        ],
      };
    case 'feature_gallery':
      return {
        id,
        type,
        navLabel: '',
        visible: true,
        surface: 'white',
        eyebrow: 'ỨNG DỤNG THỰC TIỄN',
        title: 'Nội dung chuyên sâu',
        lead: '',
        bodyHtml: '<p>Chi tiết triển khai hoặc câu chuyện thực tế.</p>',
        bullets: [],
        metrics: [],
        layout: 'split_right',
        imageFit: 'cover',
        images: [],
      };
    case 'timeline_steps':
      return {
        id,
        type,
        navLabel: 'Quy trình',
        visible: true,
        surface: 'soft',
        eyebrow: 'QUY TRÌNH TRIỂN KHAI',
        title: 'Các bước thực hiện chuẩn hóa',
        description: '',
        steps: [
          {
            id: createBlockId('stp'),
            stepLabel: '01',
            title: 'Khảo sát & xác định yêu cầu',
            description: 'Thu thập hiện trạng, mục tiêu và phạm vi áp dụng.',
          },
          {
            id: createBlockId('stp'),
            stepLabel: '02',
            title: 'Triển khai & bàn giao',
            description: 'Thực hiện chuyên môn, kiểm thử và đào tạo chuyển giao.',
          },
        ],
      };
    case 'metrics_table':
      return {
        id,
        type,
        navLabel: 'Năng lực',
        visible: true,
        surface: 'dark',
        eyebrow: 'NĂNG LỰC & TIÊU CHUẨN',
        title: 'Chứng chỉ và năng lực chuyên môn',
        description: '',
        displayMode: 'table',
        tableCaption: '',
        tableHeaders: ['Hạng mục', 'Phạm vi', 'Tiêu chuẩn'],
        tableRows: [['Hạng I', 'Tư vấn chuyên ngành', 'TCVN / Quốc tế']],
        stats: [],
        tags: [],
        checklist: [],
        footnote: '',
        image: '',
        imageCaption: '',
      };
    case 'projects_showcase':
      return {
        id,
        type,
        navLabel: 'Dự án',
        visible: true,
        surface: 'soft',
        eyebrow: 'NĂNG LỰC KINH NGHIỆM',
        title: 'Các dự án tiêu biểu đã triển khai',
        description: '',
        imageFit: 'contain',
        groups: [
          {
            id: createBlockId('grp'),
            title: 'Nhóm dự án trọng điểm',
            badge: 'Đã thực hiện',
            featured: [],
            records: [{ title: 'Dự án mẫu', description: 'Mô tả ngắn gọn phạm vi thực hiện.', href: '' }],
          },
        ],
        footerNote: '',
      };
    case 'related_products':
      return {
        id,
        type,
        navLabel: 'Phần mềm',
        visible: true,
        surface: 'white',
        eyebrow: 'HỆ SINH THÁI CÔNG NGHỆ',
        title: 'Phần mềm & giải pháp liên quan',
        description: 'Các công cụ phần mềm và thiết bị hỗ trợ trực tiếp cho dịch vụ này.',
      };
    case 'contact_cta':
      return {
        id,
        type,
        navLabel: 'Liên hệ',
        visible: true,
        surface: 'soft',
        eyebrow: 'KẾT NỐI VỚI CIC',
        title: '',
        titleLine1: 'Bắt đầu từ',
        titleLine2: 'nhu cầu của bạn.',
        description: 'Trao đổi mục tiêu, phạm vi và yêu cầu triển khai để cùng CIC lựa chọn phương án phù hợp.',
        hotline: '',
        secondaryHotline: '',
        email: '',
        address: '',
        formHeading: 'Trao đổi nhu cầu tư vấn',
        formDescription: 'Để lại thông tin, đội ngũ chuyên gia CIC sẽ liên hệ tư vấn chi tiết.',
        ctaCode: '',
        useInlineForm: true,
      };
  }
}

export function createDefaultLandingConfig(seed: {
  title: string;
  summary: string;
  image?: string;
  preset?: 'technical' | 'sustainability' | 'process';
}): ServiceLandingConfig {
  const preset = seed.preset ?? 'technical';
  const heroVisual: ServiceVisualPreset =
    preset === 'sustainability' ? 'green' : preset === 'process' ? 'wind' : 'bim';

  const middleBlocks: ServiceLandingBlock[] =
    preset === 'sustainability'
      ? [
          {
            ...(createEmptyBlock('solutions_group') as SolutionsGroupBlock),
            displayMode: 'grid',
            title: 'Nhóm giải pháp cốt lõi',
          },
          createEmptyBlock('feature_gallery'),
          createEmptyBlock('projects_showcase'),
        ]
      : preset === 'process'
      ? [
          createEmptyBlock('timeline_steps'),
          {
            ...(createEmptyBlock('metrics_table') as MetricsTableBlock),
            displayMode: 'stats',
            title: 'Tiêu chuẩn & yêu cầu chính',
          },
        ]
      : [
          {
            ...(createEmptyBlock('solutions_group') as SolutionsGroupBlock),
            displayMode: 'tabs',
            title: 'Giải pháp theo từng vai trò',
          },
          createEmptyBlock('feature_gallery'),
          createEmptyBlock('metrics_table'),
        ];

  return {
    schemaVersion: 1,
    showStickyNav: true,
    showRelatedServices: true,
    hero: {
      eyebrow: 'DỊCH VỤ CIC',
      titleLine1: seed.title || 'Tên dịch vụ',
      titleLine2: 'Giải pháp chuyên sâu cùng CIC.',
      description: seed.summary || 'Đồng hành từ tư vấn, thiết kế đến triển khai thực tế.',
      primaryCtaLabel: 'Trao đổi với chuyên gia',
      primaryCtaHref: '#lien-he',
      secondaryCtaLabel: 'Xem phạm vi dịch vụ',
      secondaryCtaHref: '#dich-vu',
      tags: [],
      visualPreset: seed.image ? 'image' : heroVisual,
      visualImage: seed.image ?? '',
      visualImageAlt: seed.title || '',
      visualLabel: '',
      visualInfoCaption: '',
      visualInfoTitle: '',
      visualMiniTags: [],
      proofItems: [],
    },
    blocks: [
      createEmptyBlock('overview_highlights'),
      ...middleBlocks,
      createEmptyBlock('related_products'),
      createEmptyBlock('contact_cta'),
    ],
  };
}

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
