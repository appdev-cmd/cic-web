export const FEATURED_CONTENT_LIMITS = {
  news: 5,
  event: 4,
  project: 4,
  product: 6,
  service: 4,
} as const;

export type FeaturedContentType = keyof typeof FEATURED_CONTENT_LIMITS;

export const NEWS_SPOTLIGHT_SLOT_LABELS = [
  'Ô lớn đầu trang: Tin Tâm điểm (/news) + Top 1 Trang chủ + Hot News #1',
  'Cột phải: Nội dung Đáng chú ý #1 (/news) + Top 2 Trang chủ + Hot News #2',
  'Cột phải: Nội dung Đáng chú ý #2 (/news) + Top 3 Trang chủ + Hot News #3',
  'Cột phải: Nội dung Đáng chú ý #3 (/news) + Top 4 Trang chủ + Hot News #4',
  'Thanh chữ chạy đầu trang: Hot News #5',
];

export const EVENT_SPOTLIGHT_SLOT_LABELS = [
  'Vị trí #1: Sự kiện Tâm điểm đầu trang (/events) & Trang chủ',
  'Vị trí #2: Thẻ Sự kiện nổi bật #1 trên /events & Trang chủ',
  'Vị trí #3: Thẻ Sự kiện nổi bật #2 trên /events & Trang chủ',
  'Vị trí #4: Thẻ Sự kiện nổi bật #3 trên /events & Trang chủ',
];

export const PROJECT_SPOTLIGHT_SLOT_LABELS = [
  'Vị trí #1: Dự án Tiêu biểu lớn (Full Card) đầu khối Dự án Trang chủ & /projects',
  'Vị trí #2: Thẻ Dự án Tiêu biểu #2 ngoài Trang chủ & /projects',
  'Vị trí #3: Thẻ Dự án Tiêu biểu #3 ngoài Trang chủ & /projects',
  'Vị trí #4: Thẻ Dự án Tiêu biểu #4 ngoài Trang chủ & /projects',
];

export const PRODUCT_SPOTLIGHT_SLOT_LABELS = [
  'Vị trí #1: Sản phẩm Nổi bật ưu tiên cao nhất (#1) trên /products',
  'Vị trí #2: Sản phẩm Nổi bật ưu tiên #2 trên /products',
  'Vị trí #3: Sản phẩm Nổi bật ưu tiên #3 trên /products',
  'Vị trí #4: Sản phẩm Nổi bật ưu tiên #4 trên /products',
  'Vị trí #5: Sản phẩm Nổi bật ưu tiên #5 trên /products',
  'Vị trí #6: Sản phẩm Nổi bật ưu tiên #6 trên /products',
];

export const SERVICE_SPOTLIGHT_SLOT_LABELS = [
  'Vị trí #1: Dịch vụ Trọng tâm ưu tiên #1 trên /services',
  'Vị trí #2: Dịch vụ Trọng tâm ưu tiên #2 trên /services',
  'Vị trí #3: Dịch vụ Trọng tâm ưu tiên #3 trên /services',
  'Vị trí #4: Dịch vụ Trọng tâm ưu tiên #4 trên /services',
];
