# Rule 01 – Về Dự Án `cic-web`

- **Pháp nhân:** CÔNG TY CỔ PHẦN CÔNG NGHỆ VÀ TƯ VẤN CIC (`cic.com.vn`).
- **Ngôn ngữ:** Song ngữ đầy đủ **Tiếng Việt (`/`)** và **Tiếng Anh (`/en`)** từ dữ liệu thật trong PostgreSQL. Giao diện CMS cố định tiếng Việt. Code, identifier, tên file mới và Git commit message viết bằng tiếng Anh theo chuẩn Conventional Commits.
- **Nhận diện thương hiệu chuẩn CIC:**
  - Cam thương hiệu: `#EA580C` (`orange-600`, hover `#C2410C` / `orange-700`).
  - Xanh Navy chủ đạo: `#0B1B36` (Footer `#060F20`).
  - Font: `Roboto` (`--font-roboto`) được nạp qua `next/font/google` ở root layout.
  - CMS Light Mode: nền sáng sạch (`bg-white`, `bg-slate-50`, `border-slate-200`), điểm nhấn cam CIC; **cấm nền đen/xám đậm** cho nút bấm, badge, filter pill, tooltip hoặc toast ở Light Mode.

## Stack Công Nghệ Chính
| Mảng | Công nghệ |
| :--- | :--- |
| Frontend & SSR | Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 5.8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`) + Lucide Icons + Motion |
| Validation & Schema | Zod v4 (bắt buộc validate ở tầng server) |
| Database & Storage | PostgreSQL (`postgres` client) + Supabase Auth/Storage |
| Editor & Tài liệu | CKEditor 5 + `sanitize-html` + `pdfjs-dist` + `xlsx-js-style` |
| Kiểm soát chất lượng | `check:repository-security`, `check:boundaries`, `check:governance`, `typecheck`, `lint --max-warnings=0`, Chrome DevTools MCP |

## Quy Tắc Riêng Bắt Buộc Của Dự Án
- **Đọc docs Next.js 16** tại `node_modules/next/dist/docs/` khi làm việc với API/convention có thể đã đổi (giữ nguyên khối `<!-- BEGIN:nextjs-agent-rules -->` ở root `AGENTS.md`).
- **Server local:** Kiểm tra `manage_task list` trước khi chạy `npm run dev` — không bao giờ khởi chạy trùng cổng `3000`.
- **Chế độ hội thoại theo model:** Claude tự động bật `caveman` (`full`); Gemini giao tiếp bình thường.
- **Git remotes bắt buộc:** `pull → code → commit → pull → push` lên cả `origin/main` và `appdev/main` (nếu remote `appdev` đã cấu hình).
