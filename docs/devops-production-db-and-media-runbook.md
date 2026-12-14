# DevOps Runbook: Production Database & Hybrid Local + Supabase Media

> Tài liệu vận hành cho đội ngũ DevOps khi **backup / xuất dữ liệu mới nhất**, **reset hoặc chuyển đổi instance PostgreSQL / Supabase mới**, và **triển khai song song media cục bộ + Supabase Storage**.

---

## 1. Kiến trúc Media Hybrid (Chạy song song Local & Supabase)

Toàn bộ tài nguyên ảnh, PDF và file đính kèm của `cic-web` được phục vụ theo cơ chế **ưu tiên ổ đĩa cục bộ (Local Disk) trước, fallback sang Cloud/Origin sau**:

| Loại tài nguyên | Thư mục Local (từ root dự án) | Route phục vụ trong Next.js | Cơ chế Hybrid / Fallback |
| --- | --- | --- | --- |
| Ảnh & file legacy (tin tức, sản phẩm, sự kiện, upload_file) | `images/` (hoặc `public/images/`) | `GET /images/[...path]` | Đọc trực tiếp từ đĩa cứng (`200 OK`). Nếu không có file local (VD: deploy serverless thiếu mount), redirect `307` về `https://www.cic.com.vn/images/...`. |
| Ảnh nhúng CKEditor legacy | `upload_images/` (hoặc `public/upload_images/`) | `GET /upload_images/[...path]` | Đọc trực tiếp từ đĩa cứng (`200 OK`). Nếu thiếu ở local, redirect `307` về `https://www.cic.com.vn/upload_images/...`. |
| Media CMS & Supabase Storage (`cms-media`) | `uploads/cms-media/` (hoặc `public/uploads/cms-media/`) | `GET /api/media/[id]` và `GET /uploads/[...path]` | **Ưu tiên 1:** Đọc trực tiếp file đã tải về tại `uploads/cms-media/<storage_path>` (`200 OK`, không tốn băng thông/call tới Supabase Storage).<br>**Ưu tiên 2:** Nếu file mới upload chưa tải về local, tự động ký Signed URL từ Supabase Storage (`307`). |

> [!IMPORTANT]
> Cả 3 thư mục `images/`, `upload_images/` và `uploads/` tại gốc repo đều được khai báo trong `.gitignore` vì dung lượng nhị phân lớn. Khi triển khai lên server/container mới, DevOps **cần mount volume (hoặc sync)** 3 thư mục này vào thư mục gốc ứng dụng (`/app/images`, `/app/upload_images`, `/app/uploads`).

---

## 2. Lệnh NPM có sẵn

| Lệnh | Mục đích | Kết quả đầu ra |
| --- | --- | --- |
| `npm run media:export-local` | Tải toàn bộ file đang hoạt động (`deleted_at IS NULL`) trong bucket `cms-media` (bao gồm `variants` và `versions`) từ Supabase Storage về ổ đĩa cục bộ. Hỗ trợ `--force` để ghi đè lại toàn bộ. | `uploads/cms-media/**` + `uploads/cms-media/manifest.json` |
| `npm run media:verify-downloads` | Kiểm tra toàn vẹn 100% file đính kèm nội bộ của `cic_products` & `cic_news` đang xuất bản đều tồn tại và không rỗng trên đĩa cục bộ (`images/`, `upload_images/`, `uploads/cms-media/`). | Báo cáo số lượng file kiểm tra & thoát mã lỗi nếu thiếu file |
| `node scripts/sync-legacy-download-files.mjs` | Đồng bộ 7 tệp bộ cài & HDSD legacy (`/download/TienIch/...` và `rdwdemov6setup.exe`) từ `www.cic.com.vn` về ổ đĩa cục bộ (`images/upload_file/legacy_tienich/`). | 7 tệp local phục vụ trực tiếp qua `/images/upload_file/legacy_tienich/...` |
| `node scripts/sync-legacy-mysql-delta.mjs` | Đồng bộ delta bản ghi & ảnh mới từ dump MySQL `db_migrate/cic14005_cic_fs.sql` sang PostgreSQL `cic_web` (hỗ trợ `--dry-run`, không ghi đè Page Builder/CMS/dữ liệu đã làm sạch). | Cập nhật/thêm tin tức, sản phẩm, sự kiện EN, liên hệ + tải ảnh về `images/` & `upload_images/` |
| `npm run db:export-seed` | Xuất toàn bộ **68 bảng** trong schema `cic_web` (`public` = 0 bảng), triggers, RLS (tự bỏ qua trên PostgreSQL thuần) và đồng bộ lại sequence ID. | `db_migrate/production_seed_full.sql` (Schema + Data + RLS) và `db_migrate/production_data_only.sql` |
| `npm run db:export-production` | **Chạy trọn gói** `media:export-local` rồi đến `db:export-seed` (dùng trước khi reset hoặc chuyển DB). | Đầy đủ media local + gói SQL production |
| `npm run db:seed-production` | Nạp `db_migrate/production_seed_full.sql` vào DB đích (Supabase hoặc PostgreSQL thuần / Docker) qua `psql --single-transaction`. | DB mới có toàn bộ 68 bảng trong `cic_web` + dữ liệu + sequences |
| `npm run media:restore-supabase` | *(Tùy chọn)* Upload ngược toàn bộ `uploads/cms-media/` lên bucket `cms-media` của Supabase project mới (tự tạo bucket nếu chưa có, hỗ trợ `--upsert`). | Bucket `cms-media` trên Supabase mới |

---

## 3. Quy trình Xuất dữ liệu trước khi Reset / Chuyển Server (Backup Source)

Đảm bảo `.env.local` đang trỏ tới DB & Supabase nguồn (`DATABASE_URL`, `DB_SCHEMA=cic_web`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`):

```powershell
# 1. Tải toàn bộ ảnh trên Supabase Storage về uploads/cms-media/ + xuất SQL 66 bảng
npm run db:export-production
```

Sau khi chạy xong, kiểm tra nhanh:
- `uploads/cms-media/manifest.json` có `"failed": 0`.
- `db_migrate/production_seed_full.sql` và `db_migrate/production_data_only.sql` đã được tạo với timestamp mới nhất.
- *(Nếu cần đồng bộ thêm ảnh legacy phát sinh trên site cũ, đảm bảo giữ đồng bộ 2 thư mục `images/` và `upload_images/`).*

---

## 4. Quy trình Reset & Khôi phục lên Production / Supabase Mới

### Bước 1: Tạo & nạp dữ liệu cho PostgreSQL thuần (VPS / Docker) hoặc Supabase mới

1. Toàn bộ 68 bảng của ứng dụng (bao gồm `cic_email_logs` và `cic_system_integrations`) đều nằm thống nhất trong schema `cic_web` (`0` bảng trong `public`).
2. Kết nối PostgreSQL ([src/server/db/postgres.ts](../src/server/db/postgres.ts) và [scripts/lib/pg-connection.mjs](../scripts/lib/pg-connection.mjs)) tự động tắt SSL khi host là `localhost` / `127.0.0.1` / `host.docker.internal` / `postgres` / `db` hoặc có `?sslmode=disable` (hoặc `DB_SSL=disable`), và giữ `ssl: 'require'` cho Supabase / Cloud Postgres.
3. Khối RBAC/RLS/Storage trong `production_seed_full.sql` được bọc trong guard `DO $supabase_rbac$` (chỉ chạy khi tồn tại schema `auth` và roles Supabase), nên nạp sạch trên PostgreSQL 17/18 thuần mà không báo lỗi.

Cập nhật `.env` (hoặc truyền biến môi trường `DATABASE_URL` trỏ tới DB mới — script chỉ tự động đổi cổng pooler `:6543/` sang direct `:5432/` nếu URL chứa `.pooler.supabase.com`):

```powershell
# Nạp Schema cic_web (68 bảng) + Toàn bộ Data + Sequences (atomic transaction)
npm run db:seed-production
```

*(Hoặc chạy test nhanh trên cụm PostgreSQL thuần cục bộ / Docker cổng `5433` mà không sửa `.env.local`:)*

```powershell
$env:DATABASE_URL='postgresql://postgres@127.0.0.1:5433/cic_web_test?sslmode=disable'
npm run db:seed-production

$env:DATABASE_URL='postgresql://postgres@127.0.0.1:5433/cic_web_test?sslmode=disable'
$env:DB_SCHEMA='cic_web'
npm run dev
```

*(Hoặc chạy trực tiếp bằng `psql` nếu server không cài Node `devDependencies`:)*

```bash
psql "$DATABASE_URL" --single-transaction -v ON_ERROR_STOP=1 -f db_migrate/production_seed_full.sql
```

> [!CAUTION]
> Nếu bạn đang **reset hoàn toàn** một schema `cic_web` cũ đã có dữ liệu trên DB đích, hãy chạy `DROP SCHEMA IF EXISTS cic_web CASCADE;` trước khi chạy `npm run db:seed-production` để tránh lẫn dữ liệu cũ. Nếu chỉ muốn cập nhật bổ sung mà giữ dữ liệu cũ, không `DROP SCHEMA`.

### Bước 2: Đồng bộ thư mục ảnh Local lên Server Production

Copy hoặc mount volume 3 thư mục media từ máy build/backup sang thư mục chạy ứng dụng của server production:

- `./images/` → `/app/images/`
- `./upload_images/` → `/app/upload_images/`
- `./uploads/` → `/app/uploads/`

Với cách này:
1. Toàn bộ ảnh legacy (`/images/...`, `/upload_images/...`) phục vụ ngay với **HTTP 200 từ ổ cứng**.
2. Toàn bộ ảnh CMS cũ đã lưu với đường dẫn `/api/media/[id]` trong DB (`cic_media_assets`) cũng đọc trực tiếp từ `uploads/cms-media/...` với **HTTP 200 từ ổ cứng**, kể cả khi tắt/reset Supabase Storage cũ.

### Bước 3 *(Tùy chọn)*: Kích hoạt song song Supabase Storage cho upload mới

Nếu trên môi trường Production mới bạn tiếp tục dùng CMS để upload ảnh mới lên Supabase Storage:

1. Cập nhật `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` của project Supabase mới trong biến môi trường server.
2. Nếu muốn đẩy sẵn các file cũ lên bucket `cms-media` của project mới để dự phòng cho môi trường stateless/serverless:
   ```powershell
   npm run media:restore-supabase
   ```
3. Từ thời điểm này hệ thống chạy ở chế độ **Hybrid hoàn chỉnh**:
   - Ảnh đã tải về local đọc trực tiếp qua disk (`200 OK`).
   - Ảnh mới upload từ CMS lưu lên bucket `cms-media` của Supabase mới và tự động phục vụ qua `/api/media/[id]` (hoặc `/uploads/cms-media/...`). Khi chuẩn bị cho lần migrate tiếp theo, chỉ cần chạy lại `npm run db:export-production`.

---

## 5. Checklist Kiểm tra sau Triển khai (Post-Deploy Verification)

```powershell
# Kiểm tra kết nối DB, schema, RLS và cấu hình cơ bản
npm run check:cms-production
```

Kiểm tra nhanh các endpoint HTTP trên domain mới:
- `GET /api/media/1` → Trả về **HTTP 200** trực tiếp (nếu có `uploads/cms-media/` local) hoặc **HTTP 307** signed URL (nếu chạy thuần cloud Supabase).
- `GET /uploads/cms-media/<storage_path>` → **HTTP 200**.
- `GET /images/news/2026/12/original/...` và `GET /upload_images/images/...` → **HTTP 200**.
- `GET /sitemap.xml` và `GET /robots.txt` → Trả về đủ `Disallow: /cms`, `Disallow: /api/`, `Disallow: /index.php`.
