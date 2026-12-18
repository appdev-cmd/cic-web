export interface SectionAnchorOption {
  value: `#${string}`;
  label: string;
}

export interface SectionAnchorGroup {
  group: string;
  sections: SectionAnchorOption[];
}

export const SECTION_ANCHOR_IDS = {
  // Home sections
  homeHero: 'home-hero',
  homeIntro: 'home-intro',
  homeStats: 'home-stats',
  homeAwards: 'home-awards',
  homeEcosystem: 'home-ecosystem',
  homeDevelopedSoftware: 'home-developed-software',
  homeProjects: 'home-projects',
  homeEvents: 'home-events',
  homeNews: 'home-news',
  homePartners: 'home-partners',
  homeContact: 'contact',
  // About sections
  aboutOverview: 'about-overview',
  aboutTimeline: 'about-timeline',
  aboutStrategy: 'about-strategy',
  aboutOfferings: 'about-offerings',
  aboutStructure: 'about-structure',
  aboutCapacity: 'about-capacity',
  aboutExperience: 'about-experience',
  aboutPartners: 'about-partners',
  // Services sections
  servicesHero: 'services-hero',
  servicesList: 'danh-muc',
  servicesContact: 'services-contact',
  // Products sections
  productsGrid: 'products-grid',
  productCategories: 'product-categories',
  // Contact sections
  contactBranches: 'contact-branches',
  contactMap: 'contact-map',
} as const;

export const LEGACY_SECTION_ANCHOR_ALIASES: Record<string, string> = {
  'contact-form': SECTION_ANCHOR_IDS.homeContact,
  'services-list': SECTION_ANCHOR_IDS.servicesList,
  solutions: SECTION_ANCHOR_IDS.homeEcosystem,
  home: SECTION_ANCHOR_IDS.homeHero,
  about: SECTION_ANCHOR_IDS.homeIntro,
  projects: SECTION_ANCHOR_IDS.homeProjects,
  events: SECTION_ANCHOR_IDS.homeEvents,
};

export const PUBLIC_SECTION_ANCHOR_GROUPS: SectionAnchorGroup[] = [
  {
    group: 'Trang chủ (Home)',
    sections: [
      { value: `#${SECTION_ANCHOR_IDS.homeHero}`, label: '#home-hero — Hero Banner chính' },
      { value: `#${SECTION_ANCHOR_IDS.homeIntro}`, label: '#home-intro — Giới thiệu & Video doanh nghiệp' },
      { value: `#${SECTION_ANCHOR_IDS.homeStats}`, label: '#home-stats — Thống kê năng lực 35+ năm' },
      { value: `#${SECTION_ANCHOR_IDS.homeAwards}`, label: '#home-awards — Thành tựu & Giải thưởng' },
      { value: `#${SECTION_ANCHOR_IDS.homeEcosystem}`, label: '#home-ecosystem — Hệ sinh thái Sản phẩm & Dịch vụ' },
      { value: `#${SECTION_ANCHOR_IDS.homeDevelopedSoftware}`, label: '#home-developed-software — Phần mềm do CIC phát triển' },
      { value: `#${SECTION_ANCHOR_IDS.homeProjects}`, label: '#home-projects — Dự án tiêu biểu' },
      { value: `#${SECTION_ANCHOR_IDS.homeEvents}`, label: '#home-events — Sự kiện nổi bật' },
      { value: `#${SECTION_ANCHOR_IDS.homeNews}`, label: '#home-news — Tin tức & Góc nhìn' },
      { value: `#${SECTION_ANCHOR_IDS.homePartners}`, label: '#home-partners — Đối tác chiến lược' },
      { value: `#${SECTION_ANCHOR_IDS.homeContact}`, label: '#contact — Form gửi yêu cầu tư vấn' },
    ],
  },
  {
    group: 'Trang Giới thiệu (About)',
    sections: [
      { value: `#${SECTION_ANCHOR_IDS.aboutOverview}`, label: '#about-overview — Tổng quan doanh nghiệp' },
      { value: `#${SECTION_ANCHOR_IDS.aboutTimeline}`, label: '#about-timeline — Lịch sử & Tiến trình phát triển' },
      { value: `#${SECTION_ANCHOR_IDS.aboutStrategy}`, label: '#about-strategy — Tầm nhìn - Sứ mệnh - Giá trị cốt lõi' },
      { value: `#${SECTION_ANCHOR_IDS.aboutOfferings}`, label: '#about-offerings — Lĩnh vực kinh doanh & Dịch vụ' },
      { value: `#${SECTION_ANCHOR_IDS.aboutStructure}`, label: '#about-structure — Sơ đồ Cơ cấu tổ chức' },
      { value: `#${SECTION_ANCHOR_IDS.aboutCapacity}`, label: '#about-capacity — Năng lực doanh nghiệp' },
      { value: `#${SECTION_ANCHOR_IDS.aboutExperience}`, label: '#about-experience — Kinh nghiệm theo chuyên ngành' },
      { value: `#${SECTION_ANCHOR_IDS.aboutPartners}`, label: '#about-partners — Đối tác phần mềm & thiết bị' },
    ],
  },
  {
    group: 'Trang Dịch vụ (Services)',
    sections: [
      { value: `#${SECTION_ANCHOR_IDS.servicesHero}`, label: '#services-hero — Khối giới thiệu đầu trang Dịch vụ' },
      { value: `#${SECTION_ANCHOR_IDS.servicesList}`, label: '#danh-muc — Danh mục dịch vụ trọng tâm' },
      { value: `#${SECTION_ANCHOR_IDS.servicesContact}`, label: '#services-contact — Khối liên hệ tư vấn cuối trang' },
    ],
  },
  {
    group: 'Trang Sản phẩm (Products)',
    sections: [
      { value: `#${SECTION_ANCHOR_IDS.productsGrid}`, label: '#products-grid — Danh mục sản phẩm công nghệ' },
      { value: `#${SECTION_ANCHOR_IDS.productCategories}`, label: '#product-categories — Bộ lọc phân loại sản phẩm' },
    ],
  },
  {
    group: 'Trang Liên hệ (Contact)',
    sections: [
      { value: `#${SECTION_ANCHOR_IDS.contactBranches}`, label: '#contact-branches — Chi nhánh Hà Nội & TP.HCM' },
      { value: `#${SECTION_ANCHOR_IDS.contactMap}`, label: '#contact-map — Bản đồ Google Maps' },
    ],
  },
];

export function resolveSectionAnchorId(rawSectionId: string | null | undefined): string {
  const cleaned = String(rawSectionId ?? '').trim().replace(/^#/, '');
  if (!cleaned) return '';
  return LEGACY_SECTION_ANCHOR_ALIASES[cleaned] ?? cleaned;
}
