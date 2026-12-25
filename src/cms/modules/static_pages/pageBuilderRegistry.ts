import type { PageBuilderEntityType, SectionDefinition } from './pageBuilderTypes';
import type { EditableSectionContract } from '../../../shared/visual-editing/editableSectionContract';
import { FEATURED_CONTENT_LIMITS } from '@/shared/featuredContentLimits';

const blockedContract = (sectionKey: string, extra: Partial<EditableSectionContract> = {}): EditableSectionContract => ({
  sectionKey,
  fields: [],
  ...extra,
});

/** Labels and fixed section capabilities are code-owned, not database content. */
export const entityTypeLabels: Record<PageBuilderEntityType, string> = {
  product: 'Sản phẩm',
  news: 'Tin tức',
  service: 'Dịch vụ',
  project: 'Dự án',
  partner: 'Đối tác',
  event: 'Sự kiện',
};

export const sectionDefinitions: Record<string, SectionDefinition> = {
  'home.hero': {
    label: 'Slide mở đầu trang chủ',
    description: 'Danh sách các slide banner lớn đầu Trang chủ.',
    canHide: false,
    canMove: false,
    editableContract: {
      sectionKey: 'home.hero',
      fields: [
        { path: 'badge', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'slides.*.title', semantic: 'rich-text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'slides.*.sub', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        images: { path: 'slides.*.img', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
      },
      collections: {
        slides: { path: 'slides', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'blocked', remove: 'blocked' }, layoutBehavior: { wrap: false } },
      },
    },
  },
  'home.intro': {
    label: 'Giới thiệu ngắn',
    description: 'Nội dung giới thiệu và video doanh nghiệp.',
    canHide: true,
    canMove: true,
    editableContract: {
      sectionKey: 'home.intro',
      fields: [
        { path: 'badge', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'paragraphs.0', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'paragraphs.1', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        video: { path: 'videoUrl', semantic: 'video', ownership: 'section-config', replace: 'enabled', optional: true },
      },
    },
  },
  'home.stats': {
    label: 'Thống kê', description: 'Các chỉ số thống kê nổi bật trên trang chủ.', canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.stats',
      fields: [
        { path: 'items.*.value', semantic: 'text', ownership: 'embedded', valueKind: 'number', editing: 'enabled' },
        { path: 'items.*.suffix', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'blocked', blockedReason: 'representation-mismatch' },
        { path: 'items.*.label', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'home.awards': {
    label: 'Giải thưởng',
    description: 'Danh sách giải thưởng trong slider.',
    canHide: true,
    canMove: true,
    editableContract: {
      sectionKey: 'home.awards',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.name', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        images: { path: 'items.*.img', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
      },
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'home.ecosystem': {
    label: 'Hệ sinh thái công nghệ', description: 'Bố cục Master–Detail liền mạch: cột trái chọn nhanh các nhóm giải pháp, cột phải hiển thị ảnh chuẩn 16:9, tiêu đề, mô tả ngắn 2 dòng, giải pháp liên quan và nút xem chi tiết.', canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.ecosystem',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.title', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.description', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.link', semantic: 'link', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: { images: { path: 'items.*.imageId', semantic: 'image', ownership: 'embedded', replace: 'enabled' } },
      collections: { items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } } },
    },
  },
  'home.developed_software': {
    label: 'Phần mềm CIC phát triển', description: 'Khối giới thiệu các phần mềm do CIC tự nghiên cứu và phát triển.', canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.developed_software',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'footerNote', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaUrl', semantic: 'link', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.category', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.title', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.description', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.tags', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.link', semantic: 'link', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.ctaLabel', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: { images: { path: 'items.*.imageId', semantic: 'image', ownership: 'embedded', replace: 'enabled' } },
      collections: { items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } } },
    },
  },
  'home.projects': {
    label: 'Dự án tiêu biểu', description: 'Tự động lấy tối đa 3 dự án đã đánh dấu Nổi bật; có thể chuyển sang chọn thủ công.', referenceLimit: { project: 3 }, canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.projects',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaUrl', semantic: 'link', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      references: {
        items: { path: 'items', entityType: 'project', identity: 'entity-id', capabilities: { replace: 'enabled', reorder: 'enabled', add: 'blocked', remove: 'blocked' }, allowDuplicates: false, maxItems: 3, layoutBehavior: { wrap: false } },
      },
    },
  },
  'home.events': {
    label: 'Sự kiện nổi bật', description: 'Tự động lấy tối đa 5 sự kiện đã đánh dấu Nổi bật (1 chính + 4 phụ); có thể chuyển sang chọn thủ công.', referenceLimit: { event: FEATURED_CONTENT_LIMITS.event }, canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.events',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaUrl', semantic: 'link', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      references: {
        items: { path: 'items', entityType: 'event', identity: 'entity-id', capabilities: { replace: 'enabled', reorder: 'enabled', add: 'blocked', remove: 'blocked' }, allowDuplicates: false, maxItems: FEATURED_CONTENT_LIMITS.event, layoutBehavior: { wrap: false } },
      },
    },
  },
  'home.news': {
    label: 'Tin tức và Góc nhìn', description: 'Tự động lấy tối đa 4 tin đã đánh dấu Nổi bật; có thể chuyển sang chọn thủ công.', referenceLimit: { news: 4 }, canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.news',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaUrl', semantic: 'link', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      references: {
        items: { path: 'items', entityType: 'news', identity: 'entity-id', capabilities: { replace: 'enabled', reorder: 'enabled', add: 'blocked', remove: 'blocked' }, allowDuplicates: false, maxItems: 4, layoutBehavior: { wrap: false } },
      },
    },
  },
  'home.partners': {
    label: 'Đối tác & Khách hàng', description: 'Hiển thị 2 hàng chạy ngược chiều: Hàng 1 Đối tác toàn cầu (←), Hàng 2 Khách hàng & Tổ hợp VC Group (→).', canHide: true, canMove: true,
    editableContract: {
      sectionKey: 'home.partners',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.name', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.group', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        images: { path: 'items.*.logo', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
      },
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'home.contact_cta': {
    label: 'Liên hệ & Đăng ký tư vấn',
    description: 'Nội dung liên hệ và biểu mẫu đăng ký tư vấn.',
    editableContract: {
      sectionKey: 'home.contact_cta',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'description', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'phone', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'email', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'submitLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
    },
  },
  'about.hero': {
    label: 'Banner mở đầu Giới thiệu',
    description: 'Tiêu đề, nhãn và ảnh nền mở đầu trang Giới thiệu.',
    editableContract: {
      sectionKey: 'about.hero',
      fields: [
        { path: 'badge', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      media: { background: { path: 'backgroundImageId', semantic: 'background-image', ownership: 'section-config', replace: 'enabled' } },
    },
  },
  'about.overview': {
    label: 'Tổng quan doanh nghiệp',
    description: 'Nội dung giới thiệu và video doanh nghiệp.',
    editableContract: {
      sectionKey: 'about.overview',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'videoUrl', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'paragraphs.0', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'paragraphs.1', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'paragraphs.2', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        video: { path: 'videoUrl', semantic: 'video', ownership: 'section-config', replace: 'enabled', optional: true },
      },
    },
  },
  'about.timeline': {
    label: 'Tiến trình phát triển', description: 'Các mốc lịch sử theo thiết kế timeline.',
    editableContract: {
      sectionKey: 'about.timeline',
      fields: [
        { path: 'badge', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'description', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'milestones.*.year', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'milestones.*.title', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'milestones.*.description', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      collections: { milestones: { path: 'milestones', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } } },
    },
  },
  'about.strategy': {
    label: 'Định hướng chiến lược', description: 'Tầm nhìn, sứ mệnh và giá trị cốt lõi.',
    editableContract: {
      sectionKey: 'about.strategy',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'vision', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'mission', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'coreValues.*.value', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: { image: { path: 'imageId', semantic: 'image', ownership: 'section-config', replace: 'enabled' } },
      collections: { coreValues: { path: 'coreValues', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } } },
    },
  },
  'about.offerings': {
    label: 'Sản phẩm và dịch vụ cung cấp',
    description: 'Các nội dung giải pháp công nghệ và tư vấn.',
    referenceLimit: { product: 2, service: 4 },
    editableContract: {
      sectionKey: 'about.offerings',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.title', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.desc', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'about.awards': {
    label: 'Thành tựu & Giải thưởng',
    description: 'Danh sách giải thưởng và mô tả.',
    editableContract: {
      sectionKey: 'about.awards',
      fields: [
        { path: 'syncWithHome', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'description', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      media: { images: { path: 'items.*.imageId', semantic: 'image', ownership: 'embedded', replace: 'enabled' } },
      collections: { items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } } },
    },
  },
  'about.partners': {
    label: 'Đối tác chiến lược & Khách hàng tiêu biểu',
    description: 'Khối tương tác cuộn 2 trạng thái: Đối tác toàn cầu (100+ / Bản đồ đối tác) và Khách hàng trong nước (4.000+ / Lưới 48 logo tiêu biểu).',
    editableContract: {
      sectionKey: 'about.partners',
      fields: [
        { path: 'syncWithHome', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'description', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'globalStatLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'globalStatValue', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'globalStatDesc', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'clientStatLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'clientStatValue', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'clientStatDesc', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        images: { path: 'items.*.imageId', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
        clientLogos: { path: 'clientLogos.*.logo', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
      },
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
        clientLogos: { path: 'clientLogos', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'about.organization': {
    label: 'Cơ cấu tổ chức',
    description: 'Sơ đồ cơ cấu tổ chức doanh nghiệp.',
    editableContract: {
      sectionKey: 'about.organization',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'subtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
    },
  },
  'about.capacity': {
    label: 'Năng lực doanh nghiệp', description: 'Giới thiệu và các chỉ số năng lực.',
    editableContract: {
      sectionKey: 'about.capacity',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'description', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'metrics.*.value', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'metrics.*.label', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      collections: {
        metrics: { path: 'metrics', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'about.experience': {
    label: 'Năng lực & Kinh nghiệm',
    description: 'Các khối năng lực và nguồn nhân lực cốt lõi.',
    editableContract: {
      sectionKey: 'about.experience',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'partnerMapTitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'partnerMapSubtitle', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.title', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'items.*.description', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
      ],
      media: {
        images: { path: 'items.*.imageId', semantic: 'image', ownership: 'embedded', replace: 'enabled' },
      },
      collections: {
        items: { path: 'items', identity: 'persistent-item-id', capabilities: { reorder: 'enabled', add: 'enabled', remove: 'enabled' }, layoutBehavior: { wrap: true } },
      },
    },
  },
  'about.software_partners': { label: 'Đối tác phần mềm', description: 'Danh sách đối tác phần mềm.', referenceLimit: { partner: 12 }, editableContract: blockedContract('about.software_partners') },
  'about.hardware_partners': { label: 'Đối tác thiết bị', description: 'Danh sách đối tác thiết bị.', referenceLimit: { partner: 12 }, editableContract: blockedContract('about.hardware_partners') },
  'about.contact_cta': {
    label: 'Liên hệ & Hồ sơ năng lực',
    description: 'Kêu gọi kết nối chuyên gia và tải Hồ sơ năng lực CIC.',
    editableContract: {
      sectionKey: 'about.contact_cta',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaLabel', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'ctaUrl', semantic: 'link', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
      ],
    },
  },
  'contact.header': { label: 'Tiêu đề trang Liên hệ', description: 'Tiêu đề mở đầu trang Liên hệ.', editableContract: blockedContract('contact.header') },
  'contact.branches': {
    label: 'Chi nhánh & Bản đồ', description: 'Thông tin hai trụ sở / chi nhánh và bản đồ.',
    editableContract: {
      sectionKey: 'contact.branches',
      fields: [
        { path: 'title', semantic: 'text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.name', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.address', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.phone', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.email', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.workingHours', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'enabled' },
        { path: 'branches.*.fax', semantic: 'text', ownership: 'embedded', valueKind: 'string', editing: 'blocked', blockedReason: 'data-unwired' },
      ],
      collections: { branches: { path: 'branches', identity: 'slot-key', capabilities: { reorder: 'disabled', add: 'blocked', remove: 'blocked' }, layoutBehavior: { wrap: false } } },
    },
  },
  'contact.form': { label: 'Biểu mẫu gửi liên hệ', description: 'Biểu mẫu tiếp nhận yêu cầu liên hệ của khách hàng.', editableContract: blockedContract('contact.form') },
  'contact.security': { label: 'Thông báo bảo mật', description: 'Nội dung dẫn tới chính sách bảo mật.', editableContract: blockedContract('contact.security') },
  'legal.header': {
    label: 'Phần đầu trang',
    description: 'Soạn tự do toàn bộ phần đầu trang bằng Rich Text Editor.',
    editableContract: blockedContract('legal.header', {
      fields: [{ path: 'richTextHtml', semantic: 'rich-text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' }],
    }),
  },
  'legal.content': {
    label: 'Nội dung',
    description: 'Soạn thảo trực quan hoặc chỉnh HTML bằng Rich Text Editor đầy đủ.',
    editableContract: blockedContract('legal.content', {
      fields: [{ path: 'richTextHtml', semantic: 'rich-text', ownership: 'section-config', valueKind: 'string', editing: 'enabled' }],
    }),
  },
  'privacy.collection': { label: 'Mục đích thu thập', description: 'Mục 01 của chính sách.', editableContract: blockedContract('privacy.collection') },
  'privacy.usage': { label: 'Phạm vi sử dụng', description: 'Mục 02 của chính sách.', editableContract: blockedContract('privacy.usage') },
  'privacy.retention': { label: 'Thời gian lưu trữ', description: 'Mục 03 của chính sách.', editableContract: blockedContract('privacy.retention') },
  'privacy.access': { label: 'Tiếp cận và chỉnh sửa', description: 'Mục 04 của chính sách.', editableContract: blockedContract('privacy.access') },
  'privacy.commitment': { label: 'Cam kết bảo mật', description: 'Mục 05 của chính sách.', editableContract: blockedContract('privacy.commitment') },
  'legal.assistance': { label: 'Hỗ trợ pháp lý', description: 'Thông tin liên hệ giải đáp.', editableContract: blockedContract('legal.assistance') },
};
