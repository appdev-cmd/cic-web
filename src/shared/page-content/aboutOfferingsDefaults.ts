export type AboutOfferingIconKey =
  | 'bim'
  | 'shield'
  | 'cpu'
  | 'building'
  | 'box'
  | 'lightbulb'
  | 'leaf'
  | 'compass';

export interface AboutOfferingItem {
  title: string;
  desc: string;
  icon?: AboutOfferingIconKey;
  imageId?: string;
}

export const ABOUT_OFFERING_DEFAULT_IMAGES: readonly string[] = [
  '/images/about/offerings/software-development.webp',
  '/images/about/offerings/software-distribution.jpg',
  '/images/about/offerings/tech-equipment.webp',
  '/images/about/offerings/construction-consulting.webp',
  '/images/about/offerings/bim-digital-twins.webp',
  '/images/about/offerings/ai-smart-tech.webp',
  '/images/about/offerings/sustainable-development.webp',
  '/images/about/offerings/digital-transformation.webp',
];

export const ABOUT_OFFERING_ICON_ORDER: readonly AboutOfferingIconKey[] = [
  'bim',
  'shield',
  'cpu',
  'building',
  'box',
  'lightbulb',
  'leaf',
  'compass',
];

export const ABOUT_OFFERING_ICON_OPTIONS: readonly {
  value: AboutOfferingIconKey;
  label: string;
}[] = [
  { value: 'bim', label: 'BIM / Phần mềm' },
  { value: 'shield', label: 'Bản quyền / Bảo chứng' },
  { value: 'cpu', label: 'Thiết bị / Vi xử lý' },
  { value: 'building', label: 'Tư vấn Xây dựng' },
  { value: 'box', label: 'Khối 3D / Digital Twins' },
  { value: 'lightbulb', label: 'AI / Sáng tạo số' },
  { value: 'leaf', label: 'Phát triển bền vững' },
  { value: 'compass', label: 'Chuyển đổi số / Lộ trình' },
];

export const DEFAULT_ABOUT_OFFERINGS_VI: readonly AboutOfferingItem[] = [
  {
    title: 'Phát triển phần mềm xây dựng',
    desc: 'Phát triển các phần mềm chuyên ngành xây dựng, quản lý, quy hoạch làm nên thương hiệu CIC (KPW, Escon, RDW, VinaSAS…) và enjiCAD – phần mềm vẽ kỹ thuật chất lượng cao, giá cạnh tranh hơn nhiều so với CAD ngoại nhập.',
    icon: 'bim',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[0],
  },
  {
    title: 'Phân phối phần mềm nhập khẩu chính hãng',
    desc: 'Phân phối phần mềm bản quyền từ các hãng công nghệ hàng đầu thế giới như Microsoft, Autodesk, CSI, Cubicost, ANSYS, Bentley, DHI, Hexagon, DNV GL, Prokon, Risa…',
    icon: 'shield',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[1],
  },
  {
    title: 'Thiết bị công nghệ',
    desc: 'Phân phối các thiết bị công nghệ hàm lượng khoa học cao từ những hãng uy tín thế giới như Piletest, Tecknotrove, ZXLidars, A.P. van den Berg, AQ System, Sewer Robotics, Radiodetection, Pearpoint, DJI…',
    icon: 'cpu',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[2],
  },
  {
    title: 'Tư vấn Xây dựng',
    desc: 'Tư vấn thiết kế, thẩm tra, giám sát, quản lý dự án công trình xây dựng, đảm bảo chất lượng và an toàn.',
    icon: 'building',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[3],
  },
  {
    title: 'BIM & Digital Twins',
    desc: 'Đồng hành chuyển đổi số, triển khai BIM chuyên sâu, xây dựng bản sao số (Digital Twins) cho công trình.',
    icon: 'box',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[4],
  },
  {
    title: 'AI & Công nghệ thông minh',
    desc: 'Cung cấp và tư vấn ứng dụng các giải pháp công nghệ thông minh, AI, Big Data, IoT vào quản lý vận hành.',
    icon: 'lightbulb',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[5],
  },
  {
    title: 'Giải pháp phát triển bền vững',
    desc: 'Tư vấn phát triển bền vững, Net Zero, EPD, ESG cho các doanh nghiệp xây dựng hướng tới tương lai xanh.',
    icon: 'leaf',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[6],
  },
  {
    title: 'Tư vấn chuyển đổi số doanh nghiệp',
    desc: 'Cung cấp dịch vụ tư vấn chuyển đổi số toàn diện, đồng hành cùng doanh nghiệp từ xây dựng lộ trình, lựa chọn và triển khai các giải pháp công nghệ phù hợp đến đào tạo, chuyển giao công nghệ, giúp tối ưu quy trình quản lý, nâng cao năng suất và năng lực cạnh tranh.',
    icon: 'compass',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[7],
  },
];

export const DEFAULT_ABOUT_OFFERINGS_EN: readonly AboutOfferingItem[] = [
  {
    title: 'Construction Software Development',
    desc: 'Developing specialized structural, planning, and cost software (KPW, Escon, RDW, VinaSAS…) and enjiCAD.',
    icon: 'bim',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[0],
  },
  {
    title: 'Official Global Software Distribution',
    desc: 'Authorized partner for Autodesk, Bentley, CSI, Cubicost, ANSYS, DHI, Hexagon, Prokon, Risa…',
    icon: 'shield',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[1],
  },
  {
    title: 'High-Tech Engineering Equipment',
    desc: 'Distributing precision testing and surveying systems from Piletest, Instantel, Radiodetection, DJI…',
    icon: 'cpu',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[2],
  },
  {
    title: 'Construction Consulting',
    desc: 'Design consulting, structural verification, supervision, and construction project management.',
    icon: 'building',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[3],
  },
  {
    title: 'BIM & Digital Twins',
    desc: 'Comprehensive BIM roadmap consulting, CDE deployment, and Digital Twin modeling.',
    icon: 'box',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[4],
  },
  {
    title: 'Smart Technology Solutions',
    desc: 'AI, Big Data, and IoT solutions for smart infrastructure and facility management.',
    icon: 'lightbulb',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[5],
  },
  {
    title: 'Sustainable Development & Net Zero',
    desc: 'GHG inventory, LCA, EPD, CBAM, and ESG consulting towards green construction.',
    icon: 'leaf',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[6],
  },
  {
    title: 'Enterprise Digital Transformation Consulting',
    desc: 'Providing comprehensive digital transformation consulting, partnering with enterprises from roadmap planning, technology selection and deployment to training and technology transfer—optimizing management processes, boosting productivity, and strengthening competitiveness.',
    icon: 'compass',
    imageId: ABOUT_OFFERING_DEFAULT_IMAGES[7],
  },
];

export function getDefaultAboutOfferings(locale: 'vi' | 'en'): AboutOfferingItem[] {
  const source = locale === 'en' ? DEFAULT_ABOUT_OFFERINGS_EN : DEFAULT_ABOUT_OFFERINGS_VI;
  return source.map((item) => ({ ...item }));
}
