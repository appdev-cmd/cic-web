# Production Deployment, Database & Media Runbook (`cic-web`)

Tài liệu vận hành chính thức để **backup dữ liệu nguồn**, **chuyển đổi hoặc khôi phục Database (`cic_web` — 68 bảng, `0` bảng trong `public`)**, **đồng bộ media local + Supabase**, và **build/deploy Next.js ra môi trường Production**.

> **Phạm vi & tài liệu liên quan:**
> - Tài liệu này là **quy trình thực thi theo thứ tự** khi triển khai hoặc chuyển đổi hạ tầng Production.
> - Chi tiết kỹ thuật ETL MySQL cũ và cấu trúc thư mục `db_migrate/` xem tại [db_migrate/README.md](../db_migrate/README.md).
> - Không bao gồm phần cấu hình Nginx/Cloudflare proxy, cấp chứng chỉ SSL tên miền, hoặc quản trị DNS.

---

## Quy ước mức độ rủi ro

- **`[SAFE]`**: Chỉ đọc hoặc xuất bản sao, an toàn chạy bất kỳ lúc nào không làm thay đổi hệ thống đang chạy.
- **`[WRITE]`**: Ghi/thay đổi dữ liệu DB, tài khoản, hoặc bản build trên server — chỉ chạy đúng lúc bảo trì/triển khai và luôn kèm bước **Rollback**.
- **`[MANUAL]`**: Thao tác thủ công ngoài terminal (copy/mount thư mục nhị phân, kiểm tra trình duyệt, cập nhật secret trên dashboard hosting).

---

## TL;DR — Đường ngắn triển khai Production (Recommended)

```powershell
# 1. [SAFE] Tại máy nguồn: tải media CMS về local + xuất SQL 68 bảng
npm run db:export-production

# 2. [WRITE] Trên server đích: kiểm tra env & nạp toàn bộ schema + dữ liệu vào Postgres/Supabase
npm run check:env
npm run db:seed-production

# 3. [MANUAL] Copy/mount 3 thư mục media (images/, upload_images/, uploads/) vào gốc app

# 4. [WRITE] Build & khởi chạy ứng dụng Production
npm run build
npm run start

# 5. [SAFE] Kiểm tra sau triển khai
npm run check:cms-production
npm run media:verify-downloads
```

---

## 1. Điều kiện tiên quyết (Prerequisites)

Kiểm tra trước khi bắt đầu tại thư mục gốc dự án:

| Yêu cầu | Kiểm tra nhanh | Kết quả kỳ vọng |
| --- | --- | --- |
| Node.js `>= 20` & npm | `node -v; npm -v` | Node `v20+` (hoặc `v22`/`v24`) |
| PostgreSQL CLI (`psql`, `pg_dump`) | `psql --version` | `psql (PostgreSQL) 16` – `18` |
| Biến môi trường hợp lệ | `npm run check:env` | Thoát mã `0`, không báo lỗi `Invalid server environment` |
| Toàn vẹn file tải sản phẩm/tin tức | `npm run media:verify-downloads` | `Missing internal files: 0` |

---

## 2. Cấu hình Biến môi trường Production (`.env`)

Các biến sau được đối chiếu trực tiếp từ [src/server/config/env-schema.ts](../src/server/config/env-schema.ts) và codebase `src/`:

### Nhóm bắt buộc (Core App, DB & Auth)

| Biến môi trường | Bắt buộc | Giá trị chuẩn / Ghi chú |
| --- | --- | --- |
| `NODE_ENV` | Có | `production` |
| `APP_URL` / `NEXT_PUBLIC_SITE_URL` | Có | URL canonical không có dấu `/` cuối (VD: `https://www.cic.com.vn`). `parseServerEnv` ưu tiên `APP_URL`, fallback `NEXT_PUBLIC_SITE_URL`. |
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL/Supabase (`postgresql://user:pass@host:port/db`). Tự động tắt SSL với `localhost` / `127.0.0.1` / `host.docker.internal` / `postgres` / `db` hoặc `?sslmode=disable`; giữ `ssl: 'require'` với Cloud/Supabase. |
| `DB_SCHEMA` | Khuyên đặt | `cic_web` (mặc định code cũng dùng `cic_web`). |
| `DB_SSL` | Tùy chọn | `disable` hoặc `require` nếu muốn ép cứng chế độ SSL. |
| `DB_POOL_MODE` | Tùy chọn | `transaction` (khuyên dùng trên serverless/Vercel kết hợp Supavisor `:6543`) hoặc `session` (VPS/Node chạy dài hạn). |
| `NEXT_PUBLIC_SUPABASE_URL` | Có | URL project Supabase (dùng cho đăng nhập CMS & Storage). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Có | Publishable/Anon key của Supabase (script nội bộ có thể đọc thêm `NEXT_PUBLIC_SUPABASE_ANON_KEY`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Có | Service role key cho thao tác admin CMS (`users`, `media`, `export`). |

### Nhóm Bảo mật, Email, Chatbot AI & Bootstrap

| Biến môi trường | Vai trò | Ghi chú |
| --- | --- | --- |
| `SETTINGS_ENCRYPTION_KEY` *(hoặc `INTEGRATIONS_ENCRYPTION_KEY`)* | Khuyên có | Khóa mã hóa cấu hình nhạy cảm lưu trong `cic_system_integrations`. |
| `THANK_YOU_TOKEN_SECRET` | Khuyên có | Bí mật ký token mở khóa luồng tải file sản phẩm sau điền form (`/api/products/[id]/download`). |
| `ANALYTICS_HASH_SALT` | Khuyên có | Salt ẩn danh hóa IP+UA cho bảng `cic_daily_visitors`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Tùy chọn | Dự phòng ENV nếu chưa cấu hình SMTP trực tiếp trong CMS (`/cms/settings`). |
| `MAIL_FROM_NAME`, `MAIL_FROM_ADDRESS`, `ADMIN_NOTIFICATION_EMAIL` | Tùy chọn | Tên/email người gửi mặc định & email nhận thông báo form nội bộ. |
| `GEMINI_API_KEY`, `CHATBOT_GEMINI_API_KEY` | Tùy chọn | Khuyên tách riêng `CHATBOT_GEMINI_API_KEY` cho Public Chatbot để traffic ngoài web không tranh quota với CMS AI Operator (`GEMINI_API_KEY`). |
| `CMS_BOOTSTRAP_ADMIN_EMAIL`, `CMS_BOOTSTRAP_ADMIN_PASSWORD` | Khi bootstrap | Chỉ dùng khi chạy `npm run bootstrap:cms-admin` (mật khẩu tối thiểu `16` ký tự). |

---

## 3. Ba kịch bản chuyển Server / Database

| Kịch bản | Những gì chạy trên DB đích | Thao tác bắt buộc |
| --- | --- | --- |
| **A. Đổi PostgreSQL sang VPS / Docker thuần *(Recommended nếu giữ Auth/Storage Supabase)*** | 100% Web Public + toàn bộ bảng CMS (`68` bảng `cic_web`, `0` bảng `public`) đọc/ghi từ PostgreSQL thuần; giữ nguyên `NEXT_PUBLIC_SUPABASE_*` cho Auth & upload Media mới. | 1. Đặt `DATABASE_URL` sang Postgres mới.<br>2. Chạy `npm run db:seed-production`.<br>3. Copy/mount `images/`, `upload_images/`, `uploads/`. |
| **B. Chuyển sang project Supabase hoàn toàn mới** | Toàn bộ DB + Supabase Auth (`auth.users`) + Storage bucket `cms-media` chuyển sang project mới. | 1. Thực hiện đủ Bước 1–3 của Kịch bản A.<br>2. Chạy `npm run media:restore-supabase` để đẩy lại ảnh lên bucket `cms-media`.<br>3. Chạy `npm run bootstrap:cms-admin` (và đồng bộ tài khoản CMS để khớp `cic_users.auth_user_id`). |
| **C. Bỏ hoàn toàn Supabase 100% *(chưa hỗ trợ tự động)*** | Web Public đã chạy độc lập 100% trên PostgreSQL thuần + đĩa local. **Tuy nhiên**, đăng nhập CMS (`src/app/cms/login/actions.ts`, `forgot-password`, `reset-password`) và upload/xóa ảnh mới trong CMS Media (`src/features/media/server/storage.ts`) hiện **vẫn gọi API Supabase Auth & Storage**. | Không xóa biến `NEXT_PUBLIC_SUPABASE_*` khỏi Production ở phiên bản hiện tại; nếu muốn tách 100% sau này cần bổ sung module xác thực mật khẩu local trên `cic_users` và upload đĩa cục bộ. |

---

## 4. Kiến trúc Media Hybrid (Chạy song song Local & Supabase)

Toàn bộ tài nguyên ảnh, PDF và file đính kèm của `cic-web` phục vụ theo cơ chế **ưu tiên ổ đĩa cục bộ (Local Disk) trước, fallback sang Cloud/Origin sau**:

| Loại tài nguyên | Thư mục Local (từ root dự án) | Route phục vụ trong Next.js | Cơ chế Hybrid / Fallback |
| --- | --- | --- | --- |
| Ảnh & file legacy (tin tức, sản phẩm, sự kiện, upload_file) | `images/` (hoặc `public/images/`) | `GET /images/[...path]` | Đọc trực tiếp từ đĩa cứng (`200 OK`, có kiểm tra quyền tải file sản phẩm). Nếu thiếu file local, redirect `307` về `https://www.cic.com.vn/images/...`. |
| Ảnh nhúng CKEditor legacy | `upload_images/` (hoặc `public/upload_images/`) | `GET /upload_images/[...path]` | Đọc trực tiếp từ đĩa cứng (`200 OK`). Nếu thiếu ở local, redirect `307` về `https://www.cic.com.vn/upload_images/...`. |
| Media CMS & Supabase Storage (`cms-media`) | `uploads/cms-media/` (hoặc `public/uploads/cms-media/`) | `GET /api/media/[id]` và `GET /uploads/[...path]` | **Ưu tiên 1:** Đọc trực tiếp file tại `uploads/cms-media/<storage_path>` (`200 OK`).<br>**Ưu tiên 2:** Nếu file mới upload chưa tải về local, tự động ký Signed URL từ Supabase Storage (`307`). |

> [!IMPORTANT]
> Cả 3 thư mục `images/`, `upload_images/` và `uploads/` tại gốc repo đều nằm trong `.gitignore` vì dung lượng nhị phân lớn. Khi triển khai server/container mới, DevOps **bắt buộc mount volume hoặc copy** 3 thư mục này vào `/app/images`, `/app/upload_images`, `/app/uploads`.

---

## 5. Bảng lệnh NPM vận hành

| Lệnh | Mức độ | Mục đích & Kết quả |
| --- | --- | --- |
| `npm run media:export-local` | `[SAFE]` | Tải toàn bộ file đang hoạt động (`deleted_at IS NULL`) trong bucket `cms-media` (`variants` + `versions`) về `uploads/cms-media/` + `manifest.json` (hỗ trợ `--force`). |
| `npm run media:verify-downloads` | `[SAFE]` | Kiểm tra 100% file đính kèm nội bộ của `cic_products` & `cic_news` đang xuất bản đều tồn tại và `size > 0` trên đĩa cục bộ. |
| `node scripts/sync-legacy-download-files.mjs` | `[SAFE]` | Đồng bộ bộ cài & HDSD legacy (`/download/TienIch/...` và `rdwdemov6setup.exe`) về `images/upload_file/legacy_tienich/`. |
| `node --env-file=.env.local scripts/sync-legacy-mysql-delta.mjs` | `[WRITE]` | Đồng bộ delta bản ghi & ảnh mới từ `db_migrate/cic14005_cic_fs.sql` vào `cic_web` (hỗ trợ `--dry-run`, không ghi đè Page Builder/CMS). |
| `node scripts/seed-project-layouts.mjs` | `[WRITE]` | Migration idempotent bổ sung cột `layout_mode`, `layout_config`, `layout_config_en` cho `cic_projects`, seed dự án CSS **Thép Việt Ý** (`/images/projects/thep-viet-y/*`) và chuyển 3 dự án BIM thực tế sang Page Builder `bim`. |
| `npm run db:export-seed` | `[SAFE]` | Xuất toàn bộ **68 bảng** schema `cic_web` (`0` bảng trong `public`), triggers, sequence sync và guard RLS sang `db_migrate/production_seed_full.sql` & `db_migrate/production_data_only.sql`. |
| `npm run db:export-production` | `[SAFE]` | **Chạy trọn gói** `media:export-local` rồi đến `db:export-seed` trước khi backup hoặc chuyển server. |
| `npm run db:seed-production` | `[WRITE]` | Nạp `db_migrate/production_seed_full.sql` vào DB đích (`DATABASE_URL`) qua `psql --single-transaction -v ON_ERROR_STOP=1` với `PGCLIENTENCODING=UTF8`. |
| `npm run media:restore-supabase` | `[WRITE]` | Upload ngược toàn bộ `uploads/cms-media/` lên bucket `cms-media` của project Supabase mới (tự tạo bucket nếu chưa có, hỗ trợ `--upsert`). |
| `npm run bootstrap:cms-admin` | `[WRITE]` | Tạo/đồng bộ tài khoản Admin ban đầu trong Supabase Auth + `cic_users` khi dựng project Supabase Auth mới. |
| `npm run check:env` / `npm run check:cms-production` | `[SAFE]` | Kiểm tra biến môi trường và sức khỏe kết nối DB, schema, cấu hình Production. |

---

## 6. Quy trình thực thi chi tiết (Step-by-Step + Rollback)

> **Lưu ý thứ tự:** Luôn hoàn tất **Bước 1 (Backup)** và **Bước 2 (Seed DB)** *trước* khi trỏ traffic / khởi động bản build mới; chạy ngược thứ tự khi DB mới chưa có schema/dữ liệu sẽ gây lỗi `500` trên các trang đọc DB.

### Bước 1 `[SAFE]`: Xuất bản backup đầy đủ từ môi trường nguồn

Đảm bảo `.env.local` (hoặc biến môi trường shell) đang trỏ tới DB & Supabase nguồn:

```powershell
# Tải toàn bộ ảnh trên Supabase Storage về uploads/cms-media/ + xuất SQL 68 bảng
npm run db:export-production
```

Kiểm tra nhanh sau khi chạy xong:
- `uploads/cms-media/manifest.json` có `"failed": 0`.
- `db_migrate/production_seed_full.sql` và `db_migrate/production_data_only.sql` được cập nhật với timestamp mới nhất.
- *(Tùy chọn)* Nếu server đích đã có dữ liệu cũ cần giữ phòng hờ, tạo snapshot trước khi ghi đè:
  ```bash
  pg_dump "$TARGET_DATABASE_URL" --schema=cic_web --format=custom --file=backup_target_cic_web.dump
  ```

### Bước 2 `[WRITE]`: Nạp Schema & Dữ liệu vào PostgreSQL / Supabase đích

1. Toàn bộ 68 bảng của ứng dụng (bao gồm `cic_email_logs` và `cic_system_integrations`) đều nằm thống nhất trong schema `cic_web` (`0` bảng trong `public`).
2. Kết nối PostgreSQL ([src/server/db/postgres.ts](../src/server/db/postgres.ts) và [scripts/lib/pg-connection.mjs](../scripts/lib/pg-connection.mjs)) tự động tắt SSL với host cục bộ/Docker hoặc `?sslmode=disable`; script seed chỉ đổi `:6543/` → `:5432/` khi URL chứa `.pooler.supabase.com`.
3. Khối RBAC/RLS/Storage trong `production_seed_full.sql` được bọc trong `DO $supabase_rbac$` (tự bỏ qua nếu không có schema `auth` / roles Supabase), nên nạp sạch cả trên **PostgreSQL 17/18 thuần (VPS/Docker)** lẫn **Supabase**.

```powershell
# Nạp vào DB cấu hình trong .env / DATABASE_URL hiện tại
npm run db:seed-production
```

*(Hoặc nạp thẳng vào DB test/VPS mà không sửa `.env.local`, ví dụ PostgreSQL cổng `5433`:)*

```powershell
$env:DATABASE_URL='postgresql://postgres:<password>@127.0.0.1:5433/cic_web_test?sslmode=disable'
npm run db:seed-production
```

*(Hoặc chạy trực tiếp bằng `psql` nếu server không cài Node `devDependencies`:)*

```bash
PGCLIENTENCODING=UTF8 psql "$DATABASE_URL" --single-transaction -v ON_ERROR_STOP=1 -f db_migrate/production_seed_full.sql
```

> [!CAUTION]
> Nếu bạn muốn **reset trắng hoàn toàn** một schema `cic_web` cũ trên DB đích (xóa cả bảng mồ côi nếu từng tạo ngoài danh sách seed), chạy `DROP SCHEMA IF EXISTS cic_web CASCADE;` trước khi chạy `npm run db:seed-production`.

**Rollback Bước 2:** Vì lệnh `psql` chạy trong `--single-transaction`, mọi lỗi giữa chừng tự động `ROLLBACK` hoàn toàn. Nếu đã nạp xong nhưng cần quay lại bản trước, phục hồi từ file dump snapshot ở Bước 1 (`pg_restore --clean --if-exists -d "$TARGET_DATABASE_URL" backup_target_cic_web.dump`) hoặc trỏ `APP_URL`/`DATABASE_URL` về DB nguồn ban đầu.

### Bước 3 `[MANUAL]`: Đồng bộ thư mục Media lên Server đích

Copy hoặc mount volume 3 thư mục từ máy build/backup sang thư mục chạy ứng dụng trên server Production:
- `./images/` → `/app/images/`
- `./upload_images/` → `/app/upload_images/`
- `./uploads/` → `/app/uploads/`

*(Chỉ chạy thêm nếu chuyển sang project Supabase mới và cần lưu dự phòng trên Storage bucket mới:)*

```powershell
npm run media:restore-supabase
```

**Rollback Bước 3:** Nếu thiếu hoặc sai quyền thư mục trên đĩa, ứng dụng vẫn tự fallback `307` cho ảnh legacy (hoặc Signed URL cho Supabase Storage khi cấu hình); giữ bản sao dự phòng 3 thư mục trên server cũ trước khi xóa.

### Bước 4 `[WRITE]`: Khởi tạo Admin *(chỉ khi dùng project Supabase Auth mới)*

Nếu đích là project Supabase Auth mới chưa có tài khoản đăng nhập trong `auth.users`:

```powershell
$env:CMS_BOOTSTRAP_ADMIN_EMAIL='admin@cic.com.vn'
$env:CMS_BOOTSTRAP_ADMIN_PASSWORD='<mat-khau-manh-toi-thieu-16-ky-tu>'
npm run bootstrap:cms-admin
```

**Rollback Bước 4:** Xóa hoặc khóa tài khoản vừa tạo trong CMS `/cms/users` hoặc Supabase Dashboard → Authentication.

### Bước 5 `[WRITE]`: Build & Khởi chạy Next.js Production

Tại thư mục gốc trên server Production (sau khi đã cấu hình đủ `.env`):

```powershell
npm ci
npm run check:env
npm run build
npm run start
```

*(Nếu dùng `pm2` hoặc `systemd` / Docker container, chạy `npm run build` trong bước build image và khởi chạy process bằng `npm run start` lắng nghe cổng `3000`.)*

**Rollback Bước 5:** Giữ lại release tag / thư mục `.next` của bản ổn định liền trước (hoặc `git checkout <commit-truoc> && npm run build && pm2 restart ...`) để khôi phục dịch vụ ngay lập tức.

---

## 7. Kiểm tra xác nhận sau triển khai (Verify It Worked)

1. **Kiểm tra cấu trúc DB (`68` bảng trong `cic_web`, `0` bảng trong `public`):**
   ```sql
   SELECT table_schema, COUNT(*) AS table_count
   FROM information_schema.tables
   WHERE table_type = 'BASE TABLE' AND table_schema IN ('cic_web', 'public')
   GROUP BY table_schema;
   ```
2. **Kiểm tra hệ thống & tệp tải cục bộ:**
   ```powershell
   npm run check:cms-production
   npm run media:verify-downloads
   ```
3. **Kiểm tra các endpoint HTTP thực tế trên domain đích (`200` / `307` hợp lệ, không `500`):**
   - `GET /`, `GET /en`, `GET /news`, `GET /en/news`, `GET /events`, `GET /en/events`, `GET /products`, `GET /services`, `GET /projects` → **HTTP 200**, ảnh và thứ tự bài mới nhất hiển thị đúng.
   - `GET /api/media/1` → **HTTP 200** trực tiếp từ đĩa (`uploads/cms-media/`) hoặc **HTTP 307** Signed URL (Supabase).
   - `GET /images/news/2026/12/original/...` và `GET /upload_images/images/...` → **HTTP 200**.
   - `GET /cms/login` → **HTTP 200** (đăng nhập thử và kiểm tra `/cms/email-templates?tab=logs`, `/cms/settings`).
   - `GET /sitemap.xml` và `GET /robots.txt` → Có đủ `Disallow: /cms`, `Disallow: /api/`, `Disallow: /index.php`.

---

## 8. Xử lý sự cố thường gặp (Symptom-First Troubleshooting)

### Kết nối DB báo lỗi SSL trên PostgreSQL cục bộ / VPS / Docker
- **Symptom:** `PostgresError: The server does not support SSL connections` hoặc handshake timeout khi trỏ tới `postgres:5432` / `localhost:5433`.
- **Cause:** Server Postgres đích không bật TLS nhưng chuỗi kết nối thiếu `?sslmode=disable` hoặc đang bật `DB_SSL=require`.
- **Fix:** Thêm `?sslmode=disable` vào `DATABASE_URL` hoặc đặt `DB_SSL=disable`.

### Seed báo lỗi `schema "auth" does not exist` hoặc `role "authenticated" does not exist`
- **Symptom:** `psql` dừng khi chạy `db:seed-production` trên PostgreSQL thuần không có Supabase.
- **Cause:** Dùng file `production_seed_full.sql` cũ được export trước khi có guard `$supabase_rbac$`.
- **Fix:** Cập nhật repo mới nhất rồi chạy lại `npm run db:export-seed` (bản mới đã bọc toàn bộ Supabase RBAC/RLS/Storage trong `DO $supabase_rbac$`), sau đó chạy lại `npm run db:seed-production`.

### Seed trên Windows bị lỗi font tiếng Việt hoặc lỗi cú pháp `psql`
- **Symptom:** Tiếng Việt lưu vào DB bị lỗi ký tự sau khi nạp bằng `psql` trên Windows.
- **Cause:** Codepage mặc định của PowerShell/cmd không phải UTF-8.
- **Fix:** Chạy qua `npm run db:seed-production` (script tự truyền `PGCLIENTENCODING=UTF8`), hoặc đặt `$env:PGCLIENTENCODING='UTF8'` trước khi gọi `psql`.

### Trang `/news` hoặc `/images/...` trả về `404` / mất ảnh / lỗi tải file sản phẩm
- **Symptom:** Card thiếu ảnh hoặc nút tải tài liệu báo không tìm thấy tệp trên server mới.
- **Cause:** Quên copy/mount 3 thư mục gitignored (`images/`, `upload_images/`, `uploads/`) sang server mới.
- **Fix:** Sync đủ 3 thư mục về gốc `/app/`, kiểm tra quyền đọc file và chạy `npm run media:verify-downloads`.
