import type {
  ProjectBlockType,
  ProjectPageBlock,
  ProjectPageConfig,
} from './projectLayoutContract';

export interface ProjectPresetSeed {
  title?: string;
  tagline?: string;
  solution?: string;
  image?: string;
  location?: string;
  timeDisplay?: string;
}

let blockSeq = 0;

export function createProjectBlockId(type: ProjectBlockType): string {
  blockSeq += 1;
  return `${type}-${Date.now().toString(36)}-${blockSeq}`;
}

export function createEmptyProjectBlock(
  type: ProjectBlockType,
  locale: 'vi' | 'en' = 'vi',
): ProjectPageBlock {
  const isEn = locale === 'en';
  const id = createProjectBlockId(type);
  switch (type) {
    case 'overview':
      return {
        id,
        type: 'overview',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Overview & Context' : 'Tổng quan & Bối cảnh',
        paragraphs: [
          isEn
            ? 'Describe the project context, scope, and core engineering objectives.'
            : 'Mô tả bối cảnh dự án, phạm vi triển khai và mục tiêu kỹ thuật chính.',
        ],
        image: '',
        imageAlt: '',
        imageCaption: '',
        imageHref: '',
        showSidebar: true,
      };
    case 'timeline':
      return {
        id,
        type: 'timeline',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Scope & Implementation Process' : 'Phạm vi & Quy trình triển khai',
        steps: [
          {
            number: '01',
            title: isEn ? 'Data Collection & Review' : 'Thu thập & Rà soát dữ liệu',
            description: isEn
              ? 'Survey existing workflows and gather required input documentation.'
              : 'Khảo sát quy trình hiện trạng và thu thập hồ sơ đầu vào.',
          },
          {
            number: '02',
            title: isEn ? 'Implementation & Verification' : 'Triển khai & Kiểm tra',
            description: isEn
              ? 'Execute the technical scope and verify deliverables against standards.'
              : 'Thực hiện phạm vi kỹ thuật và kiểm chứng đầu ra theo tiêu chuẩn.',
          },
        ],
      };
    case 'model_timeline':
      return {
        id,
        type: 'model_timeline',
        visible: true,
        surface: 'soft',
        heading: isEn ? 'Project Model' : 'Mô hình dự án',
        anchorId: 'bim-mo-hinh',
        viewerTitle: isEn ? 'Project model perspectives' : 'Phối cảnh từ hồ sơ dự án',
        views: [
          {
            label: isEn ? 'Perspective view' : 'Phối cảnh góc',
            image: '',
            alt: '',
            caption: '',
            href: '',
          },
        ],
        timelineTitle: isEn ? 'BIM Implementation Workflow' : 'Quy trình triển khai BIM',
        steps: [
          {
            number: '01',
            title: isEn ? '3D BIM Model Creation' : 'Tạo lập mô hình BIM 3D',
            description: isEn
              ? 'Build the coordinated model from design drawings.'
              : 'Xây dựng mô hình đồng bộ từ hồ sơ thiết kế.',
          },
        ],
      };
    case 'checklist':
      return {
        id,
        type: 'checklist',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Results & Value Delivered' : 'Kết quả & Giá trị mang lại',
        items: [
          {
            lead: isEn ? 'Key outcome:' : 'Kết quả nổi bật:',
            text: isEn
              ? 'Summarize the measurable outcome delivered to the client.'
              : 'Tóm tắt giá trị cụ thể bàn giao cho chủ đầu tư / khách hàng.',
          },
        ],
      };
    case 'results_split':
      return {
        id,
        type: 'results_split',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Outcomes & Impact' : 'Hiệu quả mang lại / Kết quả',
        paragraphs: [
          isEn
            ? 'Describe the verified deliverables and operational improvements.'
            : 'Mô tả các sản phẩm đầu ra và giá trị thực tế mang lại cho dự án.',
        ],
        conclusionLabel: isEn ? 'Conclusion:' : 'Kết luận:',
        conclusionText: isEn
          ? 'Summarize how the solution connects design, data, and operations.'
          : 'Tổng kết ngắn gọn hiệu quả tổng thể của giải pháp trong dự án.',
        image: '',
        imageAlt: '',
        imageCaption: '',
        imageHref: '',
      };
    case 'gallery':
      return {
        id,
        type: 'gallery',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Project Photos' : 'Hình ảnh thực tế',
        columns: 2,
        fit: 'cover',
        items: [
          {
            image: '',
            alt: '',
            caption: isEn ? 'Photo caption' : 'Chú thích hình ảnh',
            href: '',
          },
        ],
      };
  }
}

export function createPresetProjectConfig(
  preset: 'bim' | 'css',
  seed: ProjectPresetSeed = {},
  locale: 'vi' | 'en' = 'vi',
): ProjectPageConfig {
  const isEn = locale === 'en';
  if (preset === 'css') {
    return {
      version: 1,
      sidebarMode: 'sticky-column',
      hero: {
        eyebrow: seed.solution || (isEn ? 'GHG INVENTORY CONSULTING' : 'TƯ VẤN KIỂM KÊ KHÍ NHÀ KÍNH'),
        title: seed.title || '',
        tagline: seed.tagline || '',
        image: seed.image || '',
        imageAlt: seed.title || '',
        imagePosition: 'center',
        ctaLabel: '',
        ctaHref: '',
      },
      facts: [
        { label: isEn ? 'Inventory year' : 'Năm kiểm kê', value: seed.timeDisplay || '2024', highlight: false },
        { label: isEn ? 'Deadline' : 'Hạn nộp báo cáo', value: isEn ? 'TBD' : 'Theo tiến độ', highlight: false },
        { label: isEn ? 'Verification' : 'Thẩm định', value: isEn ? 'TBD' : 'Đúng hạn', highlight: false },
        { label: isEn ? 'Result' : 'Đánh giá', value: isEn ? 'Compliant' : 'Đạt chuẩn', highlight: true },
      ],
      sidebar: {
        title: isEn ? 'Project Information' : 'Thông tin dự án',
        tagsHeading: isEn ? 'Applied Standards & Regulations' : 'Tiêu chuẩn & Pháp lý áp dụng',
        tagsStyle: 'pills',
        showRelatedLinks: true,
        showConsultationButton: true,
        ctaLabel: isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay',
      },
      blocks: [
        {
          id: 'css-overview',
          type: 'overview',
          visible: true,
          surface: 'white',
          heading: isEn ? '1. Context & Legal Requirements' : '1. Bối cảnh & Yêu cầu pháp lý',
          paragraphs: [
            isEn
              ? 'Describe the regulatory context and technical requirements of the project.'
              : 'Mô tả bối cảnh dự án và các yêu cầu pháp lý liên quan.',
          ],
          image: '',
          imageAlt: '',
          imageCaption: '',
          imageHref: '',
          showSidebar: false,
        },
        {
          id: 'css-timeline',
          type: 'timeline',
          visible: true,
          surface: 'white',
          heading: isEn ? '2. Scope & Implementation Process' : '2. Phạm vi & Quy trình triển khai',
          steps: [
            {
              number: '01',
              title: isEn ? 'Data Collection & Review' : 'Thu thập & Rà soát dữ liệu',
              description: isEn
                ? 'Coordinate with technical teams to define boundaries and collect activity data.'
                : 'Phối hợp xác định ranh giới và thu thập dữ liệu đầu vào.',
            },
            {
              number: '02',
              title: isEn ? 'Calculation & Reporting' : 'Tính toán & Lập báo cáo',
              description: isEn
                ? 'Apply standardized methodologies and emission factors.'
                : 'Áp dụng phương pháp luận và hệ số phát thải chuẩn.',
            },
            {
              number: '03',
              title: isEn ? 'Submission' : 'Nộp báo cáo đúng hạn',
              description: isEn
                ? 'Finalize and submit the report to authorities on schedule.'
                : 'Hoàn thiện và nộp báo cáo đúng thời hạn quy định.',
            },
            {
              number: '04',
              title: isEn ? 'Appraisal Defense' : 'Bảo vệ trước Hội đồng Thẩm định',
              description: isEn
                ? 'Present methodology and calculation results to the appraisal council.'
                : 'Trình bày quy trình, kết quả và giải trình chuyên môn trước Hội đồng.',
            },
          ],
        },
        {
          id: 'css-checklist',
          type: 'checklist',
          visible: true,
          surface: 'white',
          heading: isEn ? '3. Results & Value Delivered' : '3. Kết quả & Giá trị mang lại',
          items: [
            {
              lead: isEn ? 'Council approval:' : 'Được Hội đồng đánh giá cao:',
              text: isEn
                ? 'Report complies fully with applicable regulations and methodology.'
                : 'Báo cáo tuân thủ đầy đủ quy định và phương pháp tính.',
            },
          ],
        },
        {
          id: 'css-gallery',
          type: 'gallery',
          visible: true,
          surface: 'white',
          heading: isEn ? '4. Appraisal Session Photos' : '4. Hình ảnh thực tế tại phiên thẩm định',
          columns: 2,
          fit: 'cover',
          items: [
            {
              image: '',
              alt: '',
              caption: isEn ? 'Session overview photo' : 'Toàn cảnh phiên họp thẩm định.',
              href: '',
            },
          ],
        },
      ],
      showRelatedProjects: true,
      showCtaBanner: true,
      ctaBanner: {
        title: isEn
          ? 'Ready to build your Net Zero & GHG compliance roadmap?'
          : 'Sẵn sàng xây dựng lộ trình kiểm kê KNK & Net Zero?',
        description: isEn
          ? 'CIC Net Zero Center supports GHG inventory, verification, and decarbonization planning.'
          : 'Trung tâm Net Zero (CIC) đồng hành từ kiểm kê khí nhà kính đến thẩm định và giảm phát thải.',
        primaryLabel: isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay',
        secondaryLabel: isEn ? 'Explore All Projects' : 'Khám phá tất cả dự án',
      },
    };
  }

  return {
    version: 1,
    sidebarMode: 'overview',
    hero: {
      eyebrow: seed.solution || (isEn ? 'BIM / DIGITAL TWINS CONSULTING' : 'TƯ VẤN BIM / DIGITAL TWINS'),
      title: seed.title || '',
      tagline: seed.tagline || '',
      image: seed.image || '',
      imageAlt: seed.title || '',
      imagePosition: 'center-40',
      ctaLabel: isEn ? 'View project model ↓' : 'Xem mô hình dự án ↓',
      ctaHref: '#bim-mo-hinh',
    },
    facts: [
      { label: isEn ? 'Project scale' : 'Quy mô dự án', value: isEn ? 'Updating' : 'Đang cập nhật', highlight: false },
      { label: isEn ? 'BIM timeline' : 'Thời gian thực hiện BIM', value: seed.timeDisplay || '2024–2025', highlight: false },
      { label: isEn ? 'Location' : 'Địa điểm', value: seed.location || (isEn ? 'Vietnam' : 'Việt Nam'), highlight: false },
    ],
    sidebar: {
      title: isEn ? 'Project Information' : 'Thông tin dự án',
      tagsHeading: isEn ? 'Applied Technologies & Solutions' : 'Công nghệ / Giải pháp ứng dụng',
      tagsStyle: 'bullets',
      showRelatedLinks: true,
      showConsultationButton: true,
      ctaLabel: isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay',
    },
    blocks: [
      {
        id: 'bim-overview',
        type: 'overview',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Overview & Context' : 'Tổng quan & Bối cảnh',
        paragraphs: [
          isEn
            ? 'Describe the project context, challenges, and BIM scope delivered by CIC.'
            : 'Mô tả bối cảnh dự án và phạm vi triển khai BIM của CIC.',
        ],
        image: seed.image || '',
        imageAlt: seed.title || '',
        imageCaption: '',
        imageHref: '',
        showSidebar: true,
      },
      {
        id: 'bim-model-timeline',
        type: 'model_timeline',
        visible: true,
        surface: 'soft',
        heading: isEn ? 'Project Model' : 'Mô hình dự án',
        anchorId: 'bim-mo-hinh',
        viewerTitle: isEn ? 'Perspectives from project records' : 'Phối cảnh từ hồ sơ dự án',
        views: [
          { label: isEn ? 'Angle view' : 'Phối cảnh góc', image: '', alt: '', caption: '', href: '' },
          { label: isEn ? 'Aerial view' : 'Phối cảnh từ trên cao', image: '', alt: '', caption: '', href: '' },
        ],
        timelineTitle: isEn ? 'BIM Implementation Process' : 'Quy trình triển khai BIM',
        steps: [
          {
            number: '01',
            title: isEn ? '3D BIM Modeling' : 'Tạo lập mô hình BIM 3D',
            description: isEn
              ? 'Build coordinated models directly from project design documentation.'
              : 'Dựng mô hình từ hồ sơ thiết kế, thể hiện hình khối và bố cục công trình.',
          },
          {
            number: '02',
            title: isEn ? 'Coordination & Review' : 'Kiểm soát & phối hợp thiết kế',
            description: isEn
              ? 'Coordinate disciplines in a unified context and review clashes early.'
              : 'Rà soát các bộ môn trong cùng một ngữ cảnh để phát hiện xung đột sớm.',
          },
          {
            number: '03',
            title: isEn ? 'Deliverable Extraction' : 'Khai thác đầu ra từ mô hình',
            description: isEn
              ? 'Extract quantities, sheets, and visualization assets for stakeholders.'
              : 'Bóc tách khối lượng, trích xuất bản vẽ và diễn họa trực quan.',
          },
        ],
      },
      {
        id: 'bim-results',
        type: 'results_split',
        visible: true,
        surface: 'white',
        heading: isEn ? 'Outcomes & Impact' : 'Hiệu quả mang lại / Kết quả',
        paragraphs: [
          isEn
            ? 'Summarize the BIM deliverables and how the technical team uses them.'
            : 'Mô tả các đầu ra của mô hình BIM và hiệu quả phối hợp thực tế.',
        ],
        conclusionLabel: isEn ? 'Conclusion:' : 'Kết luận:',
        conclusionText: isEn
          ? 'BIM connects design coordination with reliable project deliverables.'
          : 'BIM kết nối công việc kiểm soát thiết kế với các tài liệu đầu ra phục vụ dự án.',
        image: '',
        imageAlt: '',
        imageCaption: '',
        imageHref: '',
      },
    ],
    showRelatedProjects: true,
    showCtaBanner: true,
    ctaBanner: {
      title: isEn
        ? 'Ready to digitalize your project journey?'
        : 'Sẵn sàng khởi đầu hành trình số hóa dự án của bạn?',
      description: isEn
        ? 'CIC experts support BIM adoption, design optimization, and infrastructure digitalization.'
        : 'Đội ngũ CIC hỗ trợ ứng dụng BIM, tối ưu thiết kế và số hóa quy trình quản lý hạ tầng.',
      primaryLabel: isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay',
      secondaryLabel: isEn ? 'Explore All Projects' : 'Khám phá tất cả dự án',
    },
  };
}
