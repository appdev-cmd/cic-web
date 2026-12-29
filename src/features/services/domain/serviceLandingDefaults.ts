import type {
  MetricsTableBlock,
  ServiceBlockSurface,
  ServiceLandingBlock,
  ServiceLandingBlockType,
  ServiceLandingConfig,
  ServiceVisualPreset,
  SolutionsGroupBlock,
} from './serviceLandingContract';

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
    descVi: 'Đoạn mô tả, bullet và bộ ảnh hỗ trợ phóng to Lightbox hoặc gắn link.',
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
        diagnosticItems: [],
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
        specCode: '',
        footnoteHtml: '',
        jumpLabel: '',
        jumpHref: '',
        items: [
          {
            id: createBlockId('item'),
            title: 'Hạng mục giải pháp 1',
            subtitle: '',
            tabShortTitle: '',
            bodyHtml: '<p>Mô tả phạm vi và đầu ra của hạng mục.</p>',
            bullets: [],
            image: '',
            imageCaption: '',
            href: '',
            deliverablesHeading: '',
            deliverables: [],
            challengeLabel: '',
            challengeText: '',
            focusLabel: '',
            focusText: '',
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
        displayMode: 'grid',
        phaseHeaderLabel: '',
        gateHeaderLabel: '',
        columnHeaders: [],
        steps: [
          {
            id: createBlockId('stp'),
            stepLabel: '01',
            title: 'Khảo sát & xác định yêu cầu',
            description: 'Thu thập hiện trạng, mục tiêu và phạm vi áp dụng.',
            gateLabel: '',
            deliverable: '',
            barTone: 'accent',
          },
          {
            id: createBlockId('stp'),
            stepLabel: '02',
            title: 'Triển khai & bàn giao',
            description: 'Thực hiện chuyên môn, kiểm thử và đào tạo chuyển giao.',
            gateLabel: '',
            deliverable: '',
            barTone: 'accent',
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
        proofMetrics: [],
        ecosystemRows: [],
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
    wayfindingCode: '',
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
      visualPreset: heroVisual,
      visualImage: '',
      visualImageAlt: seed.title || '',
      visualLabel: '',
      visualInfoCaption: '',
      visualInfoTitle: '',
      visualMiniTags: [],
      proofItems: [],
      docRef: '',
      isometricHeaderLeft: '',
      isometricHeaderRight: '',
      isometricSlabs: [],
    },
    blocks: [
      createEmptyBlock('overview_highlights'),
      ...middleBlocks,
      createEmptyBlock('related_products'),
      createEmptyBlock('contact_cta'),
    ],
  };
}
