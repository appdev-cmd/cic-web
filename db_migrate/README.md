# ETL & Database Migration (`cic_web` Schema): MySQL → PostgreSQL / Supabase

Toàn bộ hệ thống `cic-web` sử dụng **schema riêng `cic_web`** (không dùng `public`) gồm **65 bảng chuẩn hóa song ngữ** (0 bảng `*_en`), để có thể dùng chung instance PostgreSQL / Supabase với các hệ thống khác mà không xung đột tên bảng.

---

## 1. Cấu trúc thư mục `db_migrate/`

```text
db_migrate/
├── database.html                                     # Tài liệu & trình xuất schema PostgreSQL (schema cic_web)
├── cic14005_cic_fs.sql                               # Dump MySQL nguồn (không commit lên Git)
├── cic14005_cic_fs_schema_moi_postgresql_PATCHED.sql # Schema PostgreSQL đích hoàn chỉnh (65 bảng + Index + Trigger + RLS)
├── config.py                                         # Đọc cấu hình kết nối từ .env.local
├── generate_manifest.py                              # Sinh manifest.json từ schema PostgreSQL + MySQL local
├── manifest.json                                     # Cấu hình ánh xạ bảng/cột tự động
├── export_sql.py                                     # Xuất dữ liệu từ MySQL sang export_data.sql
├── unified_en_merger.py                              # Hợp nhất dữ liệu tiếng Anh fs_*_en vào các cột *_en / locale='en'
├── import_to_postgres.py                             # Import schema + data vào PostgreSQL bằng psql (--single-transaction)
├── export_data.sql                                   # Dữ liệu PostgreSQL (không commit lên Git)
├── production_seed_full.sql                          # File SQL trọn gói (Schema + 100% Data + Sequences + RLS) cho Production
└── production_data_only.sql                          # File SQL chỉ chứa Data + Sequences của toàn bộ 65 bảng
```

---

## 2. Xuất & Seed toàn bộ dữ liệu hiện tại lên Production / Supabase chính thức

Sau khi chỉnh sửa nội dung, cấu hình CMS hoặc chạy migrate ở local, dùng 2 lệnh sau tại thư mục gốc dự án:

### Bước 1 — Xuất toàn bộ dữ liệu hiện tại từ schema `cic_web` ra file SQL
```powershell
npm run db:export-seed
```
Lệnh này kết nối tới schema `cic_web` và xuất toàn bộ **65 bảng** (bao gồm dữ liệu sản phẩm, tin tức, sự kiện, dịch vụ, dự án, cấu hình Page Builder, biểu mẫu, CTA, mẫu email, phân quyền RBAC, menu, cài đặt hệ thống) ra:
- `db_migrate/production_seed_full.sql`: Gồm đầy đủ `CREATE SCHEMA IF NOT EXISTS "cic_web"`, 65 bảng, toàn bộ dữ liệu, đồng bộ sequence ID, trigger và Row Level Security (RLS).
- `db_migrate/production_data_only.sql`: Chỉ gồm dữ liệu `INSERT` theo đúng thứ tự khóa ngoại (FK) và đồng bộ sequence.

### Bước 2 — Seed lên database Production / Supabase chính thức
Trỏ `DATABASE_URL` tới database đích (hoặc chạy trực tiếp bằng `psql`) và thực thi:
```powershell
npm run db:seed-production
```
Hoặc chạy bằng `psql`:
```powershell
psql "$env:DATABASE_URL" --single-transaction -v ON_ERROR_STOP=1 -f db_migrate/production_seed_full.sql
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
