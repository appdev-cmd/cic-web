# ETL & Database Migration (`cic_web` Schema): MySQL → PostgreSQL / Supabase

Toàn bộ hệ thống `cic-web` sử dụng **schema riêng `cic_web`** (không dùng `public` — `0` bảng ứng dụng trong `public`) gồm **68 bảng** (hợp nhất song ngữ VI/EN + CMS Page Builder, Forms, CTAs, Email templates/logs, System integrations, Analytics), để có thể dùng chung instance PostgreSQL thuần hoặc Supabase mà không xung đột tên bảng.

---

## 1. Cấu trúc thư mục `db_migrate/`

```text
db_migrate/
├── database.html                                     # Tài liệu & trình xuất schema PostgreSQL (schema cic_web)
├── cic14005_cic_fs.sql                               # Dump MySQL nguồn (không commit lên Git)
├── cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql # Schema PostgreSQL đích hoàn chỉnh (68 bảng + Index + Trigger + Supabase-guarded RLS)
├── config.py                                         # Đọc cấu hình kết nối từ .env.local
├── generate_manifest.py                              # Sinh manifest.json từ schema PostgreSQL + MySQL local
├── manifest.json                                     # Cấu hình ánh xạ bảng/cột tự động
├── export_sql.py                                     # Xuất dữ liệu từ MySQL sang export_data.sql
├── unified_en_merger.py                              # Hợp nhất dữ liệu tiếng Anh fs_*_en vào các cột *_en / locale='en'
├── import_to_postgres.py                             # Import schema + data vào PostgreSQL bằng psql (--single-transaction)
├── export_data.sql                                   # Dữ liệu PostgreSQL (không commit lên Git)
├── production_seed_full.sql                          # File SQL trọn gói (Schema + 100% Data + Sequences + RLS) cho Production
└── production_data_only.sql                          # File SQL chỉ chứa Data + Sequences của toàn bộ 68 bảng
```

---

## 2. Xuất & Seed toàn bộ dữ liệu + Media Hybrid (Local & Supabase) lên Production

> Xem hướng dẫn đầy đủ quy trình vận hành song song DB + Local Media + Supabase cho DevOps tại: [docs/devops-production-db-and-media-runbook.md](../docs/devops-production-db-and-media-runbook.md)

Sau khi chỉnh sửa nội dung, cấu hình CMS hoặc upload ảnh mới lên Supabase Storage, dùng các lệnh sau tại thư mục gốc dự án:

### Bước 1 — Tải ảnh từ Supabase về Local & Xuất toàn bộ Database (`68` bảng)
```powershell
npm run db:export-production
```
*(Lệnh trên gộp `npm run media:export-local && npm run db:export-seed`)*:
- `media:export-local`: Tải toàn bộ file đang hoạt động trong bucket `cms-media` (bao gồm `variants` & `versions`) về `uploads/cms-media/` và tạo `uploads/cms-media/manifest.json`. Route `/api/media/[id]` và `/uploads/[...path]` ưu tiên đọc file từ thư mục local này (`200 OK`) trước khi fallback về Supabase Storage.
- `db:export-seed`: Xuất toàn bộ **68 bảng** trong schema `cic_web` (tin tức, sản phẩm, sự kiện, dịch vụ, dự án, Page Builder, biểu mẫu, CTA, mẫu email, nhật ký gửi email, cấu hình tích hợp hệ thống, RBAC, menu, redirect SEO, media metadata, First-Party Analytics) ra:
  - `db_migrate/production_seed_full.sql`: Gồm đầy đủ `CREATE SCHEMA IF NOT EXISTS "cic_web"`, 68 bảng, toàn bộ dữ liệu, đồng bộ sequence ID, trigger và Supabase-only RLS guard (`DO $supabase_rbac$`, tương thích cả PostgreSQL thuần lẫn Supabase).
  - `db_migrate/production_data_only.sql`: Chỉ gồm dữ liệu `INSERT` theo đúng thứ tự khóa ngoại (FK) và đồng bộ sequence.

### Bước 2 — Seed lên database Production (PostgreSQL thuần / Docker hoặc Supabase mới)
Trỏ `DATABASE_URL` tới database đích (auto tắt SSL với `localhost` / `127.0.0.1` / `sslmode=disable`) và thực thi:
```powershell
npm run db:seed-production
```
Hoặc chạy bằng `psql`:
```powershell
psql "$env:DATABASE_URL" --single-transaction -v ON_ERROR_STOP=1 -f db_migrate/production_seed_full.sql
```

*(Để đồng bộ bổ sung tin tức/sản phẩm/sự kiện EN/liên hệ mới nhất từ dump MySQL host cũ `db_migrate/cic14005_cic_fs.sql` mà không ghi đè dữ liệu CMS: chạy `node --env-file=.env.local scripts/sync-legacy-mysql-delta.mjs --dry-run` rồi chạy bỏ `--dry-run`.)*

### Bước 3 — Đồng bộ thư mục ảnh Local (và tùy chọn Restore Supabase Storage)
- Copy/mount 3 thư mục `images/`, `upload_images/`, `uploads/` vào thư mục gốc ứng dụng trên server Production để ảnh luôn phục vụ trực tiếp từ ổ đĩa (`200 OK`).
- *(Tùy chọn)* Nếu muốn nạp ngược `uploads/cms-media/` lên bucket `cms-media` của project Supabase mới:
  ```powershell
  npm run media:restore-supabase
  ```

---

## 3. Quy trình chạy lại ETL từ file MySQL gốc `cic14005_cic_fs.sql`

Khi có bản dump MySQL mới `db_migrate/cic14005_cic_fs.sql`:

1. **Nạp `cic14005_cic_fs.sql` vào MySQL local (`cic14005_cic_fs`).**
2. **Sinh manifest & xuất dữ liệu sang PostgreSQL (`cic_web`):**
   ```powershell
   Set-Location db_migrate
   python generate_manifest.py
   python export_sql.py
   python import_to_postgres.py --schema cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql --data export_data.sql
   Set-Location ..
   ```
3. **Xuất lại gói seed tổng hợp:**
   ```powershell
   npm run db:export-seed
   ```
