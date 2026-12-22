# Rule 02 – Kiến Trúc Phân Tầng & Nguyên Tắc Không Chắp Vá

## 1. Luồng Dữ Liệu & Ranh Giới Import Bất Biến
```text
src/app/** (Server Component / Route Handler)
  → src/features/<entity>/server/queries.ts | repository.ts | actions.ts
  → src/server/** (DB, Auth, Notifications, Errors, Forms)

src/web/** & src/cms/** ('use client')
  → CHỈ gọi src/features/<entity>/server/actions.ts (Server Actions) hoặc API route
  → Dùng chung kiểu/schema/helper thuần tại src/features/<entity>/domain/** hoặc src/shared/**
```

### Luật ranh giới (được chặn tự động bởi `check:boundaries` & `check:governance`)
1. `src/server/**` **không** được import `@/app`, `@/features`, `@/cms`, `@/web`.
2. `src/shared/**` **không** được import `@/app`, `@/features`, `@/server`, `@/cms`, `@/web`.
3. `src/features/**` **không** được import `@/app`.
4. Module `'use client'` (trong `app`, `shared`, `features`, `cms`, `web`) **không** được import runtime từ `@/server/**`, `.../server/queries`, `.../server/repository`, `.../server/db` — chỉ được phép `import type` hoặc `/server/actions`.
5. **Không** tạo circular dependency giữa các file (tự động chặn bởi `check-foundation-boundaries.mjs`).

## 2. Single Source of Truth (Một Nguồn Sự Thật Duy Nhất)
- Enum phân loại, Zod schema, default config, cây danh mục (`newsCategoryTree`), danh sách nhu cầu tư vấn (`consultationNeeds`), helper URL (`publicLinks`, `urlFilterSync`), helper định dạng phải đặt tại **1 nơi duy nhất** trong `src/features/<entity>/domain/` hoặc `src/shared/`.
- **Cấm** copy-paste hàm helper sang 2–3 component rồi sửa lệch nhau.
- Song ngữ VI/EN theo nguyên tắc **`1 row = 1 entity`** (`title` / `title_en`, `alias` / `alias_en`, `landing_config` / `landing_config_en`...); không tạo bảng `*_en` rời.

## 3. NGUYÊN TẮC CẤM CHẮP VÁ (Áp Dụng Cho Cả AI Agent & Khi Refactor Lớn)
- **Xử lý tận gốc, không vá tạm đối phó (kể cả AI Agent):** Khi AI hoặc lập trình viên gặp bug hoặc yêu cầu đổi kiến trúc, bắt buộc tìm đúng root cause và sửa đúng tầng trách nhiệm. Tuyệt đối không viết code "chạy tạm cho qua" hay bỏ sót dọn dẹp.
- **Cấm các kiểu vá chắp sau:**
  - Giữ song song 2 luồng cũ/mới chồng chéo (adapter/shim tạm không có lý do bắt buộc và không được gỡ bỏ trong cùng đợt).
  - Thêm `if (isSpecialCase)` / hardcode dữ liệu mock / regex vá chuỗi ở UI để che dữ liệu hoặc schema sai ở tầng DB/server.
  - Dùng `setTimeout` ngẫu nhiên để né hydration/race condition thay vì sửa đúng lifecycle React hoặc SSR/CSR boundary.
  - Ép kiểu `as any`, `// @ts-ignore`, `// eslint-disable` để bỏ qua lỗi kiểu thay vì khai báo kiểu/Zod đúng.
  - Bọc `try { ... } catch {}` rỗng để nuốt lỗi âm thầm khiến hệ thống sai mà không ai biết.
- **Khi refactor lớn:** Phải chốt kế hoạch rõ ràng, chuyển trọn vẹn từng luồng từ DB/schema → server → UI → test, và **dọn sạch dead code, hàm thừa, file cũ ngay trong cùng đợt thay đổi** — không để lại "nợ chắp vá" giữa chừng.
