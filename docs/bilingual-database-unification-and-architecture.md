# Kiến trúc Hợp nhất Cơ sở dữ liệu Song ngữ (VI/EN) & Quy chuẩn Kỹ thuật

> **Phiên bản Schema**: PostgreSQL Đợt 12 — **66 bảng thực chạy (`0` bảng `*_en`)**  
> **Tài liệu tra cứu trực quan**: [`db_migrate/database.html`](../db_migrate/database.html)  
> **Schema DDL chuẩn**: [`db_migrate/cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql`](../db_migrate/cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql)

---

## 1. Tổng quan Kiến trúc Hợp nhất VI/EN (88 bảng → 66 bảng)

Hệ thống đã chuyển đổi hoàn toàn từ mô hình nhân đôi bảng theo ngôn ngữ (`cic_X` + `cic_X_en` của CMS PHP cũ) sang **kiến trúc thực thể hợp nhất (Single-Table Entity + Selective `*_en` Translation Columns)**:

- **Tổng số bảng PostgreSQL thực chạy**: **66 bảng** (100% bật Row-Level Security `RLS`, `0` quyền `anon`) — bao gồm 64 bảng lõi (đã loại bỏ bảng legacy `cic_config_enjicad` không còn sử dụng ngày 2026-12-03) và 2 bảng First-Party Analytics (`cic_page_views_hourly`, `cic_daily_visitors`).
- **Số bảng `*_en` còn lại**: **`0` bảng** (đã gộp toàn bộ 23 cặp bảng VI/EN = 46 bảng về 23 bảng gốc duy nhất).
- **Nguyên tắc cốt lõi**:
  1. **Một thực thể = Một dòng duy nhất (`1 row = 1 entity`)**: Các trường cấu hình, khóa ngoại, ảnh, tệp đính kèm, trạng thái xuất bản (`published`), thứ tự (`ordering`), thời gian (`created_time`, `updated_time`) được dùng chung duy nhất 1 lần.
  2. **Chỉ thêm cột `*_en` cho các trường văn bản thực sự cần dịch**: Tuyệt đối không nhân đôi các cột kỹ thuật, số liệu, hình ảnh hay cờ trạng thái.
  3. **Tái sử dụng bảng quan hệ N-N và bảng ảnh**: Vì ID thực thể giữa Tiếng Việt và Tiếng Anh đã hợp nhất 1-1, toàn bộ 7 bảng liên kết N-N và thư viện ảnh dùng chung cho cả 2 ngôn ngữ.

---

## 2. Danh mục Chi tiết 23 Cặp Bảng đã Hợp nhất

### 2.1. Nhóm 15 Bảng Thực thể có Cột dịch `*_en`

| STT | Bảng chuẩn duy nhất | Bảng cũ đã loại bỏ | Các cột dịch `*_en` được bổ sung (chỉ trường văn bản cần dịch) |
|---:|---|---|---|
| 1 | `cic_products` | `cic_products_en` | `name_en`, `alias_en`, `summary_en`, `description_en`, `feature_details_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (8 cột) |
| 2 | `cic_products_categories` | `cic_products_categories_en` | `name_en`, `alias_en`, `description_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (6 cột) |
| 3 | `cic_news_categories` | `cic_news_categories_en` | `name_en`, `alias_en`, `summary_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (6 cột) |
| 4 | `cic_products_types` | `cic_products_types_en` | `name_en`, `alias_en`, `description_en` (3 cột) |
| 5 | `cic_application` | `cic_application_en` | `name_en`, `alias_en`, `description_en` (3 cột) |
| 6 | `cic_manufactories` | `cic_manufactories_en` | `name_en`, `alias_en`, `description_en` (3 cột) |
| 7 | `cic_menus_groups` | `cic_menus_groups_en` | `group_name_en` (1 cột) |
| 8 | `cic_menus_items` | `cic_menus_items_en` | `name_en`, `link_en` (2 cột) |
| 9 | `cic_config` | `cic_config_en` | `title_en`, `value_en` (2 cột) |
| 10 | `cic_config_modules` | `cic_config_modules_en` | `title_en`, `value_seo_title_en`, `value_seo_keyword_en`, `value_seo_description_en` (4 cột) |
| 11 | `cic_business` | `cic_business_en` | `name_en` (1 cột) |
| 12 | `cic_services` | `cic_services_en` | `title_en`, `alias_en`, `summary_en`, `content_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (7 cột) |
| 13 | `cic_projects` | `cic_projects_en` | `title_en`, `alias_en`, `tagline_en`, `summary_en`, `content_en`, `sector_en`, `solution_en`, `location_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (11 cột) |
| 14 | `cic_news` | `cic_news_en` | `title_en`, `alias_en`, `summary_en`, `content_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (7 cột) |
| 15 | `cic_event` | `cic_event_en` | `title_en`, `alias_en`, `chu_de_en`, `place_en`, `summary_en`, `content_en`, `seo_title_en`, `seo_keyword_en`, `seo_description_en` (9 cột) |

### 2.2. Nhóm 7 Bảng Quan hệ N-N & Thư viện Ảnh Dùng chung (0 cột `*_en`)

| STT | Bảng chuẩn dùng chung | Bảng cũ đã loại bỏ | Cơ chế vận hành |
|---:|---|---|---|
| 16 | `cic_products_images` | `cic_products_images_en` | Dùng chung danh sách ảnh gallery theo `record_id = cic_products.id` (đã deduplicate). |
| 17 | `cic_products_categories_rel` | `cic_products_categories_rel_en` | Dùng chung quan hệ Sản phẩm ↔ Danh mục. |
| 18 | `cic_products_applications_rel` | `cic_products_applications_rel_en` | Dùng chung quan hệ Sản phẩm ↔ Lĩnh vực ứng dụng. |
| 19 | `cic_products_related_rel` | `cic_products_related_rel_en` | Dùng chung quan hệ Sản phẩm ↔ Sản phẩm liên quan. |
| 20 | `cic_services_products_rel` | `cic_services_products_rel_en` | Dùng chung quan hệ Dịch vụ ↔ Sản phẩm. |
| 21 | `cic_projects_products_rel` | `cic_projects_products_rel_en` | Dùng chung quan hệ Dự án ↔ Sản phẩm. |
| 22 | `cic_projects_services_rel` | `cic_projects_services_rel_en` | Dùng chung quan hệ Dự án ↔ Dịch vụ. |

### 2.3. Bảng Liên hệ Khách hàng (`cic_contact`)

| STT | Bảng chuẩn duy nhất | Bảng cũ đã loại bỏ | Cơ chế vận hành |
|---:|---|---|---|
| 23 | `cic_contact` | `cic_contact_en` | Bổ sung cột `locale varchar(10) NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi','en'))` để phân biệt nguồn gửi liên hệ. |

---

## 3. Giao diện Dịch Song ngữ Chia Tab trên CMS (Chuẩn `robot-web`) & Dịch Tự động AI

Vì hệ thống quản trị CMS chỉ dành cho đội ngũ vận hành người Việt sử dụng, giao diện Admin Shell (`CmsHeader`, `CmsSidebar`, `CmsDashboard`) được cố định **100% bằng Tiếng Việt** (đã loại bỏ nút chuyển ngôn ngữ toàn cục `[ VI | EN ]` trên thanh Header để tránh đổi ngôn ngữ menu/nút hệ thống).

Thay vào đó, toàn bộ việc biên tập nội dung song ngữ được chia thành **2 Tab trực quan** `[ 🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN) ]` giống hệt kiến trúc của dự án `D:\Workspace\robot-web` thông qua component **`<BilingualTranslationPanel>`** và **`<CmsLocaleDataTabs>`** ([`src/cms/components/BilingualTranslationPanel.tsx`](../src/cms/components/BilingualTranslationPanel.tsx)):

1. **Chia 2 Tab `[ 🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN) ]` ngay đầu biểu mẫu**:
   - **Tab `🇻🇳 Tiếng Việt (Gốc)`**: Chỉ hiển thị các khu vực nhập liệu Tiếng Việt gốc (Thông tin định danh, Phân loại, Nội dung chi tiết, Tài liệu, SEO Tiếng Việt).
   - **Tab `🇬🇧 Tiếng Anh (EN)`**: Chỉ hiển thị khu vực bản dịch Tiếng Anh (`*_en`) và SEO Tiếng Anh (`seo_*_en`), kèm khung đối chiếu tiêu đề/tóm tắt Tiếng Việt gốc (`Đối chiếu bản gốc Tiếng Việt: ...`, `VI gốc: ...`) và huy hiệu phần trăm hoàn thiện (`Hoàn thiện X%`).
   - Đã tích hợp đồng bộ trên 5 module nội dung chính:
     - Sản phẩm: [`src/cms/modules/products/ProductsFormView.tsx`](../src/cms/modules/products/ProductsFormView.tsx)
     - Tin tức: [`src/cms/modules/news/NewsFormView.tsx`](../src/cms/modules/news/NewsFormView.tsx)
     - Sự kiện: [`src/cms/modules/events/EventsFormView.tsx`](../src/cms/modules/events/EventsFormView.tsx)
     - Dịch vụ: [`src/cms/modules/services/ServiceFormView.tsx`](../src/cms/modules/services/ServiceFormView.tsx)
     - Dự án: [`src/cms/modules/projects/ProjectFormView.tsx`](../src/cms/modules/projects/ProjectFormView.tsx)
   - Các module danh mục & cấu hình (`product-categories`, `product-brands`, `product-applications`, `product-types`, `sales-owners`, `news-categories`, `menu`, `function-seo`) tích hợp thanh tab **`<CmsLocaleDataTabs>`** `[ 🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN) ]` ngay tại màn hình module để chuyển đổi dữ liệu đọc/ghi vào các cột `*_en` mà vẫn giữ giao diện CMS 100% Tiếng Việt.

2. **Nút `"✦ Dịch tự động từ Tiếng Việt"` (1-Click AI Translation)**:
   - Nằm ngay trên thanh công cụ của Tab `🇬🇧 Tiếng Anh (EN)`, gọi Server Action `translateFieldsAction` ([`src/features/ai/server/actions.ts`](../src/features/ai/server/actions.ts)).
   - Tự động dịch toàn bộ trường văn bản Tiếng Việt sang Tiếng Anh (bảo toàn cấu trúc thẻ HTML cho các trường Rich Text như `description_en`, `feature_details_en`, `content_en`).
   - Tự động sinh slug Tiếng Anh chuẩn SEO (`alias_en`) từ tiêu đề/tên Tiếng Anh vừa dịch.

---

## 4. Quy tắc Hiển thị Đa ngôn ngữ trên Giao diện Công khai (`/en`)

1. **Chuỗi giao diện hệ thống (Badges, Tiêu đề mục, Nút bấm, Bộ lọc, Footer)**:
   - Sử dụng dictionary tĩnh thông qua hook `useI18n()` ([`src/shared/i18n.tsx`](../src/shared/i18n.tsx)).
   - **Không tạo bảng database riêng** cho các nhãn nút/badge cố định của giao diện để đảm bảo tốc độ render tức thì (0ms DB overhead) và đồng bộ type-safe.
   - Tuyệt đối không hardcode chuỗi Tiếng Việt trong JSX của các component dùng chung giữa `/` và `/en` (như `ProductFilterSidebar`, `ProductCard`, `HomeHeroSection`, `HomeIntroSection`, `HomeProjectsSection`, `HomeEventsSection`, `HomeNewsSection`, `HomeContactSection`, `Footer`).

2. **Truy vấn dữ liệu thực thể trên `/en`**:
   - Với danh mục, sản phẩm, dịch vụ, dự án, cấu hình: dùng `COALESCE(NULLIF(btrim(col_en), ''), col)` và ưu tiên sắp xếp các bản ghi đã có bản dịch Tiếng Anh lên đầu (`ORDER BY CASE WHEN NULLIF(btrim(name_en), '') IS NOT NULL THEN 0 ELSE 1 END`).
   - Với tin tức (`cic_news`) và sự kiện trang chủ (`cic_event`): trên `/en`, chỉ hiển thị các bài viết/sự kiện đã có bản dịch Tiếng Anh thật (`AND NULLIF(btrim(title_en), '') IS NOT NULL`).

---

## 5. Quy chuẩn Hiệu năng Localhost, Kết nối PostgreSQL & Clean Code

Để tránh hiện tượng nghẽn kết nối hoặc treo `next dev` trên `localhost:3000`:

1. **Cấu hình Pool kết nối PostgreSQL / Supabase (`src/server/db/postgres.ts`)**:
   - Mặc định dùng **Session Mode** (`port 5432`, `prepare: true`, `max: 5`) cho môi trường Node/VPS để `postgres.js` hỗ trợ đầy đủ kiểu mảng `text[]` và tránh treo trên Supavisor Transaction Mode.
   - Khi triển khai Serverless cần Transaction Pooler (`port 6543`), thiết lập biến môi trường `DB_POOL_MODE=transaction` (tự động chuyển sang `prepare: false`, `max: 3`).
   - Luôn thiết lập `search_path: "${DB_SCHEMA || 'cic_web'},public"` ngay khi mở kết nối.
   - Khi chạy DDL/Migration (`db_migrate/run_migrations.py`), luôn kết nối qua Session Port (`5432`).

2. **Lazy-loading Route trong CMS (`src/app/cms/(workspace)/[...path]/page.tsx` & `CmsFoundationRoute.tsx`)**:
   - Tuyệt đối **KHÔNG** import tĩnh toàn bộ 20+ CMS modules ở đầu file catch-all route `/cms/[...path]/page.tsx`.
   - Bắt buộc dùng dynamic `await import(...)` theo nhánh route khớp thực tế để Turbopack/Next.js chỉ biên dịch đúng 1 module đang truy cập.

3. **Truy vấn CMS theo Active Workspace Locale**:
   - Trong các Server Route của CMS (`ProductsRoute`, `NewsRoute`, `EventsRoute`, `ServicesRoute`, `ProjectsRoute`...), chỉ truy vấn dữ liệu 1 lần duy nhất thay vì nhân đôi truy vấn `Promise.all([get('vi'), get('en')])` trên cùng một bảng hợp nhất.
   - Với danh sách bảng (list view), sử dụng `left(summary, 300)` thay vì kéo toàn bộ nội dung HTML dài.

4. **Quy chuẩn Bảng Danh sách CMS: Không Ảnh & Cấm Cuộn Ngang (Zero Horizontal Scroll Policy - Chuẩn `robot-web`)**:
   - **Bỏ hoàn toàn ảnh Thumbnail / Avatar trên bảng list**: Các bảng quản trị (`ProductsManager`, `NewsManager`, `EventsManager`, `ServicesManager`, `ProjectsManager`, `CicUsersManager`, `ContactListView`, `RequestList`) chỉ hiển thị văn bản nghiệp vụ sắc nét.
   - **Kỹ thuật xếp tầng 2 dòng (Stacked Metadata)**: Gộp `Tiêu đề + Mã/Slug/Nổi bật` vào Cột 1; `Phân loại/Danh mục + Hãng/Giá/Thời gian` vào Cột 2; `Trạng thái xuất bản + Trạng thái dịch EN (Đã dịch / Chưa dịch)` vào Cột 3; và cụm nút `Thao tác` tinh gọn (`★`, `Sửa`, `Xem`, `Xóa`) vào Cột 4 để bảng luôn vừa khít 100% khung nhìn mà không bao giờ bị cuộn ngang.


---

## 6. Nâng cấp Vận hành CMS & Public (Cập nhật 2026-12-02)

1. **First-Party Analytics nội bộ cho Dashboard CMS** (chi tiết tại [`docs/first-party-analytics-architecture.md`](./first-party-analytics-architecture.md)):
   - Thêm 2 bảng bật RLS `cic_page_views_hourly` và `cic_daily_visitors`; ghi nhận qua `POST /api/analytics/pageview` + `<PageViewTracker />` với đủ 4 lớp chống số ảo (tách unique visitors toàn site, gộp theo giờ/ngày, lọc bot/prefetch/visibility 600ms/rate-limit, chuẩn hóa path & bỏ qua trang 404/CMS/preview).
   - GA4 / GTM / Meta Pixel tiếp tục giữ nguyên ở `(public)/layout.tsx` cho Marketing & SEO.
2. **RichText CTA & Biểu mẫu Runtime thống nhất**:
   - Toàn bộ module hiển thị chi tiết công khai và modal Xem trước CMS dùng chung `<RichTextContent />` tại `src/shared/components/rich-text/` (chứa `RuntimeCtaButton`, `RuntimeEmbeddedForm`, `RuntimeCtaFormModal`, `parseRichTextEmbeds`), không vi phạm ranh giới `shared → features`.
   - Làm sạch HTML dịch vụ cũ qua bộ đếm độ sâu `<div>` tại `src/web/features/services/cleanServiceHtml.ts` để bảo toàn CTA/Form lồng trong wrapper `.title_head`.
3. **Thư viện Media, Cắt ảnh 8 điểm & Quét nơi sử dụng toàn hệ thống**:
   - `src/features/media/server/mediaUsageTracker.ts` quét tham chiếu ảnh xuyên toàn bộ Trang nội dung, Tin tức, Sản phẩm (+ gallery), Dịch vụ, Sự kiện, Dự án, Cấu hình, Album, CTA, Biểu mẫu.
   - Tách `AssetCropEditor` theo SRP (`cropMath.ts`, `CropInteractiveCanvas.tsx`, `CropLivePreview.tsx`, `CropVariantList.tsx`), bỏ Tâm điểm (Focal Point) và đơn giản hóa UI gợi ý thông tin ảnh (không gắn nhãn AI/Gemini).
4. **Hẹn giờ xuất bản Tin tức thật (`start_time <= NOW()`, giờ VN `UTC+7`)**:
   - Module thuần `src/features/news/scheduleUtils.ts` xử lý múi giờ Việt Nam; toàn bộ truy vấn công khai (`news/server/queries.ts`) và sitemap (`function-seo/server/queries.ts`) tự động ẩn bài có `start_time > NOW()` cho đến đúng giờ hẹn mà không cần cron job.
5. **Trải nghiệm biên tập CMS**:
   - **Giữ nguyên form sau Lưu/Xuất bản:** 9 wrapper `*Screen.tsx` dùng `key={locale}` (không remount khi `router.refresh()` đổi `updated_time`), kết hợp `useEffect` đồng bộ danh sách.
   - **Sắp xếp danh sách dài:** Hook `useDragAutoScroll` tự cuộn mượt khi kéo sát mép trên/dưới + `OrderPositionBadge` bấm số `#N` để nhảy nhanh vị trí.
   - **Quy chuẩn Light Mode & Toast:** Cấm nút/pill/toast màu đen ở Light Mode và thống nhất 1 `useCmsToast()` toàn CMS.
