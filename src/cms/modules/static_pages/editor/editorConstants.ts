export const fieldLabels: Record<string, string> = {
  title: 'Tiêu đề', subtitle: 'Mô tả ngắn', description: 'Nội dung mô tả', badge: 'Nhãn nhỏ phía trên', eyebrow: 'Nhãn giới thiệu',
  phone: 'Số điện thoại', email: 'Email', videoUrl: 'Đường dẫn Video', mapUrl: 'Đường dẫn bản đồ Google Maps', imageId: 'Hình ảnh',
  backgroundImageId: 'Ảnh nền', primaryCtaId: 'Nút bấm chính', secondaryCtaId: 'Nút bấm phụ', ctaId: 'Nút bấm hành động', formId: 'Biểu mẫu đăng ký',
  submitLabel: 'Chữ trên nút gửi', successTitle: 'Tiêu đề thông báo gửi thành công', successMessage: 'Nội dung thông báo gửi thành công', lastUpdated: 'Ngày cập nhật',
  readingTime: 'Thời gian đọc', categoryTag: 'Nhãn danh mục', vision: 'Tầm nhìn', mission: 'Sứ mệnh', policyPageId: 'Trang chính sách',
  name: 'Tên', address: 'Địa chỉ', workingHours: 'Giờ làm việc', year: 'Năm', value: 'Con số / Giá trị', suffix: 'Ký hiệu đi kèm (ví dụ: +, %)', label: 'Tên chỉ số',
  items: 'Danh sách mục', footerNote: 'Ghi chú cuối khối', category: 'Nhóm / Phân loại', tags: 'Từ khóa nổi bật', link: 'Đường dẫn liên kết', logoVariant: 'Tỷ lệ hiển thị logo',
  text: 'Nội dung', richTextHtml: 'Nội dung chi tiết', downloadMediaId: 'Tài liệu Hồ sơ năng lực', mediaId: 'Hình ảnh / Tài liệu', targetId: 'Nội dung liên kết', slotKey: 'Vị trí hiển thị',
  logo: 'Logo', img: 'Hình ảnh', image: 'Hình ảnh', icon: 'Biểu tượng', mobileImageId: 'Ảnh trên điện thoại',
  syncWithHome: 'Đồng bộ từ Trang chủ',
  ctaLabel: 'Chữ trên nút bấm', ctaUrl: 'Đường dẫn khi bấm nút', primaryCtaLabel: 'Chữ trên nút chính', primaryCtaUrl: 'Đường dẫn nút chính',
  secondaryCtaLabel: 'Chữ trên nút phụ', secondaryCtaUrl: 'Đường dẫn nút phụ', paragraphs: 'Các đoạn văn giới thiệu',
};

export const imageKeys = new Set(['imageId', 'backgroundImageId', 'mobileImageId', 'image', 'logo', 'img', 'icon']);
export const readOnlyKeys = new Set(['key', 'targetId', 'categoryKeys']);
export const longTextKeys = new Set(['description', 'subtitle', 'text', 'vision', 'mission', 'address', 'workingHours']);

export const FORM_OPTIONS = [
  { value: 'form_home_consultation', label: 'Biểu mẫu tư vấn trang chủ' },
  { value: 'form_contact_request', label: 'Biểu mẫu tiếp nhận liên hệ' },
  { value: 'form_003', label: 'Biểu mẫu tải Hồ sơ năng lực CIC' },
  { value: 'form_004', label: 'Biểu mẫu khảo sát Đào tạo BIM' },
];

export const CTA_OPTIONS = [
  { value: 'cta_explore_products', label: 'Khám phá sản phẩm' },
  { value: 'cta_about_cic', label: 'Tìm hiểu về CIC' },
  { value: 'cta_contact', label: 'Liên hệ ngay' },
  { value: 'cta_tuvan_erp', label: 'Tư vấn giải pháp' },
  { value: 'cta_baogia_intellicad', label: 'Báo giá phần mềm' },
  { value: 'cta_download_profile', label: 'Tải Hồ sơ năng lực' },
  { value: 'cta_bim_consulting', label: 'Tư vấn giải pháp BIM' },
];

export const POLICY_PAGE_OPTIONS = [
  { value: 'page_privacy_vi', label: 'Chính sách bảo mật thông tin (/chinh-sach-bao-mat)' },
  { value: 'page_terms_vi', label: 'Điều khoản sử dụng dịch vụ (/dieu-khoan-su-dung)' },
  { value: 'page_iso_compliance', label: 'Tiêu chuẩn bảo mật ISO 27001' },
];

export const CATEGORY_TAG_OPTIONS = [
  { value: 'Trang nội dung', label: 'Trang nội dung' },
  { value: 'Chính sách pháp lý', label: 'Chính sách pháp lý' },
  { value: 'Điều khoản sử dụng', label: 'Điều khoản sử dụng' },
  { value: 'Giới thiệu doanh nghiệp', label: 'Giới thiệu doanh nghiệp' },
  { value: 'Dịch vụ công nghệ', label: 'Dịch vụ công nghệ' },
  { value: 'Tin tức & Sự kiện', label: 'Tin tức & Sự kiện' },
];

export const DOWNLOAD_MEDIA_OPTIONS = [
  { value: 'media_company_profile', label: 'Hồ sơ năng lực CIC (PDF Tiếng Việt)' },
  { value: 'media_company_profile_en', label: 'CIC Company Profile (PDF English)' },
  { value: 'media_bim_catalog', label: 'Catalogue Giải pháp BIM & Digital Twins' },
  { value: 'media_software_brochure', label: 'Brochure Phần mềm Kỹ thuật Bản quyền' },
];

export const SLOT_KEY_OPTIONS = [
  { value: 'primary', label: 'Ô chính (AI & Công nghệ thông minh)' },
  { value: 'secondary', label: 'Ô nổi bật (BIM & Digital Twins)' },
  { value: 'small_1', label: 'Ô nhỏ 1 (Phần mềm kỹ thuật bản quyền)' },
  { value: 'small_2', label: 'Ô nhỏ 2 (Thiết bị công nghệ)' },
  { value: 'small_3', label: 'Ô nhỏ 3 (Net Zero & Phát triển bền vững)' },
  { value: 'small_4', label: 'Ô nhỏ 4 (Tư vấn & Đào tạo)' },
  { value: 'full', label: 'Ô toàn chiều rộng (Giải pháp theo ngành)' },
];

export const LOGO_VARIANT_OPTIONS = [
  { value: 'wide', label: 'Logo ngang (enjiCAD, enjiBIM, enjiADC)' },
  { value: 'tall', label: 'Logo vuông / đứng (PMS-ABCD)' },
];
