import type { SettingsGroupId } from '@/features/system-settings/domain/model';

export interface SettingsGroupMeta {
  id: SettingsGroupId;
  title: string;
  description: string;
}

export const SETTINGS_GROUPS: readonly SettingsGroupMeta[] = [
  {
    id: 'branding',
    title: 'Thương hiệu',
    description: 'Tên website, hậu tố tiêu đề, logo và favicon hiển thị trên toàn hệ thống.',
  },
  {
    id: 'seo',
    title: 'SEO mặc định',
    description: 'Tiêu đề, mô tả, từ khóa mặc định, ảnh chia sẻ mạng xã hội và tệp Robots.txt.',
  },
  {
    id: 'company',
    title: 'Doanh nghiệp & liên hệ',
    description: 'Tên pháp nhân, mã số thuế, hotline, email liên hệ và địa chỉ trụ sở chính.',
  },
  {
    id: 'footer_social',
    title: 'Chân trang & mạng xã hội',
    description: 'Bản quyền chân trang, liên kết mạng xã hội chính thức và chứng nhận Bộ Công Thương.',
  },
  {
    id: 'measurement',
    title: 'Đo lường & tiếp thị',
    description: 'Mã Google Analytics 4, Google Tag Manager, Google Ads, Meta Pixel và hỗ trợ từ xa.',
  },
] as const;

export const GROUP_LABEL_MAP: Record<SettingsGroupId, string> = {
  branding: 'Thương hiệu',
  seo: 'SEO mặc định',
  company: 'Doanh nghiệp & liên hệ',
  footer_social: 'Chân trang & mạng xã hội',
  measurement: 'Đo lường & tiếp thị',
};

export const TYPE_LABEL_MAP: Record<string, string> = {
  text: 'Văn bản',
  textarea: 'Đoạn văn',
  email: 'Email',
  phone: 'Số điện thoại',
  url: 'Đường dẫn URL',
  image: 'Hình ảnh',
  tracking_id: 'Mã định danh',
  html: 'Định dạng HTML',
};
