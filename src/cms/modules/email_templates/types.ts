export type EmailWorkspace = 'vi' | 'en';
export type EmailAudience = 'customer' | 'internal';
export type EmailTemplateStatus = 'draft' | 'active';
export type EmailEvent =
  | 'product_contact'
  | 'product_download'
  | 'product_purchase'
  | 'product_quote'
  | 'product_hardlock'
  | 'auth_activate'
  | 'auth_forgot_password'
  | 'order_confirmation'
  | 'order_payment_success';

export interface EmailTemplate {
  id: string;
  workspace: EmailWorkspace;
  name: string;
  event: EmailEvent | string;
  audience: EmailAudience;
  subject: string;
  content: string;
  status: EmailTemplateStatus;
  version: number;
  updatedAt: string;
  isSystem?: boolean;
}

export const EMAIL_EVENTS: Array<{ value: EmailEvent | string; label: string; labelEn: string }> = [
  { value: 'product_contact', label: 'Liên hệ sản phẩm', labelEn: 'Product enquiry' },
  { value: 'product_download', label: 'Tải tài liệu', labelEn: 'Document download' },
  { value: 'product_purchase', label: 'Đăng ký mua', labelEn: 'Purchase request' },
  { value: 'product_quote', label: 'Yêu cầu báo giá', labelEn: 'Quotation request' },
  { value: 'product_hardlock', label: 'Yêu cầu khóa cứng', labelEn: 'Hardware lock request' },
  { value: 'auth_activate', label: 'Kích hoạt tài khoản', labelEn: 'Account activation' },
  { value: 'auth_forgot_password', label: 'Quên mật khẩu / OTP', labelEn: 'Password reset / OTP' },
  { value: 'order_confirmation', label: 'Xác nhận đơn hàng', labelEn: 'Order confirmation' },
  { value: 'order_payment_success', label: 'Thanh toán thành công', labelEn: 'Payment success' },
];

export const TEMPLATE_STATUSES: Record<EmailTemplateStatus, { label: string; className: string }> = {
  draft: { label: 'Bản nháp', className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  active: { label: 'Đã xuất bản', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
};

export const VARIABLE_GROUPS = [
  { label: 'Thương hiệu', tokens: ['{{brand.name}}', '{{brand.website_url}}', '{{brand.support_email}}', '{{brand.support_phone}}'] },
  { label: 'Yêu cầu', tokens: ['{{request.reference}}', '{{request.type_name}}', '{{request.received_at}}'] },
  { label: 'Khách hàng', tokens: ['{{customer.full_name}}', '{{customer.company_name}}'] },
  { label: 'Sản phẩm', tokens: ['{{product.name}}', '{{product.public_url}}'] },
  { label: 'Tài khoản', tokens: ['{{auth.activation_url}}', '{{auth.otp_code}}', '{{auth.reset_password_url}}', '{{auth.username}}', '{{auth.password}}', '{{auth.role_name}}', '{{auth.login_url}}'] },
  { label: 'Đơn hàng', tokens: ['{{order.code}}', '{{order.total_amount}}', '{{order.payment_method}}', '{{order.items_table}}'] },
];

export const INTERNAL_VARIABLES = ['{{customer.email}}', '{{customer.phone}}', '{{request.message}}', '{{cms.request_url}}'];
export const DOWNLOAD_VARIABLES = ['{{document.name}}', '{{document.download_url}}', '{{document.expires_at}}', '{{document.download_instruction}}'];

export const VARIABLE_LABELS: Record<string, string> = {
  '{{brand.name}}': 'Tên công ty / thương hiệu',
  '{{brand.website_url}}': 'Website công ty',
  '{{brand.support_email}}': 'Email hỗ trợ',
  '{{brand.support_phone}}': 'Hotline hỗ trợ',
  '{{request.reference}}': 'Mã yêu cầu',
  '{{request.type_name}}': 'Loại yêu cầu',
  '{{request.received_at}}': 'Thời gian tiếp nhận',
  '{{request.message}}': 'Nội dung lời nhắn',
  '{{customer.full_name}}': 'Họ tên khách hàng',
  '{{customer.company_name}}': 'Công ty khách hàng',
  '{{customer.email}}': 'Email khách hàng',
  '{{customer.phone}}': 'Số điện thoại khách',
  '{{product.name}}': 'Tên sản phẩm',
  '{{product.public_url}}': 'Đường dẫn sản phẩm',
  '{{document.name}}': 'Tên tài liệu',
  '{{document.download_url}}': 'Link tải tài liệu',
  '{{document.expires_at}}': 'Hạn tải tài liệu',
  '{{document.download_instruction}}': 'Hướng dẫn tải tài liệu',
  '{{cms.request_url}}': 'Link xử lý trong CMS',
  '{{auth.activation_url}}': 'Link kích hoạt tài khoản',
  '{{auth.otp_code}}': 'Mã xác thực OTP',
  '{{auth.reset_password_url}}': 'Link đặt lại mật khẩu',
  '{{auth.username}}': 'Tên đăng nhập',
  '{{auth.password}}': 'Mật khẩu',
  '{{auth.role_name}}': 'Vai trò tài khoản',
  '{{auth.login_url}}': 'Link đăng nhập',
  '{{order.code}}': 'Mã đơn hàng',
  '{{order.total_amount}}': 'Tổng giá trị đơn hàng',
  '{{order.payment_method}}': 'Phương thức thanh toán',
  '{{order.items_table}}': 'Bảng sản phẩm đơn hàng',
};

export const SAMPLE_VALUES: Record<string, string> = {
  '{{brand.name}}': 'CIC Technology & Consultancy',
  '{{brand.website_url}}': 'https://www.cic.com.vn',
  '{{brand.support_email}}': 'support@cic.com.vn',
  '{{brand.support_phone}}': '024 3974 1436',
  '{{request.reference}}': 'YC-2026-000123',
  '{{request.type_name}}': 'Yêu cầu báo giá',
  '{{request.received_at}}': '14:30, 05/08/2026',
  '{{request.message}}': 'Tôi cần tư vấn gói phù hợp.',
  '{{customer.full_name}}': 'Nguyễn Văn An',
  '{{customer.company_name}}': 'Công ty CP Xây dựng ABC',
  '{{customer.email}}': 'an.nguyen@example.vn',
  '{{customer.phone}}': '0912 345 678',
  '{{product.name}}': 'Phần mềm EnjiCAD',
  '{{product.public_url}}': 'https://www.cic.com.vn/san-pham/enjicad',
  '{{document.name}}': 'Tài liệu giới thiệu sản phẩm',
  '{{document.download_url}}': 'https://www.cic.com.vn/download/tai-lieu.pdf',
  '{{document.expires_at}}': '23:59, 07/08/2026',
  '{{document.download_instruction}}': 'Nhấn liên kết để tải tài liệu.',
  '{{cms.request_url}}': 'https://cms.cic.com.vn/requests/YC-2026-000123',
  '{{auth.activation_url}}': 'https://www.cic.com.vn/auth/activate?token=sample_token',
  '{{auth.otp_code}}': '849201',
  '{{auth.reset_password_url}}': 'https://www.cic.com.vn/auth/reset-password?token=sample_token',
  '{{auth.username}}': 'nguyen.an',
  '{{auth.password}}': 'P@ssw0rd2026',
  '{{auth.role_name}}': 'Quản trị viên',
  '{{auth.login_url}}': 'https://cms.cic.com.vn/cms/login',
  '{{order.code}}': 'DH2026-0089',
  '{{order.total_amount}}': '15.500.000 đ',
  '{{order.payment_method}}': 'Chuyển khoản ngân hàng / VNPay',
  '{{order.items_table}}': 'Phần mềm EnjiCAD Pro (Số lượng: 1) - 15.500.000 đ',
};

export const SAMPLE_VALUES_EN: Record<string, string> = {
  '{{brand.name}}': 'CIC Technology & Consultancy',
  '{{brand.website_url}}': 'https://www.cic.com.vn/en',
  '{{brand.support_email}}': 'support@cic.com.vn',
  '{{brand.support_phone}}': '+84 24 3974 1436',
  '{{request.reference}}': 'REQ-2026-000123',
  '{{request.type_name}}': 'Quotation request',
  '{{request.received_at}}': '14:30, 05 Aug 2026',
  '{{request.message}}': 'We would like a consultation on the enterprise package.',
  '{{customer.full_name}}': 'John Nguyen',
  '{{customer.company_name}}': 'ABC Construction JSC',
  '{{customer.email}}': 'john.nguyen@example.com',
  '{{customer.phone}}': '+84 912 345 678',
  '{{product.name}}': 'EnjiCAD Software',
  '{{product.public_url}}': 'https://www.cic.com.vn/en/products/enjicad',
  '{{document.name}}': 'Product Brochure & Technical Overview',
  '{{document.download_url}}': 'https://www.cic.com.vn/download/product-brochure.pdf',
  '{{document.expires_at}}': '23:59, 07 Aug 2026',
  '{{document.download_instruction}}': 'Click the link above to download your document.',
  '{{cms.request_url}}': 'https://cms.cic.com.vn/requests/REQ-2026-000123',
  '{{auth.activation_url}}': 'https://www.cic.com.vn/en/auth/activate?token=sample_token',
  '{{auth.otp_code}}': '849201',
  '{{auth.reset_password_url}}': 'https://www.cic.com.vn/en/auth/reset-password?token=sample_token',
  '{{auth.username}}': 'john.nguyen',
  '{{auth.password}}': 'P@ssw0rd2026',
  '{{auth.role_name}}': 'Administrator',
  '{{auth.login_url}}': 'https://cms.cic.com.vn/cms/login',
  '{{order.code}}': 'ORD2026-0089',
  '{{order.total_amount}}': '15,500,000 VND',
  '{{order.payment_method}}': 'Bank transfer / VNPay',
  '{{order.items_table}}': 'EnjiCAD Pro License (Qty: 1) - 15,500,000 VND',
};

export function renderEmailSample(value: string, workspace: EmailWorkspace = 'vi'): string {
  const sampleMap = workspace === 'en' ? SAMPLE_VALUES_EN : SAMPLE_VALUES;
  return Object.entries(sampleMap).reduce(
    (text, [token, sample]) => text.split(token).join(sample),
    value
  );
}
