# Kiến trúc First-Party Analytics nội bộ (CMS Dashboard)

> **Cập nhật:** 2026-12-02  
> **Phạm vi:** Đo lường lượt xem trang công khai & khách truy cập duy nhất cho Dashboard CMS (`WebsiteOperationsHero`) hoàn toàn bằng PostgreSQL nội bộ, **không phụ thuộc Google Analytics Data API**.  
> **Tách biệt vai trò với GA4:** GA4 / GTM / Meta Pixel vẫn giữ nguyên ở [`src/app/(public)/layout.tsx`](../src/app/(public)/layout.tsx) cho Marketing & SEO (nguồn từ khóa Google, kênh giới thiệu Zalo/Facebook, địa lý, thiết bị, chiến dịch quảng cáo). Hệ thống nội bộ chỉ phục vụ đo nhịp độ vận hành nội dung tức thì trong CMS mà không bị AdBlock chặn.

---

## 1. Kiến trúc dữ liệu PostgreSQL (2 bảng, bật RLS 100%)

Schema `cic_web` bổ sung 2 bảng tổng hợp gọn nhẹ nhằm **tách hoàn toàn số lượt xem theo trang khỏi số khách duy nhất toàn site**, đồng thời hỗ trợ cả biểu đồ theo khung giờ ("Hôm nay") lẫn theo ngày ("7 ngày / 30 ngày / Tháng này"):

### 1.1. `cic_web.cic_page_views_hourly`
Lưu lượt xem trang đã tổng hợp theo từng khung giờ UTC (tròn đầu giờ) và đường dẫn chuẩn hóa:

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `view_hour` | `timestamptz` | `PK (1)` | Mốc đầu giờ UTC (`date_trunc('hour', ...)`) |
| `path` | `text` | `PK (2)` | Đường dẫn public đã chuẩn hóa (không query/hash/trailing slash) |
| `locale` | `varchar(5)` | `PK (3)`, default `'vi'` | Ngôn ngữ giao diện (`'vi'` hoặc `'en'`) |
| `views` | `integer` | `NOT NULL DEFAULT 1` | Tổng số lượt xem hợp lệ trong giờ đó |

- Index: `idx_cic_page_views_hourly_hour (view_hour DESC)`.
- RLS: `ENABLE ROW LEVEL SECURITY` (chỉ server-side Postgres ghi/đọc, từ chối hoàn toàn `anon` / `authenticated` PostgREST).

### 1.2. `cic_web.cic_daily_visitors`
Lưu hash ẩn danh theo ngày Việt Nam (`UTC+7`) để đếm **Khách truy cập duy nhất toàn site** mà không bao giờ bị đếm trùng khi 1 khách xem nhiều trang trong cùng ngày:

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `view_date` | `date` | `PK (1)` | Ngày theo giờ Việt Nam (`Asia/Ho_Chi_Minh`) |
| `visitor_hash` | `varchar(32)` | `PK (2)` | 32 ký tự đầu `SHA-256(vnDate \| ip \| ua \| salt)` |
| `locale` | `varchar(5)` | `NOT NULL DEFAULT 'vi'` | Ngôn ngữ lần ghé đầu tiên trong ngày |
| `first_seen` | `timestamptz` | `NOT NULL DEFAULT now()` | Thời điểm ghi nhận đầu tiên trong ngày |

- Index: `idx_cic_daily_visitors_date (view_date DESC)`.
- RLS: `ENABLE ROW LEVEL SECURITY`.
- **Quyền riêng tư & Retention:** Không lưu IP thô, không dùng cookie theo dõi dài hạn; salt xoay theo ngày nên không theo dõi chéo ngày; dữ liệu hash cũ hơn **90 ngày** tự động dọn nền với xác suất thấp (~1% request).

---

## 2. 4 lớp bảo vệ chống số liệu ảo (Hardening)

| Rủi ro | Biện pháp đã triển khai | Module phụ trách |
|---|---|---|
| **1. Đếm trùng khách duy nhất khi xem nhiều trang** | Không lưu `unique_visitors` theo `path`. Tách sang `cic_daily_visitors(view_date, visitor_hash)` cấp toàn site; Dashboard dùng `COUNT(DISTINCT visitor_hash)`. | [`src/features/analytics/server/recordPageView.ts`](../src/features/analytics/server/recordPageView.ts) |
| **2. Không vẽ được biểu đồ theo giờ cho tab "Hôm nay"** | Bảng lưu theo mốc giờ `view_hour`. Khi lọc `Hôm nay`, truy vấn gộp theo khung 4 giờ Việt Nam (`AT TIME ZONE 'Asia/Ho_Chi_Minh'`); khi lọc `7d/30d/month`, gộp theo ngày Việt Nam. | [`src/features/dashboard/server/queries.ts`](../src/features/dashboard/server/queries.ts) |
| **3. Bot, AI crawler, link preview (Zalo/FB/Telegram) & spam F5** | 3 tầng lọc: (a) Client chỉ gửi `sendBeacon` khi `visibilityState === 'visible'` + ở lại trang `≥ 600ms` + không nằm trong `<iframe>`; (b) Server chặn bot/AI scraper/social preview UA + header `Sec-Purpose: prefetch` + kiểm tra `Origin` cùng domain; (c) Rate-limit IP (`60 req/phút`) + cooldown F5 cùng đường dẫn (`30s/IP/path`). | [`src/web/components/PageViewTracker.tsx`](../src/web/components/PageViewTracker.tsx), [`src/features/analytics/botFilter.ts`](../src/features/analytics/botFilter.ts), [`src/app/api/analytics/pageview/route.ts`](../src/app/api/analytics/pageview/route.ts) |
| **4. Rác đường dẫn 404, query string & URL dò lỗ hổng** | Cắt sạch `?utm_*`/`?fbclid=`/`#hash`, chuẩn hóa dấu `/`, chỉ cho phép danh sách route root công khai hợp lệ (từ chối `/cms`, `/api`, `/wp-*`, `/.env`, file tĩnh), và Client bỏ qua hoàn toàn trang 404 (`[data-cic-not-found="true"]` trên `NotFoundView`). | [`src/features/analytics/pathGuard.ts`](../src/features/analytics/pathGuard.ts), [`src/web/components/NotFoundView.tsx`](../src/web/components/NotFoundView.tsx) |

---

## 3. Luồng dữ liệu đầu cuối

1. Khách truy cập trang public (HTTP 200) → `<PageViewTracker />` (chỉ gắn trong `(public)/layout.tsx`, không chạy trong `/cms/*`) đợi tab hiển thị đủ `600ms` và kiểm tra không có `[data-cic-not-found="true"]`.
2. Gửi `POST /api/analytics/pageview` với body `{ "path": "/services/tu-van-bim" }` qua `navigator.sendBeacon` → nhận `204 No Content` (0ms chặn render).
3. Server chạy `isLikelyAutomatedTraffic()` → `normalizeTrackablePath()` → `recordPageView()`:
   - Upsert `cic_page_views_hourly` (`views = views + 1`).
   - Insert-ignore `cic_daily_visitors`.
   - Nếu là bài viết `/news/[slug]` (đã xuất bản & tới giờ đăng), tự động cộng `+1` vào `cic_news.hits`.
4. Dashboard CMS (`getDashboardOperationsMetrics`) đọc trực tiếp `cic_page_views_hourly` và `cic_daily_visitors` để hiển thị:
   - KPI **`Lượt xem trang`** theo kỳ đang chọn + `% tăng/giảm` so với kỳ trước.
   - Số **`Khách duy nhất`** trong kỳ và giữ riêng chú thích **`Tích lũy đọc tin`** (lịch sử `SUM(cic_news.hits)`).
   - Đường màu xanh lá trên biểu đồ `Xu Hướng Hoạt Động & Tương Tác` phản ánh đúng lượt xem trang thật theo giờ / ngày.
   - Nhấn trực tiếp vào thẻ **`Lượt xem trang`** sẽ mở ngăn kéo `TopPagesAnalyticsDrawer` hiển thị Top 12 đường dẫn công khai được xem nhiều nhất trong kỳ đang chọn (kèm tỷ trọng `%` và liên kết mở nhanh).
   - Chỉ số **`Chờ phản hồi`** trên Dashboard đọc đồng nhất từ `cic_customer_request_states` (cùng nguồn sự thật với `/cms/customer-requests?tab=new`) và tự đồng bộ cờ `published` khi cập nhật trạng thái xử lý.
