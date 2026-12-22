# Workflow – Thêm hoặc Sửa Trường Dữ Liệu (Full-Chain Sync)

Tuyệt đối **không** sửa chắp vá ở riêng UI hoặc riêng DB. Mọi trường mới/sửa đổi phải đồng bộ trọn vẹn từ đầu đến cuối theo nguyên tắc **`1 row = 1 entity`** và **Single Source of Truth**.

## Các Bước Đồng Bộ Bắt Buộc
1. **Database / SQL Schema (`cic_*`)**
   - Song ngữ VI/EN đặt chung cột trên cùng 1 dòng (`field_name` / `field_name_en`), không tạo bảng `*_en` rời.
   - Chạy migration/SQL idempotent (`ADD COLUMN IF NOT EXISTS ...`) và ghi chú rõ thay đổi schema để đồng bộ production.
   - Kiểm tra khóa ngoại / constraint nếu liên kết bảng khác.

2. **Domain Types & Zod Schema (Single Source of Truth)**
   - Cập nhật tại `src/features/<entity>/domain/` (hoặc `src/shared/` nếu dùng chung nhiều module).
   - Khai báo Zod schema chặt chẽ (kiểu, max length, enum, URL safety nếu là link).
   - **Không** copy-paste type/schema sang CMS hoặc Public Web.

3. **Server Layer (`queries.ts` / `repository.ts` / `actions.ts`)**
   - Parse input bằng Zod ở server trước khi ghi DB.
   - Giữ `requirePermission(module, action)` (hoặc `getCurrentCmsPrincipal` + `can(...)` với API Route) và lấy `actorId` từ session.
   - Cập nhật SELECT/INSERT/UPDATE đầy đủ ở `repository.ts`/`queries.ts`. Nếu là thao tác toggle/ordering nhanh, giữ cập nhật nguyên tử đúng cột đó.
   - Gọi `revalidatePath` / `invalidate*Cache` tương ứng sau khi ghi DB.

4. **CMS UI (`src/cms/**`)**
   - Thêm input đúng vị trí, giữ giao diện Light Mode (không màu đen/xám đậm).
   - Hỗ trợ song ngữ VI/EN (tab hoặc cặp ô nhập rõ ràng).
   - Dùng `useCmsToast()` (chỉ 1 nơi bắn toast).
   - Nếu file CMS nằm trong `.agents/governance-baseline.json`, **tách sub-component mới** thay vì làm phình file vượt baseline.

5. **Public Web UI (`src/web/**` & `src/app/**`)**
   - Hiển thị đúng dữ liệu thật cho cả VI (`/`) và EN (`/en`), có fallback hợp lý khi trường optional rỗng (không dùng mock data giả).
   - Nếu dữ liệu chứa HTML từ CKEditor: render qua `RichTextContent` / `sanitizeHtmlContent`.
   - Kiểm tra SEO/metadata (`generateMetadata`) và URL filter sync nếu trường tham gia lọc/tìm kiếm.

6. **Kiểm Tra & Bàn Giao**
   - Chạy `npm run ci:gate` (0 lỗi, 0 warning).
   - Test live CRUD trong CMS + hiển thị public VI/EN bằng Chrome DevTools MCP.
   - Theo tiếp [before-commit.md](./before-commit.md).
