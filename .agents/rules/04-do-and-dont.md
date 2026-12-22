# Rule 04 – Nên & Không Nên

## Tuyệt Đối Không Bao Giờ
| Hành vi bị cấm | Lý do |
| :--- | :--- |
| Chắp vá tạm thời, để lại shim/fallback chồng chéo khi refactor lớn | Gây phình kỹ thuật, lỗi chéo và cực khó bảo trì |
| Tạo file `.ts`/`.tsx` mới `> 450` dòng hoặc làm phình file legacy trong `governance-baseline.json` | Chống Mega Component (chặn tự động bởi `check:governance`) |
| Gộp nhiều lệnh/JSX dài trên 1 dòng để lách luật đếm dòng | Gian lận governance, phá khả năng đọc code |
| Copy-paste helper/enum/Zod schema ở nhiều file | Vi phạm Single Source of Truth |
| Hardcode dữ liệu mock thay cho luồng DB thật (nhất là trên Home/List/Detail) | Làm lệch dữ liệu CMS và gây lỗi âm thầm |
| Dùng `setTimeout` đoán thời gian để che race condition / hydration mismatch | Vá triệu chứng, không trị tận gốc |
| Bọc `try/catch` rỗng nuốt lỗi hoặc ép `as any` / `@ts-ignore` để vượt typecheck | Che giấu bug runtime thật |
| Client component (`'use client'`) import trực tiếp `@/server/**`, `queries`, `repository`, `db` | Phá ranh giới kiến trúc & lộ logic server (chặn tự động) |
| Viết route `src/app/api/cms/**/route.ts` không gọi `getCurrentCmsPrincipal` / `requirePermission` | Vi phạm bảo mật Zero-Trust (chặn tự động) |
| Dùng `window.confirm()`, `window.alert()`, `window.prompt()` hoặc bare `confirm()`/`alert()`/`prompt()` | Phải dùng modal xác nhận chuẩn CMS (chặn tự động) |
| Dùng nền đen/xám đậm ở Light Mode cho nút/badge/pill/tooltip/toast trong CMS | Sai quy chuẩn nhận diện sáng CIC |
| Tự tạo state `toastMessage` cục bộ trong `src/cms/**` | Phải dùng `useCmsToast()` toàn cục (chặn tự động) |
| Chạy trùng `npm run dev` khi server local cổng `3000` đang chạy | Xung đột cổng và làm nặng/lỗi cache Turbopack |
| Commit `.env.local`, dump SQL (`db_migrate/*.sql`), file tạm, `__pycache__` | Rò rỉ secret và làm bẩn repo (chặn tự động) |
| Báo hoàn thành khi chưa chạy `ci:gate` và chưa test live giao diện (VI/EN) | Vi phạm chuẩn nghiệm thu dự án |

## Luôn Luôn Thực Hiện
- **Đọc kỹ gốc rễ** và ngữ cảnh hiện tại trước khi sửa code; nếu có nhiều hướng thiết kế hoặc điểm mơ hồ thì hỏi rõ người dùng trước.
- **Giữ thay đổi sạch gốc, gọn gàng, đúng tầng:** logic thuần ở `domain/` hoặc `shared/`, DB/auth ở `server/`, UI chia component đơn nhiệm.
- **Kiểm tra cache/revalidation** (`revalidatePath` / `invalidate*Cache`) mỗi khi thêm route hoặc đổi dữ liệu hiển thị.
- **Xóa sạch dead code, import thừa, file cũ** ngay khi hoàn tất refactor.
- **Chạy đầy đủ `npm run ci:gate`** (0 lỗi, 0 cảnh báo) và test live trình duyệt trước khi bàn giao.
- **Tuân thủ Git workflow:** `pull → code → commit → pull → push` lên cả `origin/main` và `appdev/main`.
- **Ghi chú rõ thay đổi DB** (nếu cập nhật trực tiếp PostgreSQL local) để người dùng nhớ đồng bộ lên production khi deploy.
