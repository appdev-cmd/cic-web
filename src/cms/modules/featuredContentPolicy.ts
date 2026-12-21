export const FEATURED_CONTENT_LIMITS = {
  news: 6,
  event: 4,
  project: 4,
  product: 6,
  service: 4,
} as const;

export type FeaturedContentType = keyof typeof FEATURED_CONTENT_LIMITS;

export const NEWS_SPOTLIGHT_SLOT_LABELS = [
  'Tin Tâm điểm đầu trang /news (Tất cả & chuyên mục của bài) + Trang chủ Slide 1 (#1) + Hot News #1',
  'Tin Tâm điểm khi lọc đúng chuyên mục + Trang chủ Slide 1 (#2) + Hot News #2',
  'Tin Tâm điểm khi lọc đúng chuyên mục + Trang chủ Slide 1 (#3) + Hot News #3',
  'Tin Tâm điểm khi lọc đúng chuyên mục + Trang chủ Slide 2 (#4) + Hot News #4',
  'Tin Tâm điểm khi lọc đúng chuyên mục + Trang chủ Slide 2 (#5) + Hot News #5',
  'Tin Tâm điểm khi lọc đúng chuyên mục + Trang chủ Slide 2 (#6) + Hot News #6',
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
  'Vị trí #1: Thẻ nổi bật lớn (trái) đầu hàng Bento trên /services',
  'Vị trí #2: Thẻ nổi bật lớn (phải) đầu hàng Bento trên /services',
  'Vị trí #3: Thẻ tiêu chuẩn ưu tiên #1 (hàng 2) trên /services',
  'Vị trí #4: Thẻ tiêu chuẩn ưu tiên #2 (hàng 2) trên /services',
];
