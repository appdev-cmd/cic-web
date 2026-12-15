# CIC Technology Website & CMS (`cic-web`)

Hệ thống website doanh nghiệp song ngữ (**Tiếng Việt `/`** và **Tiếng Anh `/en`**) kèm hệ thống quản trị nội dung (**CMS `/cms`**) của Công ty Cổ phần Công nghệ và Tư vấn CIC, được xây dựng trên Next.js App Router và PostgreSQL.

---

## 1. Tính năng chính

- **Public Web song ngữ (`/` & `/en`):** Trang chủ, Giới thiệu (kèm Hồ sơ năng lực Flipbook), Sản phẩm & Giải pháp (tài liệu tải về bảo vệ Mức 2 sau biểu mẫu), Dịch vụ, Dự án, Tin tức, Sự kiện, Liên hệ, Tìm kiếm, Chatbot AI tư vấn theo dữ liệu DB (`groundedLlmEngine`) và SEO/Redirects chuẩn hóa.
- **CMS Quản trị (`/cms`):** Quản lý Tin tức, Sản phẩm, Sự kiện, Dịch vụ, Dự án, Page Builder trực quan cho Trang tĩnh, Biểu mẫu & CTA hợp nhất, Thư viện Media Hybrid, Mẫu Email & Nhật ký gửi Email (`cic_email_logs`), Yêu cầu khách hàng, Người dùng & Phân quyền RBAC, Tích hợp hệ thống (`cic_system_integrations`), Thùng rác & Audit Log, Thống kê truy cập First-Party Analytics.
- **Database thống nhất (`cic_web`):** Toàn bộ **68 bảng** dùng chung một schema `cic_web` (`0` bảng ứng dụng trong `public`), hỗ trợ chạy mượt trên cả **PostgreSQL thuần (VPS / Docker)** lẫn **Supabase**.
- **Media Hybrid:** Ưu tiên phục vụ ảnh và tệp đính kèm trực tiếp từ ổ đĩa cục bộ (`images/`, `upload_images/`, `uploads/cms-media/`) và tự động fallback sang Origin/Supabase Storage khi thiếu file local.

---

## 2. Công nghệ sử dụng

- **Framework & UI:** Next.js 16 (`next ^16.3.3`, App Router, Turbopack), React 19 (`^19.0.1`), TypeScript, Tailwind CSS v4, Motion (`^12.23.24`), Lucide Icons, Recharts.
- **Database & Validation:** PostgreSQL client (`postgres ^3.4.7`), Zod (`^4.4.3`), `sanitize-html`.
- **Auth & Media Storage:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) kết hợp phân quyền RBAC & lưu trữ cục bộ.
- **Tiện ích chuyên biệt:** CKEditor 5 (`ckeditor5 ^49.1.0`), PDF.js (`pdfjs-dist ^6.5.438`), Nodemailer (`^10.0.16`), Google APIs.

---

## 3. Cấu trúc thư mục

```text
cic-web/
├── src/
│   ├── app/          # Next.js App Router (Public VI/EN, /cms, /api, /images, /upload_images, /uploads)
│   ├── features/     # Nghiệp vụ & tầng Server (domain, queries, actions) theo từng module
│   ├── web/          # Giao diện và components của Public Website
│   ├── cms/          # Giao diện, Managers và Forms của CMS
│   ├── server/       # DB pool (postgres.ts), Auth/RBAC guards, Crypto, Media/Download gating, Env schema
│   ├── shared/       # Types, i18n, rich-text normalizer, UI primitives, motion
│   ├── data/         # Dữ liệu cấu hình/fallback dùng chung
│   └── lib/          # Email transport & email logs
├── db_migrate/       # Schema DDL PostgreSQL (68 bảng cic_web), ETL MySQL -> Postgres & gói seed
├── scripts/          # Export/seed DB, đồng bộ media, delta sync MySQL, kiểm tra kiến trúc & bảo mật
├── supabase/         # Các file SQL migration theo mốc phát triển
└── docs/             # Runbook Production & tài liệu kiến trúc kỹ thuật
```

---

## 4. Cài đặt & Chạy Local (Quick Start)

### Yêu cầu
- **Node.js** `>= 20` và **npm**
- **PostgreSQL** `16–18` (có `psql` CLI khi cần nạp hoặc xuất seed DB)

### Các bước chạy

1. **Cài đặt dependencies:**
   ```powershell
   npm install
   ```

2. **Tạo file `.env.local` ở thư mục gốc** với các biến cốt lõi tối thiểu (xem bảng đầy đủ tại [docs/devops-production-db-and-media-runbook.md](docs/devops-production-db-and-media-runbook.md)):
   ```env
   APP_URL=http://localhost:3000
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   DATABASE_URL=postgresql://postgres:<password>@127.0.0.1:5432/cic_web?sslmode=disable
   DB_SCHEMA=cic_web
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```

3. **Kiểm tra biến môi trường & nạp dữ liệu mẫu (nếu là DB trống):**
   ```powershell
   npm run check:env
   npm run db:seed-production
   ```
   *(Lưu ý: 3 thư mục media nhị phân `images/`, `upload_images/`, `uploads/` nằm trong `.gitignore` nên cần copy từ bản backup nếu chạy trên máy mới.)*

4. **Khởi động server phát triển:**
   ```powershell
   npm run dev
   ```
   - Public Web: `http://localhost:3000` (VI) và `http://localhost:3000/en` (EN)
   - Trang quản trị CMS: `http://localhost:3000/cms`

---

## 5. Các lệnh NPM thường dùng

| Nhóm | Lệnh | Mô tả |
| --- | --- | --- |
| **Phát triển & Build** | `npm run dev` | Chạy Next.js dev server cổng `3000` |
| | `npm run build` | Build bản Production |
| | `npm run start` | Khởi chạy bản build Production cổng `3000` |
| **Kiểm tra chất lượng** | `npm run typecheck` | Kiểm tra TypeScript (`typecheck:foundation` + `typecheck:legacy`) |
| | `npm run lint` | Chạy ESLint chuẩn `--max-warnings=0` |
| | `npm run check:boundaries` | Kiểm tra ranh giới kiến trúc Client/Server (`check-foundation-boundaries.mjs`) |
| | `npm run media:verify-downloads` | Kiểm tra toàn vẹn tệp tải nội bộ của sản phẩm & tin tức |
| | `npm run check:env` | Validate biến môi trường server |
| **Database & Media** | `npm run db:export-production` | Tải media CMS về local + xuất gói seed 68 bảng (`db_migrate/production_seed_full.sql`) |
| | `npm run db:export-seed` | Chỉ xuất SQL schema + dữ liệu 68 bảng vào `db_migrate/` |
| | `npm run db:seed-production` | Nạp `db_migrate/production_seed_full.sql` vào `DATABASE_URL` (`--single-transaction`) |
| | `npm run media:export-local` | Tải toàn bộ file đang hoạt động từ bucket `cms-media` về `uploads/cms-media/` |
| | `npm run media:restore-supabase` | Upload ngược `uploads/cms-media/` lên bucket `cms-media` của Supabase mới |
| | `npm run bootstrap:cms-admin` | Khởi tạo/đồng bộ tài khoản Admin cho project Supabase Auth mới |
| | `node --env-file=.env.local scripts/sync-legacy-mysql-delta.mjs` | Đồng bộ delta tin tức, sản phẩm, sự kiện EN, liên hệ mới từ `db_migrate/cic14005_cic_fs.sql` |

---

## 6. Tài liệu chi tiết

- **Triển khai Production, `.env`, chuyển Server/DB & Troubleshooting:** [docs/devops-production-db-and-media-runbook.md](docs/devops-production-db-and-media-runbook.md)
- **Migration schema `cic_web` (68 bảng) & ETL MySQL → PostgreSQL:** [db_migrate/README.md](db_migrate/README.md)
- **Tổng quan kỹ thuật CMS:** [docs/cms-technical-overview.md](docs/cms-technical-overview.md)
- **Kiến trúc hợp nhất dữ liệu song ngữ VI/EN:** [docs/bilingual-database-unification-and-architecture.md](docs/bilingual-database-unification-and-architecture.md)
- **Kiến trúc First-Party Analytics:** [docs/first-party-analytics-architecture.md](docs/first-party-analytics-architecture.md)
