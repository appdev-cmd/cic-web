import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const line = fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('DATABASE_URL='));
    if (line) return line.slice('DATABASE_URL='.length).replace(/^["']|["']$/g, '').trim();
  }
  throw new Error('DATABASE_URL is missing. Set it in env or .env.local.');
}

const VIET_Y_VI_CONFIG = {
  version: 1,
  sidebarMode: 'sticky-column',
  hero: {
    eyebrow: 'TƯ VẤN KIỂM KÊ KHÍ NHÀ KÍNH',
    title: 'Công ty CP Thép Việt Ý – Lập & Thẩm định Báo cáo Kiểm kê Khí nhà kính Cấp cơ sở',
    tagline:
      'Trung tâm Net Zero (CIC) đồng hành cùng Công ty CP Thép Việt Ý hoàn thành báo cáo kiểm kê KNK năm 2024 đúng hạn quy định (trước 31/03/2025) và bảo vệ thành công trước Hội đồng thẩm định UBND tỉnh Hưng Yên.',
    image: '/images/projects/thep-viet-y/thep-viet-y-banner-hd.jpg',
    imageAlt: 'Nhà máy Công ty CP Thép Việt Ý',
    imagePosition: 'center',
    ctaLabel: '',
    ctaHref: '',
  },
  facts: [
    { label: 'Năm kiểm kê', value: '2024', highlight: false },
    { label: 'Hạn nộp báo cáo', value: 'Trước 31/03/25', highlight: false },
    { label: 'Ngày thẩm định', value: '05/08/2025', highlight: false },
    { label: 'Đánh giá', value: 'Đạt chuẩn', highlight: true },
  ],
  sidebar: {
    title: 'Thông tin dự án',
    tagsHeading: 'Tiêu chuẩn & Pháp lý áp dụng',
    tagsStyle: 'pills',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Yêu cầu tư vấn ngay',
  },
  blocks: [
    {
      id: 'css-overview',
      type: 'overview',
      visible: true,
      surface: 'white',
      heading: '1. Bối cảnh & Yêu cầu pháp lý',
      paragraphs: [
        'Theo Quyết định số 13/2024/QĐ-TTg của Thủ tướng Chính phủ, Công ty Cổ phần Thép Việt Ý thuộc danh mục các cơ sở phát thải khí nhà kính phải thực hiện kiểm kê KNK định kỳ trong lĩnh vực Công Thương trên địa bàn tỉnh Hưng Yên.',
        'Doanh nghiệp cần một đơn vị tư vấn có năng lực chuyên môn sâu để rà soát số liệu hoạt động sản xuất thép, tính toán phát thải chính xác theo quy định của Nghị định 06/2022/NĐ-CP và Thông tư 38/2022/TT-BCT, đồng thời đáp ứng tiến độ nộp báo cáo trước ngày 31/03/2025.',
      ],
      image: '',
      imageAlt: '',
      imageCaption: '',
      showSidebar: false,
    },
    {
      id: 'css-timeline',
      type: 'timeline',
      visible: true,
      surface: 'white',
      heading: '2. Phạm vi & Quy trình triển khai',
      steps: [
        {
          number: '01',
          title: 'Thu thập & Rà soát dữ liệu',
          description:
            'Phối hợp cùng đội ngũ kỹ thuật Thép Việt Ý xác định ranh giới hoạt động và thu thập số liệu tiêu thụ năng lượng, nguyên liệu năm 2024.',
        },
        {
          number: '02',
          title: 'Tính toán & Lập báo cáo KNK',
          description:
            'Áp dụng phương pháp luận và hệ số phát thải chuẩn theo Thông tư 38/2022/TT-BCT và Nghị định 06/2022/NĐ-CP.',
        },
        {
          number: '03',
          title: 'Nộp báo cáo đúng hạn',
          description:
            'Hoàn thiện hồ sơ và nộp Báo cáo kiểm kê KNK cấp cơ sở năm 2024 cho cơ quan quản lý trước thời hạn 31/03/2025.',
        },
        {
          number: '04',
          title: 'Bảo vệ trước Hội đồng Thẩm định',
          description:
            'Trình bày quy trình, kết quả tính toán và giải trình chuyên môn trước Hội đồng thẩm định UBND tỉnh Hưng Yên (05/08/2025).',
        },
      ],
    },
    {
      id: 'css-checklist',
      type: 'checklist',
      visible: true,
      surface: 'white',
      heading: '3. Kết quả & Giá trị mang lại',
      items: [
        {
          lead: 'Được Hội đồng thẩm định đánh giá cao:',
          text: 'Đại diện Sở Công Thương, Sở NN&MT tỉnh Hưng Yên cùng các chuyên gia ĐH Bách khoa Hà Nội ghi nhận báo cáo tuân thủ đầy đủ, chính xác về nội dung và phương pháp tính.',
        },
        {
          lead: 'Hoàn thiện hồ sơ pháp lý:',
          text: 'CIC và Thép Việt Ý đã tiếp thu đầy đủ ý kiến góp ý của Hội đồng để chỉnh sửa, bổ sung và hoàn thiện bản nộp chính thức.',
        },
        {
          lead: 'Nền tảng cho lộ trình giảm phát thải:',
          text: 'Thiết lập bộ dữ liệu nền minh bạch, giúp doanh nghiệp chủ động xây dựng kế hoạch giảm nhẹ phát thải KNK trong các giai đoạn tiếp theo.',
        },
      ],
    },
    {
      id: 'css-gallery',
      type: 'gallery',
      visible: true,
      surface: 'white',
      heading: '4. Hình ảnh thực tế tại phiên thẩm định',
      columns: 2,
      items: [
        {
          image: '/images/projects/thep-viet-y/thep-viet-y-tham-dinh-1.jpg',
          alt: 'Phiên họp Hội đồng thẩm định tại Hưng Yên',
          caption:
            'Toàn cảnh phiên họp Hội đồng thẩm định Báo cáo kiểm kê KNK năm 2024 tại tỉnh Hưng Yên.',
        },
        {
          image: '/images/projects/thep-viet-y/thep-viet-y-tham-dinh-2.jpg',
          alt: 'Chuyên gia CIC trình bày báo cáo',
          caption:
            'Chuyên gia tư vấn CIC trình bày quy trình thực hiện và kết quả tính toán phát thải trước Hội đồng.',
        },
      ],
    },
  ],
  showRelatedProjects: true,
  showCtaBanner: true,
  ctaBanner: {
    title: 'Sẵn sàng xây dựng lộ trình kiểm kê KNK & Net Zero?',
    description:
      'Trung tâm Net Zero (CIC) đồng hành cùng doanh nghiệp từ kiểm kê phát thải khí nhà kính đến thẩm định và giảm phát thải bền vững.',
    primaryLabel: 'Yêu cầu tư vấn ngay',
    secondaryLabel: 'Khám phá tất cả dự án',
  },
};

const VIET_Y_EN_CONFIG = {
  version: 1,
  sidebarMode: 'sticky-column',
  hero: {
    eyebrow: 'GHG INVENTORY CONSULTING',
    title: 'Viet Y Steel JSC – Facility-Level GHG Inventory Report & Appraisal',
    tagline:
      'CIC Net Zero Center partnered with Viet Y Steel JSC to complete the 2024 GHG inventory report ahead of the statutory deadline (March 31, 2025) and successfully defend it before the Hung Yen Provincial Appraisal Council.',
    image: '/images/projects/thep-viet-y/thep-viet-y-banner-hd.jpg',
    imageAlt: 'Viet Y Steel JSC Plant',
    imagePosition: 'center',
    ctaLabel: '',
    ctaHref: '',
  },
  facts: [
    { label: 'Inventory year', value: '2024', highlight: false },
    { label: 'Submission deadline', value: 'Before Mar 31, 25', highlight: false },
    { label: 'Appraisal date', value: 'Aug 05, 2025', highlight: false },
    { label: 'Evaluation', value: 'Compliant', highlight: true },
  ],
  sidebar: {
    title: 'Project Information',
    tagsHeading: 'Applied Standards & Regulations',
    tagsStyle: 'pills',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Request Consultation',
  },
  blocks: [
    {
      id: 'css-overview',
      type: 'overview',
      visible: true,
      surface: 'white',
      heading: '1. Context & Legal Requirements',
      paragraphs: [
        'Under Decision No. 13/2024/QD-TTg issued by the Prime Minister, Viet Y Steel JSC is listed among greenhouse gas-emitting facilities required to conduct periodic GHG inventories in the Industry and Trade sector in Hung Yen Province.',
        'The company required an experienced consulting partner to audit steel production activity data, calculate emissions accurately under Decree 06/2022/ND-CP and Circular 38/2022/TT-BCT, and meet the March 31, 2025 submission deadline.',
      ],
      image: '',
      imageAlt: '',
      imageCaption: '',
      showSidebar: false,
    },
    {
      id: 'css-timeline',
      type: 'timeline',
      visible: true,
      surface: 'white',
      heading: '2. Scope & Implementation Process',
      steps: [
        {
          number: '01',
          title: 'Data Collection & Verification',
          description:
            'Collaborated with Viet Y Steel engineering teams to define operational boundaries and collect 2024 energy and raw material consumption data.',
        },
        {
          number: '02',
          title: 'Emissions Calculation & Reporting',
          description:
            'Applied standardized methodologies and emission factors per Circular 38/2022/TT-BCT and Decree 06/2022/ND-CP.',
        },
        {
          number: '03',
          title: 'On-Time Regulatory Submission',
          description:
            'Completed and submitted the 2024 facility-level GHG inventory report to authorities ahead of March 31, 2025.',
        },
        {
          number: '04',
          title: 'Defense Before Appraisal Council',
          description:
            'Presented methodology, calculation results, and technical explanations to the Hung Yen Provincial Appraisal Council (August 5, 2025).',
        },
      ],
    },
    {
      id: 'css-checklist',
      type: 'checklist',
      visible: true,
      surface: 'white',
      heading: '3. Results & Value Delivered',
      items: [
        {
          lead: 'Highly commended by the council:',
          text: 'Representatives from Hung Yen Department of Industry & Trade, Department of Agriculture & Environment, and Hanoi University of Science and Technology confirmed full regulatory and methodological compliance.',
        },
        {
          lead: 'Complete legal dossier:',
          text: 'CIC and Viet Y Steel incorporated all council feedback to finalize the official compliance submission.',
        },
        {
          lead: 'Baseline for decarbonization:',
          text: 'Established a transparent emissions baseline enabling proactive GHG mitigation planning for upcoming compliance cycles.',
        },
      ],
    },
    {
      id: 'css-gallery',
      type: 'gallery',
      visible: true,
      surface: 'white',
      heading: '4. Appraisal Session Photos',
      columns: 2,
      items: [
        {
          image: '/images/projects/thep-viet-y/thep-viet-y-tham-dinh-1.jpg',
          alt: 'Appraisal Council session in Hung Yen',
          caption:
            'Overview of the 2024 GHG Inventory Report Appraisal Council session in Hung Yen Province.',
        },
        {
          image: '/images/projects/thep-viet-y/thep-viet-y-tham-dinh-2.jpg',
          alt: 'CIC specialist presenting the report',
          caption:
            'CIC consultant presenting the inventory methodology and emission calculation results to the council.',
        },
      ],
    },
  ],
  showRelatedProjects: true,
  showCtaBanner: true,
  ctaBanner: {
    title: 'Ready to build your GHG inventory & Net Zero roadmap?',
    description:
      'CIC Net Zero Center supports businesses from emissions accounting and verification to long-term decarbonization.',
    primaryLabel: 'Request Consultation',
    secondaryLabel: 'Explore All Projects',
  },
};

const BIM_HEART_HOSPITAL_VI = {
  version: 1,
  sidebarMode: 'overview',
  hero: {
    eyebrow: 'TƯ VẤN BIM / DIGITAL TWINS',
    title: 'Ứng dụng BIM 3D cho Bệnh viện Tim Hà Nội (cơ sở 2)',
    tagline:
      'Triển khai mô hình BIM 3D kiểm soát thiết kế, bóc tách khối lượng, trích xuất bản vẽ và diễn họa công trình quy mô 47.960 m².',
    image: '/api/media/22',
    imageAlt: 'Phối cảnh mặt đứng chính Bệnh viện Tim Hà Nội (cơ sở 2)',
    imagePosition: 'center-40',
    ctaLabel: 'Xem mô hình dự án ↓',
    ctaHref: '#bim-mo-hinh',
  },
  facts: [
    { label: 'Diện tích theo hồ sơ', value: '47.960 m²', highlight: false },
    { label: 'Thời gian thực hiện BIM', value: '2024–2025', highlight: false },
    { label: 'Địa điểm theo hồ sơ', value: 'Võ Chí Công, Hà Nội', highlight: false },
  ],
  sidebar: {
    title: 'Thông tin dự án',
    tagsHeading: 'Công nghệ / Giải pháp ứng dụng',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Yêu cầu tư vấn ngay',
  },
  blocks: [
    {
      id: 'bim-overview',
      type: 'overview',
      visible: true,
      surface: 'white',
      heading: 'Tổng quan & Bối cảnh',
      paragraphs: [
        'CIC triển khai BIM 3D để kiểm soát và phối hợp thiết kế Bệnh viện Tim Hà Nội (cơ sở 2). Từ mô hình, nhóm dự án bóc tách các khối lượng chính, trích xuất bản vẽ chính và xây dựng video diễn họa công trình.',
        'Bệnh viện Tim Hà Nội (cơ sở 2) nằm trên đường Võ Chí Công, phường Xuân La, quận Tây Hồ theo địa chỉ trong hồ sơ dự án. Hồ sơ ghi nhận diện tích 47.960 m² và thời gian thực hiện công việc BIM trong giai đoạn 2024–2025. Chủ đầu tư là Ban Quản lý dự án đầu tư xây dựng công trình dân dụng thành phố Hà Nội.',
      ],
      image: '/api/media/22',
      imageAlt: 'Phối cảnh mặt đứng chính Bệnh viện Tim Hà Nội (cơ sở 2)',
      imageCaption: 'Phối cảnh mặt đứng chính Bệnh viện Tim Hà Nội (cơ sở 2).',
      showSidebar: true,
    },
    {
      id: 'bim-model-timeline',
      type: 'model_timeline',
      visible: true,
      surface: 'soft',
      heading: 'Mô hình dự án',
      anchorId: 'bim-mo-hinh',
      viewerTitle: 'Phối cảnh từ hồ sơ dự án',
      views: [
        {
          label: 'Phối cảnh góc',
          image: '/api/media/23',
          alt: 'Phối cảnh góc công trình Bệnh viện Tim Hà Nội (cơ sở 2)',
          caption: 'Phối cảnh góc công trình, thể hiện tương quan giữa khối đế và khối cao tầng.',
        },
        {
          label: 'Phối cảnh từ trên cao',
          image: '/api/media/24',
          alt: 'Phối cảnh từ trên cao Bệnh viện Tim Hà Nội (cơ sở 2)',
          caption: 'Phối cảnh từ trên cao, thể hiện bố trí khối nhà và không gian tiếp cận công trình.',
        },
      ],
      timelineTitle: 'Quy trình triển khai BIM',
      steps: [
        {
          number: '01',
          title: 'Tạo lập mô hình BIM 3D',
          description:
            'CIC dựng mô hình từ hồ sơ thiết kế, thể hiện hình khối công trình và bố cục các khối nhà.',
        },
        {
          number: '02',
          title: 'Kiểm soát và phối hợp mô hình thiết kế',
          description:
            'Nhóm dự án sử dụng mô hình để xem các phần thiết kế trong cùng một ngữ cảnh và rà soát xung đột.',
        },
        {
          number: '03',
          title: 'Khai thác đầu ra từ mô hình',
          description:
            'Bóc tách khối lượng chính, trích xuất các bản vẽ chính và xây dựng video diễn họa công trình.',
        },
      ],
    },
    {
      id: 'bim-results',
      type: 'results_split',
      visible: true,
      surface: 'white',
      heading: 'Hiệu quả mang lại / Kết quả',
      paragraphs: [
        'Các đầu ra gồm mô hình BIM 3D phục vụ phối hợp, khối lượng và bản vẽ chính trích xuất từ mô hình, cùng video diễn họa dự án. Nhóm kỹ thuật có thêm căn cứ để đối chiếu vị trí hạng mục giữa hình ảnh 3D, bản vẽ và thông tin khối lượng.',
      ],
      conclusionLabel: 'Kết luận:',
      conclusionText:
        'Tại Bệnh viện Tim Hà Nội (cơ sở 2), BIM 3D kết nối công việc kiểm soát thiết kế với các tài liệu đầu ra cần cho dự án.',
      image: '/api/media/25',
      imageAlt: 'Phối cảnh khu vực lối vào chính của bệnh viện về đêm',
      imageCaption: 'Phối cảnh khu vực lối vào chính của bệnh viện về đêm.',
    },
  ],
  showRelatedProjects: true,
  showCtaBanner: true,
  ctaBanner: {
    title: 'Sẵn sàng khởi đầu hành trình số hóa dự án của bạn?',
    description:
      'Đội ngũ CIC hỗ trợ ứng dụng BIM, tối ưu thiết kế và số hóa quy trình quản lý hạ tầng.',
    primaryLabel: 'Yêu cầu tư vấn ngay',
    secondaryLabel: 'Khám phá tất cả dự án',
  },
};

const BIM_HEART_HOSPITAL_EN = {
  ...BIM_HEART_HOSPITAL_VI,
  hero: {
    ...BIM_HEART_HOSPITAL_VI.hero,
    eyebrow: 'BIM / DIGITAL TWINS CONSULTING',
    title: '3D BIM Application for Hanoi Heart Hospital (Campus 2)',
    tagline:
      'Deploying 3D BIM models for design coordination, quantity take-off, drawing extraction, and visualization for a 47,960 m² healthcare facility.',
    imageAlt: 'Main facade render of Hanoi Heart Hospital Campus 2',
    ctaLabel: 'View project model ↓',
  },
  facts: [
    { label: 'Gross floor area', value: '47,960 m²', highlight: false },
    { label: 'BIM timeline', value: '2024–2025', highlight: false },
    { label: 'Location', value: 'Vo Chi Cong, Hanoi', highlight: false },
  ],
  sidebar: {
    title: 'Project Information',
    tagsHeading: 'Applied Technologies & Solutions',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Request Consultation',
  },
  blocks: [
    {
      ...BIM_HEART_HOSPITAL_VI.blocks[0],
      heading: 'Overview & Context',
      paragraphs: [
        'CIC deployed 3D BIM to control and coordinate the design of Hanoi Heart Hospital (Campus 2). From the coordinated model, the project team extracted major quantities, key drawings, and visualization videos.',
        'Located on Vo Chi Cong Street, Xuan La Ward, Tay Ho District, Hanoi, the project covers 47,960 m² with BIM execution scheduled across 2024–2025 for the Hanoi Civil Construction Investment Project Management Board.',
      ],
      imageCaption: 'Main facade perspective of Hanoi Heart Hospital (Campus 2).',
    },
    {
      ...BIM_HEART_HOSPITAL_VI.blocks[1],
      heading: 'Project Model',
      viewerTitle: 'Perspectives from project records',
      views: [
        {
          label: 'Angle view',
          image: '/api/media/23',
          alt: 'Corner perspective of Hanoi Heart Hospital Campus 2',
          caption: 'Corner perspective highlighting the relationship between the podium and tower blocks.',
        },
        {
          label: 'Aerial view',
          image: '/api/media/24',
          alt: 'Aerial perspective of Hanoi Heart Hospital Campus 2',
          caption: 'Aerial view illustrating building layout and site access circulation.',
        },
      ],
      timelineTitle: 'BIM Implementation Process',
      steps: [
        {
          number: '01',
          title: '3D BIM Modeling',
          description:
            'Built coordinated models directly from design documents reflecting building massing and block layout.',
        },
        {
          number: '02',
          title: 'Design Control & Coordination',
          description:
            'Reviewed multi-discipline design elements within a unified context to identify clashes early.',
        },
        {
          number: '03',
          title: 'Deliverable Extraction',
          description:
            'Extracted primary quantities, sheets, and architectural visualization videos directly from the model.',
        },
      ],
    },
    {
      ...BIM_HEART_HOSPITAL_VI.blocks[2],
      heading: 'Outcomes & Impact',
      paragraphs: [
        'Deliverables include the coordinated 3D BIM model, extracted quantities and key drawings, and project visualization videos—giving engineers a unified basis to cross-check items across 3D views, sheets, and quantities.',
      ],
      conclusionLabel: 'Conclusion:',
      conclusionText:
        'At Hanoi Heart Hospital (Campus 2), 3D BIM connects design control directly with required project deliverables.',
      imageCaption: 'Night perspective of the main hospital entrance.',
    },
  ],
  ctaBanner: {
    title: 'Ready to digitalize your project journey?',
    description:
      'CIC experts support BIM adoption, design optimization, and infrastructure digitalization.',
    primaryLabel: 'Request Consultation',
    secondaryLabel: 'Explore All Projects',
  },
};

const BIM_SON_LA_VI = {
  version: 1,
  sidebarMode: 'overview',
  hero: {
    eyebrow: 'TƯ VẤN BIM / DIGITAL TWINS',
    title: 'Ứng dụng BIM cho hệ thống thoát nước và xử lý nước thải TP. Sơn La',
    tagline:
      'Xây dựng mô hình BIM hoàn công và môi trường dữ liệu chung CDESLa phục vụ vận hành nhà máy xử lý nước thải.',
    image: '/api/media/18',
    imageAlt: 'Mô hình BIM tổng thể Nhà máy xử lý nước thải TP. Sơn La',
    imagePosition: 'center',
    ctaLabel: 'Xem mô hình dự án ↓',
    ctaHref: '#bim-mo-hinh',
  },
  facts: [
    { label: 'Nền tảng dữ liệu', value: 'CDESLa', highlight: false },
    { label: 'Thời gian triển khai', value: '2022–2024', highlight: false },
    { label: 'Địa điểm', value: 'TP. Sơn La', highlight: false },
  ],
  sidebar: {
    title: 'Thông tin dự án',
    tagsHeading: 'Công nghệ / Giải pháp ứng dụng',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Yêu cầu tư vấn ngay',
  },
  blocks: [
    {
      id: 'bim-overview',
      type: 'overview',
      visible: true,
      surface: 'white',
      heading: 'Tổng quan & Bối cảnh',
      paragraphs: [
        'CIC chủ trì xây dựng mô hình BIM hoàn công và môi trường dữ liệu chung cho hệ thống thoát nước và xử lý nước thải TP. Sơn La. Nhà máy xử lý nước thải được chọn để thí điểm khai thác mô hình trong công tác vận hành.',
        'Hệ thống phục vụ địa bàn một xã và năm phường của TP. Sơn La cùng một xã thuộc huyện Mường La. Các tuyến ống đi ngầm qua nhiều tuyến đường, trong khi trạm bơm và nhà máy nằm tách biệt, đòi hỏi công cụ trực quan giúp đội vận hành tra cứu chính xác vị trí và hồ sơ kỹ thuật.',
      ],
      image: '/api/media/18',
      imageAlt: 'Mô hình BIM tổng thể Nhà máy xử lý nước thải TP. Sơn La',
      imageCaption: 'Mô hình BIM tổng thể Nhà máy xử lý nước thải TP. Sơn La.',
      showSidebar: true,
    },
    {
      id: 'bim-model-timeline',
      type: 'model_timeline',
      visible: true,
      surface: 'soft',
      heading: 'Mô hình dự án',
      anchorId: 'bim-mo-hinh',
      viewerTitle: 'Mô hình BIM & Sơ đồ mạng lưới',
      views: [
        {
          label: 'Sơ đồ mạng lưới',
          image: '/api/media/19',
          alt: 'Sơ đồ mạng lưới tuyến thoát nước trong hồ sơ dự án',
          caption: 'Sơ đồ mạng lưới tuyến thoát nước trong hồ sơ dự án.',
        },
        {
          label: 'Cụm hạng mục xử lý',
          image: '/api/media/20',
          alt: 'Chi tiết một cụm hạng mục xử lý trong mô hình BIM của nhà máy',
          caption: 'Chi tiết một cụm hạng mục xử lý trong mô hình BIM của nhà máy.',
        },
      ],
      timelineTitle: 'Quy trình triển khai BIM',
      steps: [
        {
          number: '01',
          title: 'Khảo sát quy trình quản lý vận hành',
          description:
            'Rà soát cách đơn vị vận hành tra cứu hồ sơ từ mạng lưới thu gom đến nhà máy và chọn nhà máy tại bản Tông, xã Chiềng Xôm để thí điểm.',
        },
        {
          number: '02',
          title: 'Lập mô hình hoàn công & thông tin tài sản',
          description:
            'Tổ chức dữ liệu theo từng hạng mục trên mô hình, giúp xác định nhanh cấu kiện, bể xử lý hoặc đoạn tuyến trong tổng thể hệ thống.',
        },
        {
          number: '03',
          title: 'Thiết lập CDESLa & chuyển giao',
          description:
            'Xây dựng môi trường dữ liệu chung CDESLa kết nối mô hình 3D với hồ sơ liên quan và đào tạo đội ngũ vận hành sử dụng thực tế.',
        },
      ],
    },
    {
      id: 'bim-results',
      type: 'results_split',
      visible: true,
      surface: 'white',
      heading: 'Hiệu quả mang lại / Kết quả',
      paragraphs: [
        'Dự án đã thiết lập môi trường dữ liệu chung CDESLa và đưa mô hình vào thí điểm tại nhà máy. Ban quản lý xem được tổng thể nhà máy, trạm bơm và mạng lưới đường ống trên cùng một nền tảng.',
        'Khi cần kiểm tra hiện trường hoặc lập kế hoạch bảo trì, đội vận hành mở trực tiếp tài liệu kỹ thuật liên quan từ mô hình thay vì tra cứu từng bộ hồ sơ rời.',
      ],
      conclusionLabel: 'Kết luận:',
      conclusionText:
        'Mô hình hoàn công và CDESLa kết nối hiệu quả mạng lưới trên địa bàn với tài sản trong nhà máy, biến BIM thành công cụ vận hành hằng ngày.',
      image: '/api/media/21',
      imageAlt: 'Chi tiết các bể tròn và khu vực lân cận trên mô hình',
      imageCaption: 'Chi tiết các bể tròn và khu vực lân cận trên mô hình.',
    },
  ],
  showRelatedProjects: true,
  showCtaBanner: true,
  ctaBanner: {
    title: 'Sẵn sàng khởi đầu hành trình số hóa hạ tầng?',
    description:
      'Đội ngũ CIC hỗ trợ triển khai BIM hoàn công, môi trường dữ liệu chung CDE và số hóa vận hành.',
    primaryLabel: 'Yêu cầu tư vấn ngay',
    secondaryLabel: 'Khám phá tất cả dự án',
  },
};

const BIM_SON_LA_EN = {
  ...BIM_SON_LA_VI,
  hero: {
    ...BIM_SON_LA_VI.hero,
    eyebrow: 'BIM / DIGITAL TWINS CONSULTING',
    title: 'As-Built BIM & CDE for Son La City Drainage and Wastewater Treatment System',
    tagline:
      'Delivering an as-built BIM model and the CDESLa common data environment to support wastewater treatment plant operations.',
    ctaLabel: 'View project model ↓',
  },
  facts: [
    { label: 'Data platform', value: 'CDESLa', highlight: false },
    { label: 'Timeline', value: '2022–2024', highlight: false },
    { label: 'Location', value: 'Son La City', highlight: false },
  ],
  sidebar: {
    title: 'Project Information',
    tagsHeading: 'Applied Technologies & Solutions',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Request Consultation',
  },
  blocks: [
    {
      ...BIM_SON_LA_VI.blocks[0],
      heading: 'Overview & Context',
      paragraphs: [
        'CIC led the development of the as-built BIM model and common data environment for Son La City’s drainage and wastewater treatment system, piloting the model in daily plant operations.',
        'Covering five wards and two communes across Son La City and Muong La District, the underground pipe network and distributed pump stations required a unified digital platform to locate assets and link technical records.',
      ],
      imageCaption: 'Overall BIM model of Son La Wastewater Treatment Plant.',
    },
    {
      ...BIM_SON_LA_VI.blocks[1],
      heading: 'Project Model',
      viewerTitle: 'BIM Model & Network Schematic',
      views: [
        {
          label: 'Network schematic',
          image: '/api/media/19',
          alt: 'Drainage network schematic from project records',
          caption: 'Drainage network schematic from project records.',
        },
        {
          label: 'Treatment cluster',
          image: '/api/media/20',
          alt: 'Detailed treatment unit inside the plant BIM model',
          caption: 'Detailed treatment unit inside the plant BIM model.',
        },
      ],
      timelineTitle: 'BIM Implementation Process',
      steps: [
        {
          number: '01',
          title: 'Operations Workflow Assessment',
          description:
            'Audited how operators retrieve records from collection networks to plant facilities and selected the Chieng Xom plant for piloting.',
        },
        {
          number: '02',
          title: 'As-Built Modeling & Asset Information',
          description:
            'Structured asset data inside the BIM model so teams can locate components, tanks, and pipe segments in full context.',
        },
        {
          number: '03',
          title: 'CDESLa Deployment & Handover',
          description:
            'Established the CDESLa common data environment uniting 3D models and technical dossiers with hands-on operator training.',
        },
      ],
    },
    {
      ...BIM_SON_LA_VI.blocks[2],
      heading: 'Outcomes & Impact',
      paragraphs: [
        'With CDESLa deployed, management can inspect the entire plant, pump stations, and pipe network within one environment and open linked technical documentation directly from the 3D model during maintenance.',
      ],
      conclusionLabel: 'Conclusion:',
      conclusionText:
        'As-built BIM and CDESLa bridged city-wide network management and plant operations, turning BIM into a practical daily reference.',
      imageCaption: 'Detailed view of circular sedimentation tanks and surrounding assets.',
    },
  ],
  ctaBanner: {
    title: 'Ready to digitalize your infrastructure assets?',
    description:
      'CIC supports as-built BIM, CDE deployment, and digital operations & maintenance.',
    primaryLabel: 'Request Consultation',
    secondaryLabel: 'Explore All Projects',
  },
};

const BIM_THUAN_THANH_VI = {
  version: 1,
  sidebarMode: 'overview',
  hero: {
    eyebrow: 'TƯ VẤN BIM / DIGITAL TWINS',
    title: 'Ứng dụng BIM hoàn công cho KCN Thuận Thành I – Bắc Ninh',
    tagline:
      'Triển khai BIM hoàn công và cập nhật thông tin tài sản hạ tầng toàn khu công nghiệp quy mô 262,7 ha.',
    image: '/api/media/26',
    imageAlt: 'Mô hình tổng thể mạng lưới tuyến đường trong KCN Thuận Thành I',
    imagePosition: 'center',
    ctaLabel: 'Xem mô hình dự án ↓',
    ctaHref: '#bim-mo-hinh',
  },
  facts: [
    { label: 'Quy mô khu công nghiệp', value: '262,7 ha', highlight: false },
    { label: 'Thời gian thực hiện', value: '2024', highlight: false },
    { label: 'Địa điểm', value: 'Thuận Thành, Bắc Ninh', highlight: false },
  ],
  sidebar: {
    title: 'Thông tin dự án',
    tagsHeading: 'Công nghệ / Giải pháp ứng dụng',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Yêu cầu tư vấn ngay',
  },
  blocks: [
    {
      id: 'bim-overview',
      type: 'overview',
      visible: true,
      surface: 'white',
      heading: 'Tổng quan & Bối cảnh',
      paragraphs: [
        'Tại KCN Thuận Thành I, CIC triển khai BIM hoàn công và cập nhật thông tin tài sản để đội ngũ quản lý có thể tra cứu hạ tầng theo vị trí và khai thác hồ sơ trong giai đoạn vận hành.',
        'KCN Thuận Thành I tại Bắc Ninh do Tổng công ty Viglacera – CTCP làm chủ đầu tư, với quy mô khoảng 262,7 ha gồm đường nội bộ, cấp thoát nước, chiếu sáng và các công trình phục vụ điều hành.',
      ],
      image: '/api/media/26',
      imageAlt: 'Mô hình tổng thể mạng lưới tuyến đường trong KCN Thuận Thành I',
      imageCaption: 'Mô hình tổng thể mạng lưới tuyến đường trong KCN Thuận Thành I.',
      showSidebar: true,
    },
    {
      id: 'bim-model-timeline',
      type: 'model_timeline',
      visible: true,
      surface: 'soft',
      heading: 'Mô hình dự án',
      anchorId: 'bim-mo-hinh',
      viewerTitle: 'Phối cảnh mô hình hoàn công KCN',
      views: [
        {
          label: 'Cụm công trình & cảnh quan',
          image: '/api/media/27',
          alt: 'Mô hình một cụm công trình và cảnh quan trong khu công nghiệp',
          caption: 'Mô hình một cụm công trình và cảnh quan trong khu công nghiệp.',
        },
        {
          label: 'Khu đường tiếp cận',
          image: '/api/media/28',
          alt: 'Mô hình một khu công trình với đường tiếp cận và cảnh quan',
          caption: 'Mô hình một khu công trình với đường tiếp cận và cảnh quan.',
        },
      ],
      timelineTitle: 'Quy trình triển khai BIM',
      steps: [
        {
          number: '01',
          title: 'Khảo sát nhu cầu tra cứu của đội vận hành',
          description:
            'Rà soát quy trình quản lý hạ tầng và xác định nội dung, thông tin tài sản cần thể hiện trên mô hình.',
        },
        {
          number: '02',
          title: 'Lập mô hình hoàn công & cập nhật AIM',
          description:
            'Tổ chức các hạng mục theo vị trí, giúp chuyển nhanh từ góc nhìn toàn khu sang từng đoạn tuyến hoặc cụm công trình.',
        },
        {
          number: '03',
          title: 'Chuyển giao kỹ năng khai thác mô hình',
          description:
            'Hướng dẫn đội ngũ quản lý tra cứu hạng mục, đọc thông tin tài sản và đối chiếu hồ sơ phục vụ vận hành & bảo trì.',
        },
      ],
    },
    {
      id: 'bim-results',
      type: 'results_split',
      visible: true,
      surface: 'white',
      heading: 'Hiệu quả mang lại / Kết quả',
      paragraphs: [
        'Phạm vi triển khai tạo ra mô hình hoàn công gắn thông tin tài sản phục vụ vận hành. Khi chuẩn bị kiểm tra hoặc bảo trì, đội quản lý định vị nhanh hạng mục trên mô hình và đối chiếu hồ sơ tương ứng.',
        'Mô hình đồng thời hỗ trợ bàn giao thông tin giữa các bộ phận trên cùng một góc nhìn thống nhất toàn khu.',
      ],
      conclusionLabel: 'Kết luận:',
      conclusionText:
        'Tại KCN Thuận Thành I, BIM hoàn công đưa thông tin tài sản về đúng ngữ cảnh hạ tầng toàn khu, tạo nền tảng lâu dài cho quản lý vận hành.',
      image: '/api/media/29',
      imageAlt: 'Mô hình chi tiết khu sân thể thao và các hạng mục lân cận',
      imageCaption: 'Mô hình chi tiết khu sân thể thao và các hạng mục lân cận.',
    },
  ],
  showRelatedProjects: true,
  showCtaBanner: true,
  ctaBanner: {
    title: 'Sẵn sàng số hóa hạ tầng khu công nghiệp?',
    description:
      'Đội ngũ CIC hỗ trợ lập mô hình BIM hoàn công, AIM và chuyển giao vận hành chuyên sâu.',
    primaryLabel: 'Yêu cầu tư vấn ngay',
    secondaryLabel: 'Khám phá tất cả dự án',
  },
};

const BIM_THUAN_THANH_EN = {
  ...BIM_THUAN_THANH_VI,
  hero: {
    ...BIM_THUAN_THANH_VI.hero,
    eyebrow: 'BIM / DIGITAL TWINS CONSULTING',
    title: 'As-Built BIM Application for Thuan Thanh I Industrial Park – Bac Ninh',
    tagline:
      'Implementing as-built BIM and infrastructure asset information management across a 262.7-hectare industrial park.',
    ctaLabel: 'View project model ↓',
  },
  facts: [
    { label: 'Industrial park scale', value: '262.7 ha', highlight: false },
    { label: 'Timeline', value: '2024', highlight: false },
    { label: 'Location', value: 'Thuan Thanh, Bac Ninh', highlight: false },
  ],
  sidebar: {
    title: 'Project Information',
    tagsHeading: 'Applied Technologies & Solutions',
    tagsStyle: 'bullets',
    showRelatedLinks: true,
    showConsultationButton: true,
    ctaLabel: 'Request Consultation',
  },
  blocks: [
    {
      ...BIM_THUAN_THANH_VI.blocks[0],
      heading: 'Overview & Context',
      paragraphs: [
        'At Thuan Thanh I Industrial Park, CIC delivered as-built BIM models enriched with asset information so operations teams can locate infrastructure by position and retrieve records efficiently.',
        'Developed by Viglacera Corporation over approximately 262.7 ha in Bac Ninh, the park encompasses internal roads, water supply and drainage, lighting, and operational facilities.',
      ],
      imageCaption: 'Overall road network BIM model in Thuan Thanh I Industrial Park.',
    },
    {
      ...BIM_THUAN_THANH_VI.blocks[1],
      heading: 'Project Model',
      viewerTitle: 'As-Built Industrial Park Perspectives',
      views: [
        {
          label: 'Buildings & landscape',
          image: '/api/media/27',
          alt: 'Industrial park building cluster and landscape model',
          caption: 'Model of a building cluster and surrounding landscape inside the industrial park.',
        },
        {
          label: 'Access roads',
          image: '/api/media/28',
          alt: 'Facility zone with access roads and landscaping',
          caption: 'Model of a facility zone showing access roads and landscape layout.',
        },
      ],
      timelineTitle: 'BIM Implementation Process',
      steps: [
        {
          number: '01',
          title: 'Operations Lookup Assessment',
          description:
            'Reviewed infrastructure management workflows to define required model elements and asset attributes.',
        },
        {
          number: '02',
          title: 'As-Built Modeling & AIM Update',
          description:
            'Structured assets spatially so teams can move seamlessly from park-wide views down to individual segments.',
        },
        {
          number: '03',
          title: 'Handover & O&M Training',
          description:
            'Trained operations staff to navigate the model, read asset metadata, and cross-reference records for maintenance.',
        },
      ],
    },
    {
      ...BIM_THUAN_THANH_VI.blocks[2],
      heading: 'Outcomes & Impact',
      paragraphs: [
        'The as-built model links physical location with asset records, enabling faster inspection preparation, maintenance planning, and cross-team handovers from a single shared perspective.',
      ],
      conclusionLabel: 'Conclusion:',
      conclusionText:
        'At Thuan Thanh I Industrial Park, as-built BIM anchors asset information within full site context for sustainable operations.',
      imageCaption: 'Detailed model of the sports court area and adjacent infrastructure.',
    },
  ],
  ctaBanner: {
    title: 'Ready to digitalize your industrial park?',
    description:
      'CIC delivers as-built BIM, AIM data structuring, and O&M handover training.',
    primaryLabel: 'Request Consultation',
    secondaryLabel: 'Explore All Projects',
  },
};

async function main() {
  const url = loadDatabaseUrl();
  const sql = postgres(url, { max: 1 });
  const schema = process.env.DB_SCHEMA || 'cic_web';

  try {
    await sql.unsafe(`SET search_path TO ${schema}, public`);

    console.log(`1) Migrating cic_projects layout columns in schema "${schema}"...`);
    await sql.unsafe(`
      ALTER TABLE cic_projects
        ADD COLUMN IF NOT EXISTS layout_mode VARCHAR(32) NOT NULL DEFAULT 'classic',
        ADD COLUMN IF NOT EXISTS layout_config TEXT,
        ADD COLUMN IF NOT EXISTS layout_config_en TEXT;
    `);

    console.log('2) Upserting CSS project: Thép Việt Ý (du-an-netzero-thep-viet-y)...');
    const vietYContentVi = `<h2>1. Bối cảnh &amp; Yêu cầu pháp lý</h2><p>Theo Quyết định số 13/2024/QĐ-TTg của Thủ tướng Chính phủ, Công ty Cổ phần Thép Việt Ý thuộc danh mục cơ sở phải thực hiện kiểm kê KNK định kỳ trong lĩnh vực Công Thương trên địa bàn tỉnh Hưng Yên.</p><h2>2. Phạm vi &amp; Quy trình triển khai</h2><p>CIC thực hiện thu thập dữ liệu, tính toán phát thải theo Nghị định 06/2022/NĐ-CP và Thông tư 38/2022/TT-BCT, nộp báo cáo trước 31/03/2025 và bảo vệ thành công trước Hội đồng thẩm định UBND tỉnh Hưng Yên (05/08/2025).</p>`;
    const vietYContentEn = `<h2>1. Context &amp; Legal Requirements</h2><p>Under Decision No. 13/2024/QD-TTg, Viet Y Steel JSC is required to conduct periodic facility-level GHG inventories in Hung Yen Province.</p><h2>2. Scope &amp; Implementation</h2><p>CIC completed data verification, calculations under Decree 06/2022/ND-CP and Circular 38/2022/TT-BCT, submission ahead of March 31, 2025, and appraisal defense on August 5, 2025.</p>`;

    const [existingVietY] = await sql`
      SELECT id FROM cic_projects WHERE lower(btrim(alias)) = 'du-an-netzero-thep-viet-y' LIMIT 1
    `;

    const vietYFields = {
      title: 'Công ty CP Thép Việt Ý – Lập & Thẩm định Báo cáo Kiểm kê Khí nhà kính Cấp cơ sở',
      alias: 'du-an-netzero-thep-viet-y',
      tagline:
        'Trung tâm Net Zero (CIC) đồng hành cùng Công ty CP Thép Việt Ý hoàn thành báo cáo kiểm kê KNK năm 2024 đúng hạn quy định (trước 31/03/2025) và bảo vệ thành công trước Hội đồng thẩm định UBND tỉnh Hưng Yên.',
      summary:
        'Hoàn thành báo cáo kiểm kê khí nhà kính cấp cơ sở năm 2024 theo Nghị định 06/2022/NĐ-CP và bảo vệ thành công trước Hội đồng thẩm định tỉnh Hưng Yên.',
      content: vietYContentVi,
      layout_mode: 'css',
      layout_config: JSON.stringify(VIET_Y_VI_CONFIG),
      layout_config_en: JSON.stringify(VIET_Y_EN_CONFIG),
      sector: 'Kiểm kê phát thải',
      solution: 'Tư vấn kiểm kê khí nhà kính',
      technologies: sql.array(
        ['Nghị định 06/2022/NĐ-CP', 'Quyết định 13/2024/QĐ-TTg', 'Thông tư 38/2022/TT-BCT'],
        1009,
      ),
      customer_name: 'Công ty Cổ phần Thép Việt Ý',
      location: 'Tỉnh Hưng Yên',
      start_year: 2024,
      end_year: 2025,
      is_ongoing: false,
      image: '/images/projects/thep-viet-y/thep-viet-y-banner-hd.jpg',
      is_featured: true,
      published: true,
      ordering: 1,
      seo_title: 'Công ty CP Thép Việt Ý – Thẩm định Báo cáo Kiểm kê KNK | CIC',
      seo_description:
        'CIC đồng hành cùng Công ty CP Thép Việt Ý lập và bảo vệ thành công Báo cáo kiểm kê khí nhà kính cấp cơ sở năm 2024 tại Hưng Yên.',
      title_en: 'Viet Y Steel JSC – Facility-Level GHG Inventory Report & Appraisal',
      alias_en: 'viet-y-steel-ghg-inventory-2024',
      tagline_en:
        'CIC Net Zero Center partnered with Viet Y Steel JSC to complete the 2024 GHG inventory report ahead of March 31, 2025 and pass provincial appraisal.',
      summary_en:
        'Completed the 2024 facility-level GHG inventory report under Decree 06/2022/ND-CP and successfully defended it before the Hung Yen Appraisal Council.',
      content_en: vietYContentEn,
      sector_en: 'GHG Inventory',
      solution_en: 'GHG Inventory Consulting',
      location_en: 'Hung Yen Province',
      seo_title_en: 'Viet Y Steel JSC – GHG Inventory Appraisal | CIC',
      seo_description_en:
        'CIC supported Viet Y Steel JSC in completing and defending the 2024 facility-level GHG inventory report in Hung Yen Province.',
      updated_time: new Date(),
    };

    if (existingVietY) {
      await sql`UPDATE cic_projects SET ${sql(vietYFields)} WHERE id = ${existingVietY.id}`;
      console.log(`   Updated existing Thép Việt Ý project (#${existingVietY.id}).`);
    } else {
      const [inserted] = await sql`
        INSERT INTO cic_projects ${sql({ ...vietYFields, created_time: new Date() })} RETURNING id
      `;
      console.log(`   Inserted new Thép Việt Ý project (#${inserted.id}).`);
    }

    console.log('3) Updating 3 real BIM projects (#9, #10, #11) to layout_mode = "bim"...');
    const bimUpdates = [
      {
        alias: 'ung-dung-bim-3d-cho-benh-vien-tim-ha-noi-co-so-2',
        vi: BIM_HEART_HOSPITAL_VI,
        en: BIM_HEART_HOSPITAL_EN,
      },
      {
        alias: 'ung-dung-bim-cho-he-thong-thoat-nuoc-va-xu-ly-nuoc-thai-tp-son-la',
        vi: BIM_SON_LA_VI,
        en: BIM_SON_LA_EN,
      },
      {
        alias: 'ung-dung-bim-hoan-cong-cho-kcn-thuan-thanh-i-bac-ninh',
        vi: BIM_THUAN_THANH_VI,
        en: BIM_THUAN_THANH_EN,
      },
    ];

    for (const item of bimUpdates) {
      const res = await sql`
        UPDATE cic_projects
        SET layout_mode = 'bim',
            layout_config = ${JSON.stringify(item.vi)},
            layout_config_en = ${JSON.stringify(item.en)},
            updated_time = now()
        WHERE lower(btrim(alias)) = lower(btrim(${item.alias}))
        RETURNING id, alias
      `;
      if (res.length) {
        console.log(`   Updated #${res[0].id} ${res[0].alias} -> bim`);
      } else {
        console.log(`   WARNING: Not found alias=${item.alias}`);
      }
    }

    const summary = await sql`
      SELECT layout_mode, count(*)::int AS total
      FROM cic_projects
      GROUP BY layout_mode
      ORDER BY layout_mode
    `;
    console.log('4) Final cic_projects layout summary:', summary);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
