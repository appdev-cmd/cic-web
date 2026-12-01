# Quy Tắc Dự Án (Project Rules)

Tài liệu này định nghĩa các quy tắc làm việc cốt lõi cho dự án này.

## 1. Giao Tiếp (Communication)
- **Ngôn ngữ chính**: Tiếng Việt.
- Mọi trao đổi, giải thích, và tài liệu (trừ code và comments kỹ thuật nếu cần thiết) sẽ được thực hiện bằng Tiếng Việt để đảm bảo sự rõ ràng và thống nhất.

## 2. Quản Lý Mã Nguồn (Source Control)
### Quy trình Git (BẮT BUỘC tuân thủ):

**Bước 1: Pull trước khi code**
```bash
git pull origin main
```
> ⚠️ LUÔN pull trước khi bắt đầu code để đảm bảo có phiên bản mới nhất.

**Bước 2: Code xong → Commit**
```bash
git add .
git commit -m "feat: mô tả thay đổi"
```
> Commit message tuân theo format: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`

**Bước 3: Pull lại trước khi push**
```bash
git pull origin main
```
> ⚠️ Phòng trường hợp người khác đã push trong lúc mình code.

**Bước 4: Push (nếu không có conflict)**
```bash
git push origin main
```
> ❌ Nếu có conflict → resolve conflict trước → commit lại → rồi mới push.

### Tóm tắt nhanh:
```
pull → code → commit → pull → push
```

---

## 3. Quy chuẩn Clean Code, Kiến trúc Module & Cơ sở dữ liệu Song ngữ (BẮT BUỘC)

### 3.1. Nguyên tắc Clean Code & Single Responsibility (SRP)
- **Không viết file hoặc hàm ôm đồm quá nhiều nhiệm vụ**:
  - Mỗi file/hàm chỉ đảm nhận một trách nhiệm rõ ràng (`queries.ts` chỉ đọc dữ liệu, `mutations.ts` chỉ ghi dữ liệu, `actions.ts` điều phối Server Action & kiểm tra quyền, `mappers.ts` chuẩn hóa DTO).
  - Các biểu mẫu phức tạp trên CMS phải tách thành các component con độc lập (ví dụ: `<BilingualTranslationPanel>` cho phần dịch Tiếng Anh, các section con cho Media/SEO).
- **Lazy-load các Route lớn**:
  - Trong catch-all route như `src/app/cms/(workspace)/[...path]/page.tsx` và `src/app/cms/CmsFoundationRoute.tsx`, bắt buộc dùng `await import(...)` theo từng route để tránh biên dịch đồng thời hàng chục module nặng (CKEditor 5, Recharts, PageBuilder) gây treo `localhost:3000`.

### 3.2. Quy tắc Cơ sở dữ liệu Hợp nhất VI/EN (65 Bảng — 0 Bảng `*_en`)
- **Tuyệt đối không tạo lại bất kỳ bảng `*_en` nào**:
  - Toàn bộ 15 bảng thực thể có đa ngôn ngữ (`cic_products`, `cic_products_categories`, `cic_news_categories`, `cic_products_types`, `cic_application`, `cic_manufactories`, `cic_menus_groups`, `cic_menus_items`, `cic_config`, `cic_config_modules`, `cic_business`, `cic_services`, `cic_projects`, `cic_news`, `cic_event`) lưu bản dịch trực tiếp trên các cột `*_en` của cùng bản ghi (`1 row = 1 entity`).
  - Chỉ thêm cột `*_en` cho các trường văn bản cần dịch; dùng chung 100% các cột kỹ thuật, ảnh, tệp đính kèm và 7 bảng quan hệ N-N.
  - Mọi thay đổi schema phải được cập nhật đồng bộ vào [`db_migrate/database.html`](db_migrate/database.html), [`db_migrate/cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql`](db_migrate/cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql) và [`docs/bilingual-database-unification-and-architecture.md`](docs/bilingual-database-unification-and-architecture.md).

### 3.3. Quy tắc Đa ngôn ngữ Giao diện (`/en`) & CMS Chia Tab (Chuẩn `robot-web`)
- **Giao diện CMS cố định 100% Tiếng Việt**: Hệ thống quản trị chỉ dành cho nhân sự người Việt, không đặt nút chuyển ngôn ngữ toàn cục trên thanh Header.
- **Chia 2 Tab `[ 🇻🇳 Tiếng Việt (Gốc) | 🇬🇧 Tiếng Anh (EN) ]` trên Form**: Sử dụng component `<BilingualTranslationPanel>` (`src/cms/components/BilingualTranslationPanel.tsx`) bọc quanh các section Tiếng Việt và cung cấp Tab Tiếng Anh riêng kèm nút **"✦ Dịch tự động từ Tiếng Việt"**. Với các màn hình danh mục/cấu hình, dùng `<CmsLocaleDataTabs>`.
- **Trên Public Web (`/en`)**: Mọi nhãn hệ thống (badge, tiêu đề mục, nút bấm, bộ lọc, chân trang) phải lấy qua `useI18n()` (`src/shared/i18n.tsx`), không hardcode chuỗi Tiếng Việt trong JSX dùng chung.

### 3.4. Quy chuẩn Bảng Danh sách CMS: Không Ảnh Thumbnail & Cấm Cuộn Ngang (Zero Horizontal Scroll Policy)
- **Lược bỏ 100% ảnh Thumbnail / Avatar trong Bảng Danh sách CMS**: Không hiển thị ảnh đại diện sản phẩm, tin tức, sự kiện, dịch vụ hay avatar người dùng trong bảng list để tiết kiệm diện tích ngang và tập trung vào dữ liệu nghiệp vụ sắc nét.
- **Xếp tầng thông tin 2 dòng trong 1 ô (High-Signal Stacked Metadata)**:
  - Cột 1 gộp `Tên / Tiêu đề` (in đậm, bấm để mở form sửa) ở dòng trên + `Mã / Slug URL / Nhãn ★ Nổi bật` ở dòng dưới.
  - Cột 2 gộp `Danh mục / Phân loại / Thời gian` ở dòng trên + `Hãng / Địa điểm / Tóm tắt / Giá` ở dòng dưới.
  - Cột 3 gộp `Trạng thái xuất bản` ở dòng trên + `Trạng thái bản dịch EN (Đã dịch / Chưa dịch)` ở dòng dưới.
  - Cột 4 (`Thao tác` tinh gọn `<= 140px`): Nút `☆/★` ghim nổi bật + nút chữ `Sửa` + các nút icon vuông nhỏ gọn (`Xem`, `Xóa`).
- **Cấm đặt `min-w-[1050px]` hoặc `white-space: nowrap` toàn cục trên `<td>`**: Đảm bảo bảng hiển thị trọn vẹn 100% trong khung nhìn Desktop mà không phát sinh thanh cuộn ngang (`overflow-x`).
