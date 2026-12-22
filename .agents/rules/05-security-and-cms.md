# Rule 05 – Bảo Mật Zero-Trust & Quy Chuẩn CMS

1. **Xác thực & phân quyền bắt buộc ở tầng Server (`Defense-in-Depth`):**
   - Mọi Route Handler trong `src/app/api/cms/**/route.ts` bắt buộc kiểm tra `getCurrentCmsPrincipal()` + `can(principal, module, action)` (hoặc `requirePermission(...)`). Được kiểm tra tự động bởi `check:governance`.
   - Mọi Server Action ghi/xóa dữ liệu trong CMS bắt buộc gọi `requirePermission(module, action)` ở đầu hàm.
   - Không bao giờ fallback sang mật khẩu mặc định, tài khoản đầu tiên, hay quyền admin giả khi thiếu session.
2. **Định danh người thao tác (`actorId`):**
   - `actorId` / `author_last_id` chỉ lấy từ session/principal đã xác thực trên server, tuyệt đối không tin từ payload client.
3. **Validate dữ liệu đầu vào bằng Zod ở tầng server:**
   - Mọi payload từ form public, Server Action hoặc API Route bắt buộc parse bằng Zod schema (`safeParse`/`parse`).
   - API form public (`submitContactAction`, `submitCustomerInteractionAction`, `registerEventAction`) phải có rate limit, honeypot chống spam và kiểm tra độ dài tối đa.
4. **Cập nhật nguyên tử & bảo vệ khóa ngoại (Dependencies):**
   - Khi đổi nhanh trạng thái (`published`, `ordering`, `show_in_homepage`), chỉ cập nhật đúng cột đó — không ghi đè làm mất nội dung, bản dịch EN, hay SEO.
   - Trước khi xóa danh mục/sản phẩm/dịch vụ, phải kiểm tra và báo rõ các liên kết khóa ngoại cụ thể qua cơ chế `CmsDependencyModal` để người dùng gỡ an toàn.
5. **Chống XSS trên HTML từ CKEditor / dữ liệu di sản:**
   - Mọi nội dung rich text trước khi render phải đi qua `RichTextContent` / `sanitizeHtmlContent` (`sanitize-html`).
   - Mọi URL chuyển hướng hoặc link người dùng nhập phải kiểm tra an toàn (`isSafeUrl`, `buildSafeRedirectDestination`).
6. **Bảo mật repository & biến môi trường:**
   - Không hardcode mật khẩu/token/secret trong code hoặc `.env.example` (chặn tự động bởi `check:repository-security`).
   - Không commit file dump SQL, media export hoặc artifact ETL nhạy cảm.
