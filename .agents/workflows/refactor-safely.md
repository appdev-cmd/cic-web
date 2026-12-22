# Workflow – Refactor Lớn An Toàn & Không Chắp Vá

Áp dụng khi tách Mega Component, gom Single Source of Truth, đổi kiến trúc/layout hoặc dọn nợ kỹ thuật diện rộng.

> **Nguyên tắc vàng:** **Không được chắp vá dù refactor lớn hay nhỏ.** Không để lại hai cơ chế cũ/mới chạy chồng nhau, không dùng wrapper/shim tạm bợ che lỗi, không bỏ dở giữa chừng.

## Bước 1 – Chốt Phạm Vi & Kế Hoạch Rõ Ràng
- Xác định rõ **root cause**, các module bị ảnh hưởng (DB, domain, server, CMS, Public Web, cache/route), và mục tiêu cuối cùng.
- Nếu refactor chạm kiến trúc chung, API công khai, DB schema hoặc nhiều trang: trình bày kế hoạch gọn, rõ với người dùng trước khi sửa code hàng loạt.
- Kiểm tra `git status` sạch và chạy `git pull origin main` trước khi bắt đầu.

## Bước 2 – Thiết Kế Single Source of Truth Trước Khi Sửa Caller
- Tạo/chuẩn hóa module đích trước:
  - Logic thuần, enum, cây phân loại, Zod schema, default config → `src/features/<entity>/domain/` hoặc `src/shared/`.
  - Truy vấn/ghi DB & phân quyền → `src/features/<entity>/server/`.
  - UI đơn nhiệm (`<= 450` dòng, khuyến nghị `< 300` dòng) → component/sub-section/drawer/hook riêng.
- Không copy-paste code từ file cũ sang file mới rồi sửa vụn từng chỗ.

## Bước 3 – Di Chuyển Trọn Vẹn End-to-End (Cấm Dual Legacy/New Shims)
- Chuyển **toàn bộ caller** của luồng đó sang nguồn chuẩn mới trong cùng batch/commit.
- **Cấm** giữ song song luồng cũ và luồng mới bằng `if (useLegacy)` hoặc fallback ngầm nếu không có yêu cầu bắt buộc đã được người dùng phê duyệt rõ ràng.
- **Cấm** thêm `as any`, `@ts-ignore`, `eslint-disable`, `try/catch` rỗng hay `setTimeout` đối phó để ép build/test xanh.

## Bước 4 – Dọn Sạch Code Cũ Ngay Trong Cùng Đợt
- Xóa toàn bộ file cũ không còn dùng, hàm thừa, import thừa, kiểu dữ liệu chết, constant trùng lặp.
- Cập nhật `.agents/governance-baseline.json`:
  - **Xóa entry** cho những file legacy đã giảm xuống `<= 450` dòng.
  - Không bao giờ tăng số dòng trần trong baseline cho file cũ.

## Bước 5 – Kiểm Tra Tự Động & Nghiệm Thu Thực Tế
- Chạy `npm run ci:gate` (phải đạt exit code `0`, 0 lỗi, 0 warning).
- Kiểm tra live trực tiếp trên trình duyệt mọi luồng đã refactor (VI/EN, Desktop/Mobile, cả Public Web lẫn CMS nếu liên quan).
- Nếu phát hiện lỗi phát sinh sau refactor: **sửa tận gốc tại nguyên nhân**, tuyệt đối không đắp miếng vá lên trên code vừa refactor.
- Hoàn tất theo [before-commit.md](./before-commit.md).
