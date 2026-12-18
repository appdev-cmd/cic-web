-- ============================================================
-- Schema PostgreSQL da VA (PATCHED) - cic14005_cic_fs
-- Dua tren ban goc + ket qua kiem tra du lieu that (Phase 0)
-- ============================================================
-- CHANGELOG so voi ban goc (FINAL - da gop toan bo cac dot ra soat):
--
-- [Dot 10 (Clean-Slate VI/EN Unification) - Hop nhat 23 cap bang VI/EN ve 65 bang chuan (0 bang *_en)]
--  - Mo hinh 1 (19 cap -> 19 bang): Gop cung thuc the tren 1 dong + them cot *_en cho 12 bang thuc the
--    (cic_products_categories, cic_news_categories, cic_products_types, cic_application, cic_manufactories,
--     cic_menus_groups, cic_config, cic_config_modules, cic_business, cic_services, cic_projects, cic_products)
--    va dung chung 7 bang quan he N-N / anh san pham (cic_products_images, cic_products_categories_rel,
--     cic_products_applications_rel, cic_products_related_rel, cic_services_products_rel,
--     cic_projects_products_rel, cic_projects_services_rel).
--  - Mo hinh 2 (4 cap -> 4 bang): Gop ban ghi doc lap vao 1 bang + cot locale IN ('vi','en')
--    cho cic_news, cic_event, cic_menus_items, cic_contact.
--  - Loai bo 91 dong stub san pham, 3 dong stub ung dung, 659 dong anh san pham trung lap,
--    163 bai tin tieng Viet copy thua trong fs_news_en va 4 su kien tieng Viet copy thua trong fs_event_en.
--
-- [Dot 9 (2026-10-22) - Don dep tan goc Bang, Cot & Ban ghi Legacy khong su dung]
--  - Loai bo 65 bang legacy khong con truy van trong codebase Next.js (giu 88 bang: 37 bang ke thua + 51 bang moi Schema Delta).
--  - Xoa 507 cot PHP/CMS cu du thua tren 37 bang ke thua (305 cot rong 100% + 202 cot cu khong truy van), giu lai 709 cot.
--  - Xoa 81 dong quyen legacy (id < 100) trong cic_permission_tasks, 26 dong stub mo coi trong cic_users, 1 dong stub trong cic_products[_en].
--
-- [Dot 1 - Phase 0: doi chieu du lieu that voi schema thiet ke]
--  1. [FIX] Xoa cot "sub_name" trong bang products - khong co
--     nguon du lieu trong fs_products goc (map sai/hu cau).
--  2. [FIX] Xoa cot "other_languages" trung lap trong bang
--     products - cung nguon fs_products.other_languages1 nhu
--     cot "other_languages1" da co san ben canh.
--  3. [FIX] products_translations.title: chi lay tu fs_products
--     (vi). fs_products_en KHONG co cot title trong schema cu.
--  4. [BO SUNG] config_modules_translations: them 2 cot bi thieu
--     o ban thiet ke truoc - value_seo_keyword, value_seo_description.
--  5. [BO SUNG] Them CONSTRAINT UNIQUE(entity_id, locale) THAT
--     (khong chi la comment) cho toan bo 31 bang *_translations.
--  6. [BO SUNG] Them ham + trigger auto-update THAT cho 39 cot
--     edited_time/updated_time - ban goc chi ghi chu de xuat.
--
-- [Dot 2 - Sua loi generator sinh SQL Postgres (buildNewSQL)]
--  7. [FIX] Loi lap toan bo cot trong MOI bang: out.push(lines) bi
--     goi 2 lan (truoc va sau doan them CONSTRAINT UNIQUE cho bang
--     *_translations) -> khien SQL cu khong the chay duoc. Da xoa
--     lan push thua.
--  8. [FIX] Loi thieu dau phay truoc CONSTRAINT UNIQUE(entity_id,
--     locale) o ca 31 bang *_translations - logic cu chi check
--     check endsWith dau phay tren dong co comment cuoi dong nen luon sai.
--  9. [FIX] 30 dong CREATE INDEX tro sai cot (mang indexDefinitions
--     go tay bi nham ten bang/cot). Da BO HOAN TOAN mang go tay,
--     thay bang co che tu suy ra index (FK-candidate + cot alias)
--     TRUC TIEP tu du lieu cot/comment luc build bang - dam bao
--     ten bang/cot luon khop 100% voi CREATE TABLE, khong the lech
--     tay nua ve sau.
--
-- [Dot 3 - Bao cao audit doi chieu voi code PHP + du lieu MySQL that]
-- 10. [BO SUNG] Don sentinel parent_id=0->NULL + them FK tu tham
--     chieu (self-reference, ON DELETE SET NULL) cho 6 bang cay
--     phan cap: areas, menus_admin, menus_items, contents_categories,
--     news_categories, products_categories.
-- 11. [BO SUNG] them FK tu tham chieu products_categories.root_id
--     (goc cua cay danh muc, tach rieng voi parent_id).
-- 12. [BO SUNG] Tach quan he N-N products.category_id (CSV, da xac
--     nhan 274/274 dong la CSV that) sang bang trung gian moi
--     products_categories_rel - dung bang do cho moi truy van/rang
--     buoc moi, giu nguyen cot cu (varchar) de tuong thich nguoc.
-- 13. [FIX] Ep kieu + gan FK CHUAN cho products.types_id (varchar->
--     integer, REFERENCES products_types(id)) va extends_items.group_id
--     (REFERENCES extends_groups(id)) - du lieu da kiem tra khong rac.
-- 14. [FIX] Doi ten wards.districts_id -> district_code va
--     order.discount_id -> discount_code KHONG duoc ap dung vi trung
--     voi cot discount_code da co san trong order - GIU NGUYEN ten
--     goc discount_id, chi ghi chu ro day khong phai khoa ngoai that.
-- 15. [BO SUNG] Khoi phuc ~19-28 cot LEGACY/RESERVED theo nguyen tac
--     "Preserve First" thay vi xoa thang - danh dau ro muc do du
--     thong tin va uu tien xac nhan (xem tung cot ⚠️ THIEU BANG THAM
--     CHIEU / LEGACY trong CREATE TABLE ben duoi).
-- 16. [BO SUNG] Danh dau CAN XAC NHAN NGHIEP VU cho services.category_id
--     va products_incentives.product_incenty_id (du lieu qua it/bat
--     thuong de tu quyet dinh).
--
-- [Dot 4 - Ra soat NOT hoan chinh toan bo cot *_id con lai (lan nay)]
-- 17. [BO SUNG] Ra soat toan bo 51 cot con lai dang o dang placeholder
--     "can khai bao REFERENCES tuong minh" (chua duoc xu ly trong Dot 3):
--       - 37 cot: gan FK CHUAN (REFERENCES ro rang, bang dich xac dinh
--         khong mo ho, rui ro nghiep vu thap) - xem tung dong "✅ FK
--         CHUAN" trong CREATE TABLE ben duoi.
--       - 2 cot (menus_createlink.parent_id, news_keyword.new_id): bang
--         dich CO TON TAI nhung lech kieu du lieu (varchar vs integer)
--         -> danh dau "🔧 CAN EP KIEU truoc khi gan FK", CHUA tu y ep.
--       - 2 cot (tables.foreign_id, products_tables.foreign_id): FK
--         DONG (bang dich xac dinh runtime qua cot foreign_tablename) -
--         Postgres khong ho tro FK dong -> giu nguyen khong FK.
--       - 4 cot session_id (products_images, order, image, image_images):
--         xac dinh day la session id TAM THOI, KHONG phai khoa ngoai
--         that -> ghi chu ro, khong gan FK.
--       - 2 cot (image.category_id, image_images.category_id): xac nhan
--         KHONG co bang danh muc "image_categories" trong ca MySQL goc
--         lan schema moi -> "⚠️ THIEU BANG THAM CHIEU" that su.
--       - 4 cot (banners.order_id, banners.user_id, products_filters_
--         values.record_id, products_filters_values.category_id): co
--         NHIEU HON 1 bang dich kha di, khong tu doan vi thuoc vung
--         rui ro cao (Don hang/Banner thuong mai) -> "⚠ CAN XAC NHAN
--         NGHIEP VU", giu nguyen khong FK cho den khi co xac nhan.
-- 18. [RENAME] Doi ten 2 bang tieng Viet sang tieng Anh de dong bo quy
--     uoc dat ten toan schema: khuvuc -> regions, khuvuc_translations
--     -> regions_translations (bang goc MySQL van la fs_khuvuc, xem cot
--     oldref). LUU Y: business.khuvuc / business.khuvuc_name la TEN COT
--     (khong phai ten bang) nen KHONG doi trong dot nay - can ra soat
--     rieng neu muon dong bo triet de ten cot tieng Viet con lai.
--
-- [Dot 5 - Ra soat doi chieu toan bo 103 bang: 54 cot _id chua co FK +
--          77 REFERENCES da co, doi chieu voi danh sach bang that]
-- 19. [FIX - LOI THAT] regions_translations.entity_id con sot
--     REFERENCES khuvuc(id) (ten bang cu, TRUOC khi doi ten sang
--     "regions" o Dot 4 muc 18) -> FK tro toi bang KHONG TON TAI.
--     Da sua thanh REFERENCES regions(id) ON DELETE CASCADE. Day la
--     loi that duy nhat tim thay sau khi doi chieu toan bo 77 FK
--     hien co voi danh sach 103 ten bang that trong schema.
-- 20. [BO SUNG] Hoan thien ghi chu cities.country_id (truoc do van
--     con sot text placeholder cu du da co dau "⚠️ THIEU BANG THAM
--     CHIEU") - dong bo voi quyet dinh da ap dung cho areas.country_id:
--     khong co bang countries, khong FK, can xac nhan nghiep vu.
-- 21. [RENAME] Hoan tat phan da hoan o Dot 4 muc 18: doi ten cot
--     business.khuvuc -> region, business.khuvuc_name -> region_name
--     (tieng Viet -> tieng Anh). Van la chuoi tu do (varchar), CHUA
--     xac nhan co phai tham chieu toi regions(id) hay khong nen chua
--     gan FK.
-- 22. [FIX] Dong bo lai 10 thuoc tinh data-search (dung cho tim kiem
--     tren trang) bi lech so voi ghi chu hien thi thuc te - loi hien
--     thi/tim kiem, khong anh huong SQL export.
-- 23. [XAC NHAN] Ra soat toan bo 54 cot _id chua co REFERENCES: khong
--     con cot nao bi bo sot hoan toan khong co ghi chu - toan bo da
--     duoc phan loai LEGACY/FK dong/session tam/can xac nhan nghiep vu.
--
-- [Dot 6 - Them tien to "cic_" cho toan bo ten bang]
-- 24. [RENAME] Them tien to "cic_" vao truoc TAT CA ten bang trong
--     schema Postgres (VD: address -> cic_address, products ->
--     cic_products). Ap dung dong bo cho: CREATE/DROP TABLE, moi
--     REFERENCES trong CONSTRAINT (FK), CREATE INDEX, va CREATE/DROP
--     TRIGGER. Ten cot giu nguyen, khong doi.
-- 25. [FIX - LOI THAT] indexDefinitions/triggerDefinitions con sot ten
--     bang cu "khuvuc"/"khuvuc_translations" (truoc khi doi ten sang
--     "regions"/"regions_translations" o Dot 4) -> INDEX/TRIGGER tro
--     toi bang khong ton tai. Da sua thanh "regions"/"regions_translations".
--
-- CHUA XU LY trong file nay (thuoc pham vi ETL script, khong phai DDL):
--  - Charset 22 bang latin1 (xac nhan la bug that qua Phase 0,
--    du lieu la UTF-8 bi khai sai latin1) -> xu ly bang cach
--    convert khi export tu MySQL, khong sua trong DDL Postgres.
--  - Chien luoc giu ID cu khi INSERT (OVERRIDING SYSTEM VALUE)
--    deu khong phai remap 92 cot FK -> xu ly trong script ETL.
--  - 9 cot audit (actflg, ctdusr, ctdwks, ctddtm, mdfusr, mdfwks,
--    lstmdf, cdtpgm, mdfpgm) - da xac nhan qua Phase 0 la an toan
--    bo (actflg la hang so "A", con lai gan nhu rong) -> ban thiet
--    ke goc da khong dua cac cot nay vao, giu nguyen.
--  - 12 cot con dang "⚠ CAN XAC NHAN NGHIEP VU" / "🔧 CAN EP KIEU"
--    (xem Dot 4, muc 17) - CAN LICH HOP VOI DEV/NGHIEP VU BAN DAU,
--    khong tu quyet dinh them de tranh sai lech du lieu Don hang/
--    San pham.
-- ============================================================

-- ============================================================
-- Schema MỚI đề xuất (PostgreSQL) — cic14005_cic_fs
-- Xuất tự động từ tài liệu tham chiếu — 2026-11-30
-- ============================================================

-- ============================================================
-- CÁC BẢNG ĐÃ LOẠI BỎ KHỎI SCHEMA POSTGRESQL (99 bảng: 65 bảng legacy Đợt 9 + 11 bảng backup gốc):
--   [ĐỢT 9 - DROP TABLE] cic_address
--   [ĐỢT 9 - DROP TABLE] cic_address_en
--   [ĐỢT 9 - DROP TABLE] cic_areas
--   [ĐỢT 9 - DROP TABLE] cic_cities
--   [ĐỢT 9 - DROP TABLE] cic_cities_en
--   [ĐỢT 9 - DROP TABLE] cic_regions
--   [ĐỢT 9 - DROP TABLE] cic_regions_en
--   [ĐỢT 9 - DROP TABLE] cic_wards
--   [ĐỢT 9 - DROP TABLE] cic_users_permission
--   [ĐỢT 9 - DROP TABLE] cic_users_permission_field
--   [ĐỢT 9 - DROP TABLE] cic_users_permission_fun
--   [ĐỢT 9 - DROP TABLE] cic_permission_field
--   [ĐỢT 9 - DROP TABLE] cic_permission_fun
--   [ĐỢT 9 - DROP TABLE] cic_members
--   [ĐỢT 9 - DROP TABLE] cic_menus_admin
--   [ĐỢT 9 - DROP TABLE] cic_menus_createlink
--   [ĐỢT 10 - GỘP VÀO cic_menus_groups] cic_menus_groups_en
--   [ĐỢT 10 - GỘP VÀO cic_menus_items] cic_menus_items_en
--   [BACKUP GỐC] fs_menus_items_en_bk
--   [ĐỢT 10 - GỘP VÀO cic_config] cic_config_en
--   [ĐỢT 10 - GỘP VÀO cic_config_modules] cic_config_modules_en
--   [ĐỢT 9 - DROP TABLE] cic_blocks
--   [ĐỢT 9 - DROP TABLE] cic_blocks_en
--   [ĐỢT 9 - DROP TABLE] cic_blocks_exist
--   [ĐỢT 9 - DROP TABLE] cic_tables
--   [ĐỢT 9 - DROP TABLE] cic_extends_groups
--   [ĐỢT 9 - DROP TABLE] cic_extends_items
--   [ĐỢT 9 - DROP TABLE] cic_history
--   [ĐỢT 9 - DROP TABLE] cic_hits
--   [ĐỢT 9 - DROP TABLE] cic_languages
--   [ĐỢT 9 - DROP TABLE] cic_languages_contents
--   [ĐỢT 9 - DROP TABLE] cic_languages_tables
--   [ĐỢT 9 - DROP TABLE] cic_languages_text
--   [ĐỢT 9 - DROP TABLE] cic_languages_text_admin
--   [ĐỢT 9 - DROP TABLE] cic_translate_content
--   [ĐỢT 9 - DROP TABLE] cic_contents
--   [ĐỢT 9 - DROP TABLE] cic_contents_en
--   [ĐỢT 9 - DROP TABLE] cic_contents_categories
--   [ĐỢT 9 - DROP TABLE] cic_contents_categories_en
--   [ĐỢT 10 - GỘP VÀO cic_news] cic_news_en
--   [ĐỢT 10 - GỘP VÀO cic_news_categories] cic_news_categories_en
--   [ĐỢT 9 - DROP TABLE] cic_news_keyword
--   [ĐỢT 9 - DROP TABLE] cic_keywords
--   [ĐỢT 10 - GỘP VÀO cic_event] cic_event_en
--   [BACKUP GỐC] fs_contents_en-bk
--   [BACKUP GỐC] fs_news_18052020
--   [BACKUP GỐC] fs_news_categories_copy1
--   [BACKUP GỐC] fs_news_en1
--   [ĐỢT 10 - GỘP VÀO cic_products] cic_products_en
--   [ĐỢT 10 - GỘP VÀO cic_products_categories] cic_products_categories_en
--   [ĐỢT 10 - GỘP VÀO cic_products_categories_rel] cic_products_categories_rel_en
--   [ĐỢT 9 - DROP TABLE] cic_products_fields_groups
--   [ĐỢT 9 - DROP TABLE] cic_products_filters
--   [ĐỢT 9 - DROP TABLE] cic_products_filters_values
--   [ĐỢT 10 - GỘP VÀO cic_products_images] cic_products_images_en
--   [ĐỢT 9 - DROP TABLE] cic_products_incentives
--   [ĐỢT 9 - DROP TABLE] cic_products_price
--   [ĐỢT 9 - DROP TABLE] cic_products_sizes
--   [ĐỢT 9 - DROP TABLE] cic_products_tables
--   [ĐỢT 9 - DROP TABLE] cic_products_tables_en
--   [ĐỢT 10 - GỘP VÀO cic_products_types] cic_products_types_en
--   [ĐỢT 10 - GỘP VÀO cic_manufactories] cic_manufactories_en
--   [ĐỢT 10 - GỘP VÀO cic_products_applications_rel] cic_products_applications_rel_en
--   [ĐỢT 10 - GỘP VÀO cic_products_related_rel] cic_products_related_rel_en
--   [BACKUP GỐC] fs_products_copy1
--   [BACKUP GỐC] fs_products_en_
--   [BACKUP GỐC] fs_manufactories_en_bk
--   [ĐỢT 9 - DROP TABLE] cic_order_items
--   [ĐỢT 9 - DROP TABLE] cic_banners
--   [ĐỢT 9 - DROP TABLE] cic_banners_en
--   [ĐỢT 9 - DROP TABLE] cic_banners_categories
--   [ĐỢT 9 - DROP TABLE] cic_banners_categories_en
--   [ĐỢT 9 - DROP TABLE] cic_slideshow
--   [ĐỢT 9 - DROP TABLE] cic_slideshow_en
--   [ĐỢT 9 - DROP TABLE] cic_slideshow_categories
--   [ĐỢT 9 - DROP TABLE] cic_slideshow_categories_en
--   [BACKUP GỐC] fs_banners_en_
--   [ĐỢT 10 - GỘP VÀO cic_contact] cic_contact_en
--   [ĐỢT 9 - DROP TABLE] cic_contact_enjicad
--   [ĐỢT 9 - DROP TABLE] cic_email
--   [ĐỢT 9 - DROP TABLE] cic_email_en
--   [ĐỢT 9 - DROP TABLE] cic_types_email
--   [ĐỢT 9 - DROP TABLE] cic_types_email_en
--   [ĐỢT 9 - DROP TABLE] cic_onlinesupport
--   [ĐỢT 10 - GỘP VÀO cic_business] cic_business_en
--   [ĐỢT 10 - GỘP VÀO cic_services] cic_services_en
--   [ĐỢT 10 - GỘP VÀO cic_services_products_rel] cic_services_products_rel_en
--   [ĐỢT 9 - DROP TABLE] cic_image
--   [ĐỢT 9 - DROP TABLE] cic_image_en
--   [ĐỢT 9 - DROP TABLE] cic_image_images
--   [ĐỢT 9 - DROP TABLE] cic_image_images_en
--   [ĐỢT 9 - DROP TABLE] cic_video
--   [BACKUP GỐC] fs_image_en_
--   [BACKUP GỐC] fs_image_images_en_
--   [ĐỢT 10 - GỘP VÀO cic_application] cic_application_en
--   [ĐỢT 9 - DROP TABLE] cic_year
--   [ĐỢT 10 - GỘP VÀO cic_projects] cic_projects_en
--   [ĐỢT 10 - GỘP VÀO cic_projects_products_rel] cic_projects_products_rel_en
--   [ĐỢT 10 - GỘP VÀO cic_projects_services_rel] cic_projects_services_rel_en
-- ============================================================

CREATE SCHEMA IF NOT EXISTS "cic_web";
SET search_path TO "cic_web", public;

-- Tài khoản người dùng quản trị hệ thống (đăng nhập, mật khẩu, thông tin cá nhân).
DROP TABLE IF EXISTS "cic_users" CASCADE;
CREATE TABLE "cic_users" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_users.id | Khoá chính tự tăng, dùng identity thay AUTO_INCREMENT.
  "username" varchar(50), -- ← fs_users.username | Tên đăng nhập.
  "password" varchar(255), -- ← fs_users.password | Mật khẩu (đã mã hóa) đăng nhập.
  "fname" varchar(50), -- ← fs_users.fname | Tên (first name).
  "lname" varchar(50), -- ← fs_users.lname | Họ (last name).
  "email" varchar(50), -- ← fs_users.email | Địa chỉ email.
  "phone" varchar(20), -- ← fs_users.phone | Số điện thoại.
  "address" varchar(255), -- ← fs_users.address | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "country" varchar(50), -- ← fs_users.country | Quốc gia.
  "published" boolean, -- ← fs_users.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_users.ordering | Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz, -- ← fs_users.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_users.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "last_visit_time" timestamptz, -- ← fs_users.last_visit_time | Thời điểm truy cập gần nhất.
  "nums_visit" integer, -- ← fs_users.nums_visit | Số lượt truy cập.
  "status_online" boolean, -- ← fs_users.status_online | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "agencies" varchar(255), -- ← fs_users.agencies | Đại lý/chi nhánh liên quan.
  "products_categories" varchar(255), -- ← fs_users.products_categories | Tên/mã danh mục sản phẩm liên kết.
  "news_categories" varchar(255), -- ← fs_users.news_categories | Tên/mã danh mục tin tức liên kết.
  "full_name" varchar(255), -- ← fs_users.full_name | Họ và tên đầy đủ.
  "image" varchar(255), -- ← fs_users.image | Đường dẫn ảnh chính.
  "summary" text, -- ← fs_users.summary | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "account_status" varchar(32) NOT NULL DEFAULT 'active', -- ← — (cột mới) | [MỚI] Trạng thái tài khoản: active / suspended / deactivated / pending_invite. `published` không đủ 4 trạng thái. Backfill: published=true→active, còn lại→deactivated; đồng bộ `published` trong giai đoạn compatibility.
  "two_factor_enabled" boolean NOT NULL DEFAULT false, -- ← — (cột mới) | [MỚI] Cờ bật/tắt 2FA cho tab Bảo mật. Chỉ lưu trạng thái; secret 2FA thuộc lớp xác thực riêng.
  "password_changed_at" timestamptz NULL, -- ← — (cột mới) | [MỚI] Thời điểm đổi mật khẩu gần nhất. Không map vào `updated_time` vì field đó đổi khi sửa cả hồ sơ/quyền.
  "failed_login_attempts" integer NOT NULL DEFAULT 0, -- ← — (cột mới) | [MỚI · ĐỀ XUẤT] Số lần đăng nhập lỗi liên tiếp, phục vụ màn hình audit. Chỉ ghi thật khi backend authentication/lockout được triển khai — hiện là mock.
  "auth_user_id" uuid NULL -- ← — (cột mới) | [MỚI] Liên kết định danh 1-1 tới Supabase Auth (`auth.users.id`).
);

-- Danh mục các tác vụ (task) trong hệ thống dùng để gán quyền.
DROP TABLE IF EXISTS "cic_permission_tasks" CASCADE;
CREATE TABLE "cic_permission_tasks" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_permission_tasks.id | Khoá chính tự tăng, dùng identity thay AUTO_INCREMENT.
  "module" varchar(255), -- ← fs_permission_tasks.module | Tên module chức năng.
  "view" varchar(255), -- ← fs_permission_tasks.view | Lượt xem.
  "_task" varchar(255) NOT NULL, -- ← fs_permission_tasks._task | Tên tác vụ (task) nội bộ.
  "description" varchar(255), -- ← fs_permission_tasks.description | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "ordering" integer, -- ← fs_permission_tasks.ordering | Thứ tự sắp xếp hiển thị.
  "published" boolean NOT NULL, -- ← fs_permission_tasks.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "list_function" text -- ← fs_permission_tasks.list_function | Danh sách chức năng liên quan.
);

-- [BẢNG MỚI] Lịch sử đổi trạng thái tài khoản người dùng.
DROP TABLE IF EXISTS "cic_user_status_history" CASCADE;
CREATE TABLE "cic_user_status_history" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "user_id" integer NOT NULL REFERENCES cic_users(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Người dùng bị đổi trạng thái.
  "previous_status" varchar(32) NULL, -- ← — (bảng mới) | Trạng thái trước khi đổi.
  "new_status" varchar(32) NOT NULL, -- ← — (bảng mới) | Trạng thái sau khi đổi.
  "reason" text NULL, -- ← — (bảng mới) | Lý do đổi trạng thái.
  "changed_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm đổi.
  "changed_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL -- ← — (bảng mới) | Người thực hiện thay đổi.
);

-- [BẢNG MỚI · ĐỀ XUẤT] Sự kiện bảo mật (đăng nhập, khoá tài khoản...).
DROP TABLE IF EXISTS "cic_security_events" CASCADE;
CREATE TABLE "cic_security_events" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "user_id" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người dùng liên quan (nếu có).
  "event_type" varchar(64) NOT NULL, -- ← — (bảng mới) | Loại sự kiện bảo mật.
  "status" varchar(16) NOT NULL, -- ← — (bảng mới) | Kết quả sự kiện.
  "ip_address" inet NULL, -- ← — (bảng mới) | Địa chỉ IP nguồn.
  "user_agent" text NULL, -- ← — (bảng mới) | User agent trình duyệt/thiết bị.
  "details" text NULL, -- ← — (bảng mới) | Chi tiết bổ sung.
  "created_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm phát sinh.
);

-- [BẢNG MỚI] Danh mục vai trò ổn định cho mô hình User → Role → Permission.
DROP TABLE IF EXISTS "cic_roles" CASCADE;
CREATE TABLE "cic_roles" (
-- (unique theo lower(trim(code)) được thêm bằng CREATE UNIQUE INDEX bên dưới, không thể khai báo inline)
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính.
  "code" varchar(100) NOT NULL, -- ← — (bảng mới) | Mã vai trò ổn định.
  "name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên vai trò.
  "description" text NULL, -- ← — (bảng mới) | Mô tả trách nhiệm.
  "status" varchar(16) NOT NULL DEFAULT 'active' CHECK ("status" IN ('active','inactive')), -- ← — (bảng mới) | Trạng thái hoạt động; inactive giữ assignment nhưng không cấp quyền.
  "is_protected" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Vai trò hệ thống được bảo vệ.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL -- ← — (bảng mới) | Người cập nhật.
);

-- [BẢNG MỚI] Quyền trực tiếp của vai trò theo task và hành động.
DROP TABLE IF EXISTS "cic_role_permissions" CASCADE;
CREATE TABLE "cic_role_permissions" (
  "role_id" bigint NOT NULL REFERENCES cic_roles(id) ON DELETE CASCADE, -- ← — (bảng mới) | Vai trò.
  "permission_task_id" integer NOT NULL REFERENCES cic_permission_tasks(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Task quyền do hệ thống quản lý.
  "action" varchar(24) NOT NULL, -- ← — (bảng mới) | Hành động view/create/edit/publish/delete…
  "allowed" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Quyền hiệu lực của vai trò.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người cập nhật.
  CONSTRAINT "pk_cic_role_permissions" PRIMARY KEY ("role_id", "permission_task_id", "action")
);

-- [BẢNG MỚI] Gán vai trò cho người dùng.
DROP TABLE IF EXISTS "cic_user_roles" CASCADE;
CREATE TABLE "cic_user_roles" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính.
  "user_id" integer NOT NULL REFERENCES cic_users(id) ON DELETE CASCADE, -- ← — (bảng mới) | Người dùng được gán.
  "role_id" bigint NOT NULL REFERENCES cic_roles(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Vai trò được gán.
  "assigned_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm gán.
  "assigned_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người thực hiện gán.
  "status" varchar(16) NOT NULL DEFAULT 'active' -- ← — (bảng mới) | Trạng thái assignment.
);

-- Nhóm menu (vị trí hiển thị menu, ví dụ menu chính, menu chân trang).
DROP TABLE IF EXISTS "cic_menus_groups" CASCADE;
CREATE TABLE "cic_menus_groups" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_menus_groups.id / fs_menus_groups_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "published" boolean, -- ← fs_menus_groups.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_menus_groups.ordering | Thứ tự sắp xếp hiển thị.
  "group_name" varchar(255), -- ← fs_menus_groups.group_name + fs_menus_groups_en.group_name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "group_name_en" varchar(255) NULL -- ← fs_menus_groups_en.group_name | [ĐỢT 10 — GỘP VI/EN] Tên nhóm vị trí menu (Tiếng Anh).
);

-- Các mục (item) trong menu hiển thị ngoài website.
DROP TABLE IF EXISTS "cic_menus_items" CASCADE;
CREATE TABLE "cic_menus_items" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_menus_items.id / fs_menus_items_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "show_admin" boolean NOT NULL, -- ← fs_menus_items.show_admin | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "link" varchar(255), -- ← fs_menus_items.link | Đường dẫn liên kết.
  "target" varchar(255), -- ← fs_menus_items.target | Đối tượng đích (ví dụ target của liên kết: _blank, _self).
  "group_id" integer REFERENCES cic_menus_groups(id), -- ← fs_menus_items.group_id | ✅ FK CHUẨN: Bảng đích menus_groups tồn tại rõ ràng trong schema này — khai báo REFERENCES menus_groups(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "ordering" integer NOT NULL, -- ← fs_menus_items.ordering | Thứ tự sắp xếp hiển thị.
  "published" boolean NOT NULL, -- ← fs_menus_items.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "created_time" timestamptz, -- ← fs_menus_items.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_menus_items.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "level" integer, -- ← fs_menus_items.level | Cấp độ/mức độ phân cấp.
  "is_rewrite" boolean NOT NULL, -- ← fs_menus_items.is_rewrite | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "icon" varchar(255), -- ← fs_menus_items.icon | Đường dẫn/tên biểu tượng (icon).
  "parent_id" integer REFERENCES cic_menus_items(id) ON DELETE SET NULL, -- ← fs_menus_items.parent_id | ✅ FK CHUẨN (tự tham chiếu): Bảng đích menus_items chính là bảng này — khai báo REFERENCES menus_items(id) ON DELETE SET NULL. LƯU Ý: nếu dữ liệu cũ dùng sentinel 0 cho "không có cha/gốc", cần dọn 0→NULL trước khi migrate (giống 5 bảng cây phân cấp đã áp dụng: areas, menus_admin, contents_categories, news_categories, products_categories).
  "name" varchar(255), -- ← fs_menus_items.name + fs_menus_items_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(255) NULL, -- ← fs_menus_items_en.name | [ĐỢT 10 — GỘP VI/EN] Nhãn hiển thị mục menu (Tiếng Anh).
  "link_en" varchar(255) NULL, -- ← fs_menus_items_en.link | [ĐỢT 10 — GỘP VI/EN] Đường dẫn URL đích của mục menu trên phiên bản Tiếng Anh (VD: /en/products).
  "display_style" varchar(24) NOT NULL DEFAULT 'dropdown' CHECK (display_style IN ('dropdown', 'mega_menu')), -- Kiểu hiển thị trên desktop của mục menu cấp 1 (dropdown 1 cột hoặc mega_menu đa cột).
  "description" text NULL, -- Mô tả ngắn tùy chọn cho mục con trong Mega Menu (Tiếng Việt).
  "description_en" text NULL, -- Mô tả ngắn tùy chọn cho mục con trong Mega Menu (Tiếng Anh).
  "mega_footer_config" jsonb NULL, -- Cấu hình thanh tiện ích đáy Mega Menu (Tiếng Việt: danh sách link phụ + nút CTA).
  "mega_footer_config_en" jsonb NULL -- Cấu hình thanh tiện ích đáy Mega Menu (Tiếng Anh: danh sách link phụ + nút CTA).
);

-- [BẢNG MỚI] Danh sách trụ sở và chi nhánh theo workspace, có liên hệ và bản đồ riêng.
DROP TABLE IF EXISTS "cic_branches" CASCADE;
CREATE TABLE "cic_branches" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — | Khóa chính.
  "workspace" varchar(5) NOT NULL CHECK (workspace IN ('vi','en')), -- ← — | Workspace độc lập.
  "code" varchar(100) NOT NULL, -- ← — | Mã ổn định.
  "name" varchar(255) NOT NULL, -- ← — | Tên địa điểm.
  "address" text NOT NULL CHECK (btrim(address) <> ''), -- ← — | Địa chỉ.
  "phone" varchar(255) NULL, -- ← — | Điện thoại.
  "email" varchar(255) NULL, -- ← — | Email.
  "fax" varchar(100) NULL, -- ← — | Fax.
  "working_hours" varchar(255) NULL, -- ← — | Giờ làm việc.
  "map_embed_url" text NULL, -- ← — | URL nhúng đã kiểm tra.
  "map_search_query" text NULL, -- ← — | Fallback mở bản đồ.
  "is_head_office" boolean NOT NULL DEFAULT false, -- ← — | Trụ sở chính.
  "published" boolean NOT NULL DEFAULT true, -- ← — | Hiển thị công khai.
  "ordering" integer NOT NULL DEFAULT 0 CHECK (ordering >= 0), -- ← — | Thứ tự.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — | Người tạo.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — | Người cập nhật.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — | Thời điểm cập nhật.
  CONSTRAINT "uq_cic_branches_workspace_code" UNIQUE ("workspace", "code")
);

-- [BẢNG MỚI] Quản lý điều hướng URL (301/302 Redirects) phục vụ SEO và bảo toàn liên kết cũ.
DROP TABLE IF EXISTS "cic_redirects" CASCADE;
CREATE TABLE "cic_redirects" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "source_path" varchar(500) NOT NULL UNIQUE, -- ← — (bảng mới) | Đường dẫn nguồn cần chuyển hướng (bắt đầu bằng /).
  "target_path" varchar(500) NOT NULL, -- ← — (bảng mới) | Đường dẫn đích hoặc URL đầy đủ.
  "status_code" integer NOT NULL DEFAULT 301, -- ← — (bảng mới) | Mã HTTP Redirect (301 Permanent / 302 Temporary).
  "source" varchar(100) NOT NULL DEFAULT 'Thủ công', -- ← — (bảng mới) | Nguồn khởi tạo ('Thủ công', 'Tự động đổi slug', 'Import'...).
  "is_active" boolean NOT NULL DEFAULT true, -- ← — (bảng mới) | Trạng thái kích hoạt rule điều hướng.
  "hit_count" integer NOT NULL DEFAULT 0, -- ← — (bảng mới) | Tổng số lượt truy cập đã được redirect.
  "note" text NULL, -- ← — (bảng mới) | Ghi chú nguyên nhân điều hướng.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo bản ghi.
  "updated_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm cập nhật gần nhất.
);

-- Cấu hình chung của website (tên site, meta, thông tin liên hệ mặc định...).
DROP TABLE IF EXISTS "cic_config" CASCADE;
CREATE TABLE "cic_config" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_config.id / fs_config_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "name" varchar(255) NOT NULL UNIQUE, -- ← fs_config.name / fs_config_en.name | Khoá định danh duy nhất của bản ghi cấu hình, dùng để tra cứu theo tên (ví dụ site_name, site_email...).
  "value" text, -- ← fs_config.value | Giá trị.
  "published" boolean, -- ← fs_config.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer NOT NULL, -- ← fs_config.ordering | Thứ tự sắp xếp hiển thị.
  "title" varchar(255), -- ← fs_config.title + fs_config_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title_en" varchar(255) NULL, -- ← fs_config_en.title | [ĐỢT 10 — GỘP VI/EN] Nhãn mô tả cấu hình (Tiếng Anh).
  "value_en" text NULL -- ← fs_config_en.value | [ĐỢT 10 — GỘP VI/EN] Giá trị cấu hình cho site Tiếng Anh (scope site_english).
);

-- Cấu hình các module/widget hiển thị trên site.
DROP TABLE IF EXISTS "cic_config_modules" CASCADE;
CREATE TABLE "cic_config_modules" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_config_modules.id / fs_config_modules_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "module" varchar(255), -- ← fs_config_modules.module | Tên module chức năng.
  "view" varchar(255), -- ← fs_config_modules.view | Lượt xem.
  "task" varchar(255), -- ← fs_config_modules.task | Tên tác vụ.
  "published" boolean NOT NULL, -- ← fs_config_modules.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" varchar(255), -- ← fs_config_modules.ordering | Thứ tự sắp xếp hiển thị.
  "cache" integer, -- ← fs_config_modules.cache | Dữ liệu/cấu hình cache.
  "title" varchar(255), -- ← fs_config_modules.title + fs_config_modules_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "value_seo_title" varchar(255), -- ← fs_config_modules.value_seo_title + fs_config_modules_en.value_seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "value_seo_keyword" varchar(255) NULL, -- ← — (cột mới) · fs_config_modules.value_seo_keyword | [MỚI] Meta keywords cho route/module (VI). Có trong fs_config_modules, được code cũ ghi/đọc nhưng bị bỏ sót khỏi bản PostgreSQL trước đó.
  "value_seo_description" varchar(255) NULL, -- ← — (cột mới) · fs_config_modules.value_seo_description | [MỚI] Meta description cho route/module (VI). Field legacy dùng thật; bản draft trước chỉ giữ value_seo_title.
  "seo_indexable" boolean NOT NULL DEFAULT true, -- ← — (cột mới) | [MỚI] Cho phép công cụ tìm kiếm lập chỉ mục route/module (VI). `published` là trạng thái cấu hình module, không phải robots index/noindex.
  "title_en" varchar(255) NULL, -- ← fs_config_modules_en.title | [ĐỢT 10 — GỘP VI/EN] Tên hiển thị route SEO (Tiếng Anh).
  "value_seo_title_en" varchar(255) NULL, -- ← fs_config_modules_en.value_seo_title | [ĐỢT 10 — GỘP VI/EN] Meta Title mặc định của route (Tiếng Anh).
  "value_seo_keyword_en" varchar(255) NULL, -- ← fs_config_modules_en.value_seo_keyword | [ĐỢT 10 — GỘP VI/EN] Meta Keywords mặc định của route (Tiếng Anh).
  "value_seo_description_en" varchar(255) NULL, -- ← fs_config_modules_en.value_seo_description | [ĐỢT 10 — GỘP VI/EN] Meta Description mặc định của route (Tiếng Anh).
  "canonical_path" text NULL, -- ← — (cột mới) | Canonical path chuẩn của route (Tiếng Việt).
  "canonical_path_en" text NULL, -- ← — (cột mới) | Canonical path chuẩn của route (Tiếng Anh).
  "facet_templates" jsonb NULL, -- ← — (cột mới) | SEO template theo facet/chi tiết (Tiếng Việt).
  "facet_templates_en" jsonb NULL, -- ← — (cột mới) | SEO template theo facet/chi tiết (Tiếng Anh).
  "updated_at" timestamptz NULL DEFAULT NOW() -- ← — (cột mới) | Thời điểm cập nhật cấu hình SEO gần nhất.
);

-- Tin tức (tiếng Việt).
DROP TABLE IF EXISTS "cic_news" CASCADE;
CREATE TABLE "cic_news" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_news.id / fs_news_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "content" text, -- ← fs_news.content | Nội dung chi tiết (thường là HTML).
  "tags" text, -- ← fs_news.tags | Thẻ gắn với nội dung (dùng để phân loại/tìm kiếm).
  "category_id" integer, -- ← fs_news.category_id | ✅ FK CHUẨN: Bảng đích news_categories tồn tại rõ ràng trong schema này — khai báo REFERENCES news_categories(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "category_alias" varchar(255), -- ← fs_news.category_alias | Alias của danh mục.
  "image" varchar(255), -- ← fs_news.image | Đường dẫn ảnh chính.
  "video" varchar(255), -- ← fs_news.video | Đường dẫn/nội dung video.
  "created_time" timestamptz, -- ← fs_news.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_news.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "show_in_homepage" boolean, -- ← fs_news.show_in_homepage | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "hits" integer NOT NULL, -- ← fs_news.hits | Tổng lượt xem/truy cập.
  "published" boolean, -- ← fs_news.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_news.ordering | Thứ tự sắp xếp hiển thị.
  "display_title" boolean NOT NULL, -- ← fs_news.display_title | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "seo_description" text, -- ← fs_news.seo_description | Mô tả SEO (thẻ meta description).
  "is_new" boolean, -- ← fs_news.is_new | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "is_hot" boolean, -- ← fs_news.is_hot | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "products_related" varchar(255), -- ← fs_news.products_related | Sản phẩm liên quan.
  "news_related" varchar(255), -- ← fs_news.news_related | Tin tức liên quan.
  "author" varchar(255), -- ← fs_news.author | Tên tác giả nội dung.
  "author_last" varchar(255), -- ← fs_news.author_last | Tên người chỉnh sửa gần nhất.
  "start_time" timestamptz, -- ← fs_news.start_time | Thời điểm bắt đầu.
  "end_time" timestamptz, -- ← fs_news.end_time | Thời điểm kết thúc.
  "author_id" integer REFERENCES cic_users(id), -- ← fs_news.author_id | ✅ FK CHUẨN: Bảng đích users tồn tại rõ ràng trong schema này — khai báo REFERENCES users(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "author_last_id" integer REFERENCES cic_users(id), -- ← fs_news.author_last_id | ✅ FK CHUẨN: Bảng đích users tồn tại rõ ràng trong schema này — khai báo REFERENCES users(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "file_upload" varchar(255), -- ← fs_news.file_upload | Tệp được tải lên.
  "other_languages1" varchar(255), -- ← fs_news.other_languages1 | Nội dung/thiết lập cho ngôn ngữ khác (bổ sung).
  "tawk_to" text, -- ← fs_news.tawk_to | Mã tích hợp chat trực tuyến Tawk.to.
  "summary" text, -- ← fs_news.summary + fs_news_en.summary | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "category_name" varchar(255), -- ← fs_news.category_name + fs_news_en.category_name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title" varchar(255), -- ← fs_news.title + fs_news_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_news.alias + fs_news_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "keywords" varchar(255), -- ← fs_news.keywords + fs_news_en.keywords | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_news.seo_title + fs_news_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_news.seo_keyword + fs_news_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title_en" varchar(255) NULL, -- ← fs_news_en.title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề bài viết tin tức (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_news_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của bài viết tin tức.
  "summary_en" text NULL, -- ← fs_news_en.summary | [ĐỢT 10 — GỘP VI/EN] Tóm tắt bài viết tin tức (Tiếng Anh).
  "content_en" text NULL, -- ← fs_news_en.content | [ĐỢT 10 — GỘP VI/EN] Nội dung chi tiết bài viết tin tức (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_news_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO bài viết tin tức (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_news_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO bài viết tin tức (Tiếng Anh).
  "seo_description_en" text NULL -- ← fs_news_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO bài viết tin tức (Tiếng Anh).
);

-- Danh mục tin tức.
DROP TABLE IF EXISTS "cic_news_categories" CASCADE;
CREATE TABLE "cic_news_categories" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_news_categories.id / fs_news_categories_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "alias_wrapper" varchar(255), -- ← fs_news_categories.alias_wrapper | Alias bao ngoài, dùng cho việc bọc đường dẫn (ví dụ danh mục cha).
  "parent_id" integer REFERENCES cic_news_categories(id) ON DELETE SET NULL, -- ← fs_news_categories.parent_id | Tự tham chiếu (self-reference) — sentinel 0 đã được dọn thành NULL trước khi migrate; cho phép NULL và khai báo REFERENCES news_categories(id) ON DELETE SET NULL để tránh mồ côi cây phân cấp (0 = gốc không còn ý nghĩa FK hợp lệ trong Postgres).
  "list_parents" varchar(255), -- ← fs_news_categories.list_parents | Danh sách mã các cấp cha (phân cấp).
  "level" integer NOT NULL, -- ← fs_news_categories.level | Cấp độ/mức độ phân cấp.
  "published" boolean NOT NULL, -- ← fs_news_categories.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_news_categories.ordering | Thứ tự sắp xếp hiển thị.
  "image" varchar(255), -- ← fs_news_categories.image | Đường dẫn ảnh chính.
  "created_time" timestamptz, -- ← fs_news_categories.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_news_categories.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "show_in_homepage" boolean NOT NULL, -- ← fs_news_categories.show_in_homepage | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_title" boolean NOT NULL, -- ← fs_news_categories.display_title | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_tags" boolean NOT NULL, -- ← fs_news_categories.display_tags | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_related" boolean NOT NULL, -- ← fs_news_categories.display_related | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_created_time" boolean NOT NULL, -- ← fs_news_categories.display_created_time | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_category" boolean NOT NULL, -- ← fs_news_categories.display_category | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_comment" boolean NOT NULL, -- ← fs_news_categories.display_comment | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "display_sharing" boolean NOT NULL, -- ← fs_news_categories.display_sharing | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "products_related" varchar(255), -- ← fs_news_categories.products_related | Sản phẩm liên quan.
  "category_id" integer, -- ← fs_news_categories.category_id | ⚠️ THIẾU BẢNG THAM CHIẾU — LEGACY: Không có dữ liệu. Ý nghĩa nghiệp vụ chưa xác định — không FK, không index.
  "name" varchar(255), -- ← fs_news_categories.name + fs_news_categories_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_news_categories.alias + fs_news_categories_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_news_categories.seo_title + fs_news_categories_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_news_categories.seo_keyword + fs_news_categories_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_description" varchar(255), -- ← fs_news_categories.seo_description + fs_news_categories_en.seo_description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "summary" varchar(255), -- ← fs_news_categories.summary + fs_news_categories_en.summary | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title" varchar(255), -- ← fs_news_categories.title + fs_news_categories_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(255) NULL, -- ← fs_news_categories_en.name | [ĐỢT 10 — GỘP VI/EN] Tên danh mục tin tức (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_news_categories_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của danh mục tin tức.
  "summary_en" varchar(255) NULL, -- ← fs_news_categories_en.summary | [ĐỢT 10 — GỘP VI/EN] Tóm tắt danh mục tin tức (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_news_categories_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_news_categories_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO (Tiếng Anh).
  "seo_description_en" varchar(255) NULL -- ← fs_news_categories_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO (Tiếng Anh).
);

-- Sự kiện (tiếng Việt).
DROP TABLE IF EXISTS "cic_event" CASCADE;
CREATE TABLE "cic_event" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_event.id / fs_event_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "content" text, -- ← fs_event.content | Nội dung chi tiết (thường là HTML).
  "tags" varchar(255), -- ← fs_event.tags | Thẻ gắn với nội dung (dùng để phân loại/tìm kiếm).
  "image" varchar(255), -- ← fs_event.image | Đường dẫn ảnh chính.
  "created_time" timestamptz, -- ← fs_event.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_event.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "show_in_homepage" boolean, -- ← fs_event.show_in_homepage | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "published" boolean, -- ← fs_event.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_event.ordering | Thứ tự sắp xếp hiển thị.
  "seo_description" text, -- ← fs_event.seo_description | Mô tả SEO (thẻ meta description).
  "is_new" boolean, -- ← fs_event.is_new | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "is_hot" boolean, -- ← fs_event.is_hot | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "author" varchar(255), -- ← fs_event.author | Tên tác giả nội dung.
  "author_id" integer REFERENCES cic_users(id), -- ← fs_event.author_id | ✅ FK CHUẨN: Bảng đích users tồn tại rõ ràng trong schema này — khai báo REFERENCES users(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "author_last_id" integer REFERENCES cic_users(id), -- ← fs_event.author_last_id | ✅ FK CHUẨN: Bảng đích users tồn tại rõ ràng trong schema này — khai báo REFERENCES users(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "place" varchar(255), -- ← fs_event.place | Vị trí hiển thị.
  "event_related" varchar(255), -- ← fs_event.event_related | Sự kiện liên quan.
  "end_time" timestamptz, -- ← fs_event.end_time | Thời điểm kết thúc.
  "time_event" timestamptz, -- ← fs_event.time_event | Thời gian diễn ra sự kiện.
  "link_dangky" varchar(255), -- ← fs_event.link_dangky | Liên kết đăng ký.
  "news_related" varchar(255), -- ← fs_event.news_related | Tin tức liên quan.
  "products_related" varchar(255), -- ← fs_event.products_related | Sản phẩm liên quan.
  "specific_time" varchar(255), -- ← fs_event.specific_time | Thời điểm cụ thể.
  "chu_de" varchar(255), -- ← fs_event.chu_de | Chủ đề nội dung.
  "show_in_home" boolean, -- ← fs_event.show_in_home | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "tawk_to" text, -- ← fs_event.tawk_to | Mã tích hợp chat trực tuyến Tawk.to.
  "category_id" integer, -- ← fs_event.category_id | ⚠️ THIẾU BẢNG THAM CHIẾU — LEGACY: Không có dữ liệu. Ý nghĩa nghiệp vụ chưa xác định — không FK, không index.
  "summary" text, -- ← fs_event.summary + fs_event_en.summary | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "category_name" varchar(255), -- ← fs_event.category_name + fs_event_en.category_name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title" varchar(255), -- ← fs_event.title + fs_event_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_event.alias + fs_event_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "keywords" varchar(255), -- ← fs_event.keywords + fs_event_en.keywords | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_event.seo_title + fs_event_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_event.seo_keyword + fs_event_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name" varchar(255), -- ← fs_event.name + fs_event_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title_en" varchar(255) NULL, -- ← fs_event_en.title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề sự kiện / hội thảo (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_event_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của sự kiện.
  "chu_de_en" varchar(255) NULL, -- ← fs_event_en.chu_de | [ĐỢT 10 — GỘP VI/EN] Chủ đề sự kiện / hội thảo (Tiếng Anh).
  "place_en" varchar(255) NULL, -- ← fs_event_en.place | [ĐỢT 10 — GỘP VI/EN] Địa điểm tổ chức sự kiện (Tiếng Anh).
  "summary_en" text NULL, -- ← fs_event_en.summary | [ĐỢT 10 — GỘP VI/EN] Tóm tắt sự kiện (Tiếng Anh).
  "content_en" text NULL, -- ← fs_event_en.content | [ĐỢT 10 — GỘP VI/EN] Nội dung chương trình chi tiết sự kiện (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_event_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO sự kiện (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_event_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO sự kiện (Tiếng Anh).
  "seo_description_en" text NULL -- ← fs_event_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO sự kiện (Tiếng Anh).
);

-- Sản phẩm (tiếng Việt) - thông tin chính của catalogue sản phẩm.
DROP TABLE IF EXISTS "cic_products" CASCADE;
CREATE TABLE "cic_products" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_products.id / fs_products_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "code" varchar(255), -- ← fs_products.code | Mã định danh dạng chuỗi (mã code) của đối tượng.
  "category_id" varchar(255), -- ← fs_products.category_id | ⚠ QUAN HỆ N-N — 274/274 dòng chứa CSV (VD: ',62,63,'), KHÔNG được ép kiểu integer/FK. Giữ nguyên varchar để tương thích ngược, nhưng quan hệ thật đã được chuẩn hoá sang bảng trung gian products_categories_rel (xem bên dưới) — dùng bảng đó cho mọi truy vấn/ràng buộc mới.
  "description" text, -- ← fs_products.description | Mô tả chi tiết.
  "image" varchar(255), -- ← fs_products.image | Đường dẫn ảnh chính.
  "video" text, -- ← fs_products.video | Đường dẫn/nội dung video.
  "manufactory" varchar(255), -- ← fs_products.manufactory | Nhà sản xuất.
  "manufactory_name" varchar(255), -- ← fs_products.manufactory_name | Tên nhà sản xuất.
  "price" varchar(255), -- ← fs_products.price | Giá bán.
  "price_old" varchar(255), -- ← fs_products.price_old | Giá cũ (giá gốc trước khuyến mãi).
  "created_time" timestamptz, -- ← fs_products.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "edited_time" timestamptz, -- ← fs_products.edited_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "published" boolean, -- ← fs_products.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_products.ordering | Thứ tự sắp xếp hiển thị.
  "hits" integer NOT NULL, -- ← fs_products.hits | Tổng lượt xem/truy cập.
  "tags" varchar(255), -- ← fs_products.tags | Thẻ gắn với nội dung (dùng để phân loại/tìm kiếm).
  "types" varchar(255), -- ← fs_products.types | Danh sách loại/phân loại.
  "status" varchar(255), -- ← fs_products.status | Trạng thái của bản ghi.
  "show_in_home" boolean NOT NULL, -- ← fs_products.show_in_home | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "is_sell" boolean NOT NULL, -- ← fs_products.is_sell | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "is_hot" boolean NOT NULL, -- ← fs_products.is_hot | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "rating_count" integer NOT NULL, -- ← fs_products.rating_count | Số lượt đánh giá.
  "is_new" boolean NOT NULL, -- ← fs_products.is_new | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "username" varchar(255), -- ← fs_products.username | Tên đăng nhập.
  "link_video" text, -- ← fs_products.link_video | Liên kết video (ví dụ YouTube).
  "icon" varchar(255), -- ← fs_products.icon | Đường dẫn/tên biểu tượng (icon).
  "feature_details" text, -- ← fs_products.feature_details | Chi tiết tính năng/đặc điểm nổi bật.
  "application" varchar(255), -- ← fs_products.application | Tên/mã ứng dụng (component) liên quan.
  "file_price" varchar(255), -- ← fs_products.file_price | Tệp bảng giá đính kèm.
  "file_driver" varchar(255), -- ← fs_products.file_driver | Tệp driver đính kèm.
  "types_id" integer, -- ← fs_products.types_id | ✅ FK CHUẨN: Ép kiểu từ VARCHAR sang INTEGER — dữ liệu đã kiểm tra không có rác, toàn bộ là số nguyên. Bảng đích products_types tồn tại trong schema này — khai báo REFERENCES products_types(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "products_relates" varchar(255), -- ← fs_products.products_relates | Sản phẩm liên quan (biến thể tên trường).
  "file_name1" varchar(255), -- ← fs_products.file_name1 | Tên hiển thị của tệp tải xuống số 1.
  "file_download1" varchar(255), -- ← fs_products.file_download1 | Tệp tải xuống số 1.
  "link_download1" varchar(255), -- ← fs_products.link_download1 | Liên kết tải xuống số 1.
  "file_name2" varchar(255), -- ← fs_products.file_name2 | Tên hiển thị của tệp tải xuống số 2.
  "file_download2" varchar(255), -- ← fs_products.file_download2 | Tệp tải xuống số 2.
  "link_download2" varchar(255), -- ← fs_products.link_download2 | Liên kết tải xuống số 2.
  "file_name3" varchar(255), -- ← fs_products.file_name3 | Tên hiển thị của tệp tải xuống số 3.
  "file_download3" varchar(255), -- ← fs_products.file_download3 | Tệp tải xuống số 3.
  "link_download3" varchar(255), -- ← fs_products.link_download3 | Liên kết tải xuống số 3.
  "file_name4" varchar(255), -- ← fs_products.file_name4 | Tên hiển thị của tệp tải xuống số 4.
  "file_download4" varchar(255), -- ← fs_products.file_download4 | Tệp tải xuống số 4.
  "link_download4" varchar(255), -- ← fs_products.link_download4 | Liên kết tải xuống số 4.
  "file_name5" varchar(255), -- ← fs_products.file_name5 | Tên hiển thị của tệp tải xuống số 5.
  "file_download5" varchar(255), -- ← fs_products.file_download5 | Tệp tải xuống số 5.
  "link_download5" varchar(255), -- ← fs_products.link_download5 | Liên kết tải xuống số 5.
  "file_name6" varchar(255), -- ← fs_products.file_name6 | Tên hiển thị của tệp tải xuống số 6.
  "file_download6" varchar(255), -- ← fs_products.file_download6 | Tệp tải xuống số 6.
  "link_download6" varchar(255), -- ← fs_products.link_download6 | Liên kết tải xuống số 6.
  "link_driver" varchar(255), -- ← fs_products.link_driver | Liên kết tải driver.
  "file_catalogue" varchar(255), -- ← fs_products.file_catalogue | Tệp catalogue đính kèm.
  "link_catalogue" varchar(255), -- ← fs_products.link_catalogue | Liên kết tới catalogue.
  "file_driver_name" varchar(255), -- ← fs_products.file_driver_name | Tên tệp driver.
  "teamview" boolean NOT NULL, -- ← fs_products.teamview | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "seo_description" text, -- ← fs_products.seo_description | Mô tả SEO (thẻ meta description).
  "landing_page" varchar(255), -- ← fs_products.landing_page | Trang đích (landing page) liên kết.
  "tawk_to" text, -- ← fs_products.tawk_to | Mã tích hợp chat trực tuyến Tawk.to.
  "other_languages1" varchar(255), -- ← fs_products.other_languages1 | Nội dung/thiết lập cho ngôn ngữ khác (bổ sung).
  "name" varchar(255), -- ← fs_products.name + fs_products_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_products.alias + fs_products_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "category_name" varchar(255), -- ← fs_products.category_name + fs_products_en.category_name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "summary" text, -- ← fs_products.summary + fs_products_en.summary | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_products.seo_title + fs_products_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_products.seo_keyword + fs_products_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title" varchar(255), -- ← fs_products.title + fs_products_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(255) NULL, -- ← fs_products_en.name | [ĐỢT 10 — GỘP VI/EN] Tên sản phẩm (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_products_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của sản phẩm.
  "summary_en" text NULL, -- ← fs_products_en.summary | [ĐỢT 10 — GỘP VI/EN] Tóm tắt sản phẩm (Tiếng Anh).
  "description_en" text NULL, -- ← fs_products_en.description | [ĐỢT 10 — GỘP VI/EN] Mô tả tổng quan sản phẩm (Tiếng Anh).
  "feature_details_en" text NULL, -- ← fs_products_en.feature_details | [ĐỢT 10 — GỘP VI/EN] Chi tiết tính năng sản phẩm (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_products_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO sản phẩm (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_products_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO sản phẩm (Tiếng Anh).
  "seo_description_en" text NULL -- ← fs_products_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO sản phẩm (Tiếng Anh).
);

-- Danh mục sản phẩm.
DROP TABLE IF EXISTS "cic_products_categories" CASCADE;
CREATE TABLE "cic_products_categories" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_products_categories.id / fs_products_categories_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "code" varchar(255), -- ← fs_products_categories.code | Mã định danh dạng chuỗi (mã code) của đối tượng.
  "level" integer, -- ← fs_products_categories.level | Cấp độ/mức độ phân cấp.
  "parent_id" integer REFERENCES cic_products_categories(id) ON DELETE SET NULL, -- ← fs_products_categories.parent_id | Tự tham chiếu (self-reference) — sentinel 0 đã được dọn thành NULL trước khi migrate; cho phép NULL và khai báo REFERENCES products_categories(id) ON DELETE SET NULL để tránh mồ côi cây phân cấp (0 = gốc không còn ý nghĩa FK hợp lệ trong Postgres).
  "published" boolean, -- ← fs_products_categories.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "image" varchar(250), -- ← fs_products_categories.image | Đường dẫn ảnh chính.
  "icon" varchar(250), -- ← fs_products_categories.icon | Đường dẫn/tên biểu tượng (icon).
  "ordering" integer, -- ← fs_products_categories.ordering | Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz, -- ← fs_products_categories.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "updated_time" timestamptz, -- ← fs_products_categories.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "root_id" integer REFERENCES cic_products_categories(id) ON DELETE SET NULL, -- ← fs_products_categories.root_id | ✅ FK CHUẨN (tự tham chiếu): Bảng đích products_categories chính là bảng này — khai báo REFERENCES products_categories(id) ON DELETE SET NULL. LƯU Ý: nếu dữ liệu cũ dùng sentinel 0 cho "không có cha/gốc", cần dọn 0→NULL trước khi migrate (giống 5 bảng cây phân cấp đã áp dụng: areas, menus_admin, contents_categories, news_categories, products_categories).
  "root_alias" varchar(100), -- ← fs_products_categories.root_alias | Alias của mục gốc (cấp cao nhất).
  "list_parents" varchar(255), -- ← fs_products_categories.list_parents | Danh sách mã các cấp cha (phân cấp).
  "vat" integer NOT NULL, -- ← fs_products_categories.vat | Thuế giá trị gia tăng (VAT).
  "link" varchar(255), -- ← fs_products_categories.link | Đường dẫn liên kết.
  "price" varchar(255), -- ← fs_products_categories.price | Giá bán.
  "type" varchar(255), -- ← fs_products_categories.type | Loại/phân loại của bản ghi.
  "alias" varchar(250), -- ← fs_products_categories.alias + fs_products_categories_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name" varchar(250), -- ← fs_products_categories.name + fs_products_categories_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "description" text, -- ← fs_products_categories.description + fs_products_categories_en.description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_products_categories.seo_title + fs_products_categories_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_products_categories.seo_keyword + fs_products_categories_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_description" varchar(255), -- ← fs_products_categories.seo_description + fs_products_categories_en.seo_description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "summary" text, -- ← fs_products_categories.summary + fs_products_categories_en.summary | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(250) NULL, -- ← fs_products_categories_en.name | [ĐỢT 10 — GỘP VI/EN] Tên danh mục sản phẩm (Tiếng Anh).
  "alias_en" varchar(250) NULL, -- ← fs_products_categories_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của danh mục sản phẩm.
  "description_en" text NULL, -- ← fs_products_categories_en.description | [ĐỢT 10 — GỘP VI/EN] Mô tả danh mục sản phẩm (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_products_categories_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_products_categories_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO (Tiếng Anh).
  "seo_description_en" varchar(255) NULL -- ← fs_products_categories_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO (Tiếng Anh).
);

-- Bảng trung gian N-N giữa sản phẩm và danh mục sản phẩm — bảng MỚI, thay thế cột products.category_id dạng CSV của schema cũ.
DROP TABLE IF EXISTS "cic_products_categories_rel" CASCADE;
CREATE TABLE "cic_products_categories_rel" (
  "product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE CASCADE, -- ← fs_products.category_id (CSV, phần tử tách ra) | Một phần của khoá chính kép (product_id, category_id). Sinh ra bằng cách parse từng phần tử CSV trong cột category_id cũ.
  "category_id" integer NOT NULL REFERENCES cic_products_categories(id) ON DELETE CASCADE, -- ← fs_products.category_id (CSV, phần tử tách ra) | Phần còn lại của khoá chính kép. Mỗi dòng của bảng này = 1 quan hệ sản phẩm ↔ danh mục (quan hệ N-N thật, thay cho CSV không thể ép kiểu integer).
  CONSTRAINT "pk_cic_products_categories_rel" PRIMARY KEY ("product_id", "category_id")
);

-- Hình ảnh (thư viện ảnh) gắn với sản phẩm.
DROP TABLE IF EXISTS "cic_products_images" CASCADE;
CREATE TABLE "cic_products_images" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_products_images.id / fs_products_images_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "record_id" integer REFERENCES cic_products(id), -- ← fs_products_images.record_id | ✅ FK CHUẨN: Bảng đích products tồn tại rõ ràng trong schema này — khai báo REFERENCES products(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "image" varchar(255), -- ← fs_products_images.image | Đường dẫn ảnh chính.
  "ordering" integer, -- ← fs_products_images.ordering | Thứ tự sắp xếp hiển thị.
  "title" varchar(255) -- ← fs_products_images.title + fs_products_images_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
);

-- Loại/dòng sản phẩm.
DROP TABLE IF EXISTS "cic_products_types" CASCADE;
CREATE TABLE "cic_products_types" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_products_types.id / fs_products_types_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "image" varchar(255), -- ← fs_products_types.image | Đường dẫn ảnh chính.
  "published" boolean, -- ← fs_products_types.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_products_types.ordering | Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz, -- ← fs_products_types.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "name" varchar(255), -- ← fs_products_types.name + fs_products_types_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_products_types.alias + fs_products_types_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "description" text, -- ← fs_products_types.description + fs_products_types_en.description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "updated_time" timestamptz NULL DEFAULT NULL, -- ← — (cột mới) | [MỚI] Thời gian cập nhật gần nhất, dùng cho list hiển thị và ghi khi form lưu. Nullable ở migration đầu; legacy giữ NULL tới lần sửa đầu tiên.
  "name_en" varchar(255) NULL, -- ← fs_products_types_en.name | [ĐỢT 10 — GỘP VI/EN] Tên loại sản phẩm (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_products_types_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của loại sản phẩm.
  "description_en" text NULL -- ← fs_products_types_en.description | [ĐỢT 10 — GỘP VI/EN] Mô tả loại sản phẩm (Tiếng Anh).
);

-- Yêu cầu liên hệ/tư vấn về một sản phẩm cụ thể từ khách hàng.
DROP TABLE IF EXISTS "cic_product_contact" CASCADE;
CREATE TABLE "cic_product_contact" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_product_contact.id | Khoá chính tự tăng, dùng identity thay AUTO_INCREMENT.
  "email" varchar(255) NOT NULL, -- ← fs_product_contact.email | Địa chỉ email.
  "fullname" varchar(255), -- ← fs_product_contact.fullname | Họ và tên đầy đủ.
  "address" varchar(255), -- ← fs_product_contact.address | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "telephone" varchar(255), -- ← fs_product_contact.telephone | Số điện thoại.
  "subject" varchar(255), -- ← fs_product_contact.subject | Tiêu đề/chủ đề (ví dụ chủ đề email).
  "content" text, -- ← fs_product_contact.content | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "edited_time" timestamptz NOT NULL, -- ← fs_product_contact.edited_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "created_time" timestamptz NOT NULL, -- ← fs_product_contact.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "published" boolean NOT NULL, -- ← fs_product_contact.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "parts_email" varchar(255), -- ← fs_product_contact.parts_email | Danh sách các phần nội dung email.
  "ordering" integer, -- ← fs_product_contact.ordering | Thứ tự sắp xếp hiển thị.
  "website" varchar(255), -- ← fs_product_contact.website | Địa chỉ website.
  "title" varchar(255), -- ← fs_product_contact.title | Chuyển sang bảng dịch riêng vì đây là nội dung hiển thị theo ngôn ngữ.
  "message" varchar(255), -- ← fs_product_contact.message | Nội dung tin nhắn/thông điệp.
  "company" varchar(255), -- ← fs_product_contact.company | Tên công ty.
  "country" varchar(255), -- ← fs_product_contact.country | Quốc gia.
  "type" varchar(255), -- ← fs_product_contact.type | Loại/phân loại của bản ghi.
  "products_id" integer REFERENCES cic_products(id), -- ← fs_product_contact.products_id | ✅ FK CHUẨN: Bảng đích products tồn tại rõ ràng trong schema này — khai báo REFERENCES products(id) tường minh (điều mà schema MySQL cũ dùng MyISAM không hỗ trợ).
  "products_alias" varchar(255), -- ← fs_product_contact.products_alias | Alias của sản phẩm.
  "products_name" varchar(255), -- ← fs_product_contact.products_name | Tên sản phẩm.
  "version" varchar(255) -- ← fs_product_contact.version | Phiên bản.
);

-- Nhà sản xuất / nhà máy / thương hiệu sản phẩm.
DROP TABLE IF EXISTS "cic_manufactories" CASCADE;
CREATE TABLE "cic_manufactories" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_manufactories.id / fs_manufactories_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "code" varchar(255), -- ← fs_manufactories.code | Mã định danh dạng chuỗi (mã code) của đối tượng.
  "published" boolean, -- ← fs_manufactories.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_manufactories.ordering | Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz, -- ← fs_manufactories.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "image" varchar(255), -- ← fs_manufactories.image | Đường dẫn ảnh chính.
  "show_in_homepage" boolean, -- ← fs_manufactories.show_in_homepage | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "updated_time" timestamptz, -- ← fs_manufactories.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "name" varchar(255), -- ← fs_manufactories.name + fs_manufactories_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_manufactories.alias + fs_manufactories_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "description" text, -- ← fs_manufactories.description + fs_manufactories_en.description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_manufactories.seo_title + fs_manufactories_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_manufactories.seo_keyword + fs_manufactories_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_description" varchar(255), -- ← fs_manufactories.seo_description + fs_manufactories_en.seo_description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "content" text, -- ← fs_manufactories.content + fs_manufactories_en.content | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(255) NULL, -- ← fs_manufactories_en.name | [ĐỢT 10 — GỘP VI/EN] Tên hãng sản xuất / đối tác (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- ← fs_manufactories_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của hãng sản xuất.
  "description_en" text NULL -- ← fs_manufactories_en.description | [ĐỢT 10 — GỘP VI/EN] Mô tả hãng sản xuất (Tiếng Anh).
);

-- Bảng trung gian N-N Product ↔ Lĩnh vực ứng dụng; chuẩn hóa CSV legacy, giữ thứ tự xuất hiện.
DROP TABLE IF EXISTS "cic_products_applications_rel" CASCADE;
CREATE TABLE "cic_products_applications_rel" (
  "product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE CASCADE, -- ← — (bảng mới) | Product nguồn
  "application_id" integer NOT NULL, -- ← — (bảng mới) | Đích quan hệ
  "ordering" integer NOT NULL DEFAULT 0, -- ← — (bảng mới) | Thứ tự trong CSV
  CONSTRAINT "pk_cic_products_applications_rel" PRIMARY KEY ("product_id", "application_id")
);

-- Bảng trung gian N-N Product ↔ Product liên quan; chuẩn hóa CSV legacy, giữ thứ tự xuất hiện.
DROP TABLE IF EXISTS "cic_products_related_rel" CASCADE;
CREATE TABLE "cic_products_related_rel" (
  "product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE CASCADE, -- ← — (bảng mới) | Product nguồn
  "related_product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Đích quan hệ
  "ordering" integer NOT NULL DEFAULT 0, -- ← — (bảng mới) | Thứ tự trong CSV
  CONSTRAINT "pk_cic_products_related_rel" PRIMARY KEY ("product_id", "related_product_id"),
  CONSTRAINT "ck_cic_products_related_rel_no_self_relation" CHECK ("product_id" <> "related_product_id")
);

-- Đơn hàng của khách.
DROP TABLE IF EXISTS "cic_order" CASCADE;
CREATE TABLE "cic_order" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_order.id | Khoá chính tự tăng, dùng identity thay AUTO_INCREMENT.
  "username" varchar(255), -- ← fs_order.username | Tên đăng nhập.
  "email" varchar(255), -- ← fs_order.email | Địa chỉ email.
  "sender_name" varchar(100), -- ← fs_order.sender_name | Tên người gửi.
  "sender_address" varchar(100), -- ← fs_order.sender_address | Địa chỉ người gửi.
  "sender_email" varchar(50), -- ← fs_order.sender_email | Email người gửi.
  "sender_telephone" varchar(50), -- ← fs_order.sender_telephone | Số điện thoại người gửi.
  "sender_comments" text, -- ← fs_order.sender_comments | Ghi chú/lời nhắn của người gửi.
  "created_time" timestamptz, -- ← fs_order.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "edited_time" timestamptz, -- ← fs_order.edited_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "total_after_discount" double precision, -- ← fs_order.total_after_discount | Tổng tiền sau khi giảm giá.
  "status" integer NOT NULL -- ← fs_order.status | Trạng thái của bản ghi.
);

-- Thông tin liên hệ (form liên hệ khách gửi tới).
DROP TABLE IF EXISTS "cic_contact" CASCADE;
CREATE TABLE "cic_contact" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_contact.id / fs_contact_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "email" varchar(255) NOT NULL, -- ← fs_contact.email | Địa chỉ email.
  "fullname" varchar(255), -- ← fs_contact.fullname | Họ và tên đầy đủ.
  "telephone" varchar(255), -- ← fs_contact.telephone | Số điện thoại.
  "subject" varchar(255), -- ← fs_contact.subject | Tiêu đề/chủ đề (ví dụ chủ đề email).
  "edited_time" timestamptz NOT NULL, -- ← fs_contact.edited_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "created_time" timestamptz NOT NULL, -- ← fs_contact.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "published" boolean NOT NULL, -- ← fs_contact.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "parts_email" varchar(255), -- ← fs_contact.parts_email | Danh sách các phần nội dung email.
  "ordering" integer, -- ← fs_contact.ordering | Thứ tự sắp xếp hiển thị.
  "website" varchar(255), -- ← fs_contact.website | Địa chỉ website.
  "message" text, -- ← fs_contact.message | Nội dung tin nhắn/thông điệp.
  "address" varchar(255), -- ← fs_contact.address + fs_contact_en.address | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "content" text, -- ← fs_contact.content + fs_contact_en.content | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "title" varchar(255), -- ← fs_contact.title + fs_contact_en.title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "locale" varchar(5) NOT NULL DEFAULT 'vi' CHECK ("locale" IN ('vi', 'en')) -- [ĐỢT 10 — GỘP VI/EN] Ngôn ngữ nguồn gửi liên hệ ('vi' hoặc 'en') — hợp nhất cic_contact & cic_contact_en (đã lọc bỏ 8 dòng test trùng lặp).
);

-- Thông tin lĩnh vực/ngành nghề kinh doanh.
DROP TABLE IF EXISTS "cic_business" CASCADE;
CREATE TABLE "cic_business" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_business.id / fs_business_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "name" varchar(255) NULL, -- ← fs_business.name | Giữ để migrate đầy đủ dữ liệu legacy. Tên hiển thị của đối tượng.
  "alias" varchar(255) NULL, -- ← fs_business.alias | Giữ để migrate đầy đủ dữ liệu legacy. Đường dẫn thân thiện (slug) dùng trong URL, thường được tạo từ tên.
  "published" smallint NULL, -- ← fs_business.published | Giữ để migrate đầy đủ dữ liệu legacy. Trạng thái xuất bản/hiển thị (1: hiện, 0: ẩn).
  "ordering" integer NULL, -- ← fs_business.ordering | Giữ để migrate đầy đủ dữ liệu legacy. Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz NULL, -- ← fs_business.created_time | Giữ để migrate đầy đủ dữ liệu legacy. Thời điểm tạo bản ghi.
  "updated_time" timestamptz NULL, -- ← fs_business.updated_time | Giữ để migrate đầy đủ dữ liệu legacy. Thời điểm cập nhật gần nhất.
  "phone" varchar(225) NULL, -- ← fs_business.phone | Giữ để migrate đầy đủ dữ liệu legacy. Số điện thoại.
  "Skype" varchar(255) NULL, -- ← fs_business.Skype | Giữ để migrate đầy đủ dữ liệu legacy. Tài khoản Skype liên hệ.
  "Zalo" varchar(255) NULL, -- ← fs_business.Zalo | Giữ để migrate đầy đủ dữ liệu legacy. Số điện thoại/tài khoản Zalo liên hệ.
  "products" varchar(255) NULL, -- ← fs_business.products | Giữ để migrate đầy đủ dữ liệu legacy. Tên/mã sản phẩm liên kết.
  "lienhe" text NULL, -- ← fs_business.lienhe | Giữ để migrate đầy đủ dữ liệu legacy. Thông tin liên hệ.
  "lienhe_kd" text NULL, -- ← fs_business.lienhe_kd | Giữ để migrate đầy đủ dữ liệu legacy. Thông tin liên hệ bộ phận kinh doanh.
  "lienhe_kt" text NULL, -- ← fs_business.lienhe_kt | Giữ để migrate đầy đủ dữ liệu legacy. Thông tin liên hệ bộ phận kỹ thuật.
  "lienhe_kdmb" text NULL, -- ← fs_business.lienhe_kdmb | Giữ để migrate đầy đủ dữ liệu legacy. Thông tin liên hệ kinh doanh miền Bắc.
  "lienhe_kdmn" text NULL, -- ← fs_business.lienhe_kdmn | Giữ để migrate đầy đủ dữ liệu legacy. Thông tin liên hệ kinh doanh miền Nam.
  "name_en" varchar(255) NULL -- ← fs_business_en.name | [ĐỢT 10 — GỘP VI/EN] Tên hiển thị đầu mối phụ trách kinh doanh / vùng miền (Tiếng Anh).
);

-- Bảng tương thích để bảo toàn dữ liệu từ fs_services.
DROP TABLE IF EXISTS "cic_services" CASCADE;
CREATE TABLE "cic_services" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_services.id | Giữ để migrate đầy đủ dữ liệu legacy. Khóa chính, mã định danh duy nhất của bản ghi.
  "summary" text NULL, -- ← fs_services.summary | Giữ để migrate đầy đủ dữ liệu legacy. Tóm tắt nội dung.
  "content" text NULL, -- ← fs_services.content | Giữ để migrate đầy đủ dữ liệu legacy. Nội dung chi tiết (thường là HTML).
  "tags" varchar(255) NULL, -- ← fs_services.tags | Giữ để migrate đầy đủ dữ liệu legacy. Thẻ gắn với nội dung (dùng để phân loại/tìm kiếm).
  "category_id" integer NULL, -- ← fs_services.category_id | Giữ để migrate đầy đủ dữ liệu legacy. Khóa ngoại liên kết tới danh mục.
  "category_name" varchar(255) NULL, -- ← fs_services.category_name | Giữ để migrate đầy đủ dữ liệu legacy. Tên danh mục.
  "title" varchar(255) NULL, -- ← fs_services.title | Giữ để migrate đầy đủ dữ liệu legacy. Tiêu đề.
  "alias" varchar(255) NULL, -- ← fs_services.alias | Giữ để migrate đầy đủ dữ liệu legacy. Đường dẫn thân thiện (slug) dùng trong URL, thường được tạo từ tên.
  "image" varchar(255) NULL, -- ← fs_services.image | Giữ để migrate đầy đủ dữ liệu legacy. Đường dẫn ảnh chính.
  "created_time" timestamptz NULL, -- ← fs_services.created_time | Giữ để migrate đầy đủ dữ liệu legacy. Thời điểm tạo bản ghi.
  "updated_time" timestamptz NULL, -- ← fs_services.updated_time | Giữ để migrate đầy đủ dữ liệu legacy. Thời điểm cập nhật gần nhất.
  "show_in_homepage" smallint NULL, -- ← fs_services.show_in_homepage | Giữ để migrate đầy đủ dữ liệu legacy. Hiển thị ở trang chủ.
  "published" smallint NULL, -- ← fs_services.published | Giữ để migrate đầy đủ dữ liệu legacy. Trạng thái xuất bản/hiển thị (1: hiện, 0: ẩn).
  "ordering" integer NULL, -- ← fs_services.ordering | Giữ để migrate đầy đủ dữ liệu legacy. Thứ tự sắp xếp hiển thị.
  "keywords" varchar(255) NULL, -- ← fs_services.keywords | Giữ để migrate đầy đủ dữ liệu legacy. Danh sách từ khóa (phục vụ SEO/tìm kiếm).
  "seo_title" varchar(255) NULL, -- ← fs_services.seo_title | Giữ để migrate đầy đủ dữ liệu legacy. Tiêu đề SEO (thẻ meta title).
  "seo_keyword" varchar(255) NULL, -- ← fs_services.seo_keyword | Giữ để migrate đầy đủ dữ liệu legacy. Từ khóa SEO.
  "seo_description" varchar(255) NULL, -- ← fs_services.seo_description | Giữ để migrate đầy đủ dữ liệu legacy. Mô tả SEO (thẻ meta description).
  "source" varchar(255) NULL, -- ← fs_services.source | Giữ để migrate đầy đủ dữ liệu legacy. Nguồn dữ liệu/nguồn trích dẫn.
  "author" varchar(255) NULL, -- ← fs_services.author | Giữ để migrate đầy đủ dữ liệu legacy. Tên tác giả nội dung.
  "title_en" varchar(255) NULL, -- ← fs_services_en.title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề dịch vụ (Tiếng Anh — remap id=10 360 Web Services vào id=13 Web 360).
  "alias_en" varchar(255) NULL, -- ← fs_services_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của dịch vụ.
  "summary_en" text NULL, -- ← fs_services_en.summary | [ĐỢT 10 — GỘP VI/EN] Tóm tắt dịch vụ (Tiếng Anh).
  "content_en" text NULL, -- ← fs_services_en.content | [ĐỢT 10 — GỘP VI/EN] Nội dung chi tiết dịch vụ (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- ← fs_services_en.seo_title | [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO dịch vụ (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- ← fs_services_en.seo_keyword | [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO dịch vụ (Tiếng Anh).
  "seo_description_en" varchar(255) NULL -- ← fs_services_en.seo_description | [ĐỢT 10 — GỘP VI/EN] Mô tả SEO dịch vụ (Tiếng Anh).
);

-- [BẢNG MỚI] Quan hệ N–N Dịch vụ (VI) ↔ Sản phẩm (VI), có thứ tự.
DROP TABLE IF EXISTS "cic_services_products_rel" CASCADE;
CREATE TABLE "cic_services_products_rel" (
  "service_id" integer NOT NULL REFERENCES cic_services(id) ON DELETE CASCADE, -- ← — (bảng mới) | Dịch vụ VI sở hữu quan hệ.
  "product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Sản phẩm VI liên quan.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự hiển thị sản phẩm trong dịch vụ.
  CONSTRAINT "pk_cic_services_products_rel" PRIMARY KEY ("service_id", "product_id")
);

-- [BẢNG MỚI] Thư viện media tập trung (Media Library) — asset gốc dùng chung cho picker và các content module.
DROP TABLE IF EXISTS "cic_media_assets" CASCADE;
CREATE TABLE "cic_media_assets" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "filename" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên file gốc.
  "media_type" varchar(20) NOT NULL CHECK ("media_type" IN ('image','video','document')), -- ← — (bảng mới) | Loại media.
  "mime_type" varchar(150) NOT NULL, -- ← — (bảng mới) | MIME type.
  "storage_path" text NOT NULL, -- ← — (bảng mới) | Đường dẫn lưu trữ.
  "thumbnail_path" text NULL, -- ← — (bảng mới) | Đường dẫn ảnh thumbnail.
  "file_size_bytes" bigint NOT NULL CHECK ("file_size_bytes" >= 0), -- ← — (bảng mới) | Kích thước file (bytes).
  "width" integer NULL CHECK ("width" > 0), -- ← — (bảng mới) | Chiều rộng (ảnh/video).
  "height" integer NULL CHECK ("height" > 0), -- ← — (bảng mới) | Chiều cao (ảnh/video).
  "duration_seconds" numeric(12,3) NULL CHECK ("duration_seconds" >= 0), -- ← — (bảng mới) | Thời lượng video.
  "credit_author" varchar(255) NULL, -- ← — (bảng mới) | Tác giả/nguồn ảnh.
  "license_type" varchar(30) NULL, -- ← — (bảng mới) | Loại giấy phép sử dụng.
  "license_expiry" date NULL, -- ← — (bảng mới) | Ngày hết hạn giấy phép.
  "tags" text[] NOT NULL DEFAULT '{}', -- ← — (bảng mới) | Thẻ gắn asset.
  "workflow_status" varchar(20) NOT NULL DEFAULT 'processing', -- ← — (bảng mới) | Trạng thái xử lý asset.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người upload.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "deleted_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm xoá mềm.
  "legacy_source_table" varchar(100) NULL, -- ← — (bảng mới) | Bảng nguồn khi import từ legacy.
  "legacy_source_id" bigint NULL, -- ← — (bảng mới) | ID bản ghi nguồn legacy.
  "legacy_path" text NULL -- ← — (bảng mới) | Đường dẫn/URL legacy giữ lại.
);

-- [BẢNG MỚI] Metadata hiển thị của asset theo từng locale (title/alt/caption).
DROP TABLE IF EXISTS "cic_media_asset_translations" CASCADE;
CREATE TABLE "cic_media_asset_translations" (
  "asset_id" bigint NOT NULL REFERENCES cic_media_assets(id) ON DELETE CASCADE, -- ← — (bảng mới) | Asset gốc.
  "locale" varchar(5) NOT NULL, -- ← — (bảng mới) | Mã locale.
  "title" varchar(255) NOT NULL, -- ← — (bảng mới) | Tiêu đề hiển thị.
  "description" text NULL, -- ← — (bảng mới) | Mô tả.
  "alt_text" text NOT NULL DEFAULT '', -- ← — (bảng mới) | Alt text (SEO/accessibility).
  "caption" text NULL, -- ← — (bảng mới) | Chú thích ảnh.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người cập nhật.
  CONSTRAINT "pk_cic_media_asset_translations" PRIMARY KEY ("asset_id", "locale")
);

-- [BẢNG MỚI] Thư mục tổ chức media theo workspace.
DROP TABLE IF EXISTS "cic_media_folders" CASCADE;
CREATE TABLE "cic_media_folders" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên thư mục.
  "alias" varchar(150) NOT NULL, -- ← — (bảng mới) | Alias thư mục.
  "icon" varchar(100) NULL, -- ← — (bảng mới) | Icon hiển thị.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự sắp xếp.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  CONSTRAINT "uq_cic_media_folders_workspace_alias" UNIQUE ("workspace", "alias")
);

-- [BẢNG MỚI] Quan hệ N–N Thư mục ↔ Asset để tổ chức mà không copy file.
DROP TABLE IF EXISTS "cic_media_folder_assets" CASCADE;
CREATE TABLE "cic_media_folder_assets" (
  "folder_id" bigint NOT NULL REFERENCES cic_media_folders(id) ON DELETE CASCADE, -- ← — (bảng mới) | Thư mục chứa asset.
  "asset_id" bigint NOT NULL REFERENCES cic_media_assets(id) ON DELETE CASCADE, -- ← — (bảng mới) | Asset được đặt vào thư mục.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự trong thư mục.
  CONSTRAINT "pk_cic_media_folder_assets" PRIMARY KEY ("folder_id", "asset_id")
);

-- [BẢNG MỚI] Album ảnh/video, có cover asset.
DROP TABLE IF EXISTS "cic_media_albums" CASCADE;
CREATE TABLE "cic_media_albums" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "title" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên album.
  "alias" varchar(150) NOT NULL, -- ← — (bảng mới) | Alias album.
  "description" text NULL, -- ← — (bảng mới) | Mô tả album.
  "cover_asset_id" bigint NULL REFERENCES cic_media_assets(id) ON DELETE SET NULL, -- ← — (bảng mới) | Asset đại diện (cover).
  "workflow_status" varchar(20) NOT NULL DEFAULT 'draft' CHECK ("workflow_status" IN ('draft','published','archived')), -- ← — (bảng mới) | Trạng thái album.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự sắp xếp.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  CONSTRAINT "uq_cic_media_albums_workspace_alias" UNIQUE ("workspace", "alias")
);

-- [BẢNG MỚI] Quan hệ N–N Album ↔ Asset, có thứ tự hiển thị.
DROP TABLE IF EXISTS "cic_media_album_assets" CASCADE;
CREATE TABLE "cic_media_album_assets" (
  "album_id" bigint NOT NULL REFERENCES cic_media_albums(id) ON DELETE CASCADE, -- ← — (bảng mới) | Album chứa asset.
  "asset_id" bigint NOT NULL REFERENCES cic_media_assets(id) ON DELETE CASCADE, -- ← — (bảng mới) | Asset trong album.
  "position" integer NOT NULL CHECK ("position" > 0), -- ← — (bảng mới) | Vị trí hiển thị.
  CONSTRAINT "pk_cic_media_album_assets" PRIMARY KEY ("album_id", "asset_id"),
  CONSTRAINT "uq_cic_media_album_assets_album_id_position" UNIQUE ("album_id", "position")
);

-- [BẢNG MỚI] Lịch sử phiên bản khi Replace Global Asset — giữ nguyên asset ID, lưu bản cũ có audit.
DROP TABLE IF EXISTS "cic_media_versions" CASCADE;
CREATE TABLE "cic_media_versions" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "asset_id" bigint NOT NULL REFERENCES cic_media_assets(id) ON DELETE CASCADE, -- ← — (bảng mới) | Asset gốc.
  "version_number" integer NOT NULL CHECK ("version_number" >= 1), -- ← — (bảng mới) | Số hiệu version.
  "filename" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên file của version.
  "storage_path" text NOT NULL, -- ← — (bảng mới) | Đường dẫn lưu trữ version.
  "file_size_bytes" bigint NOT NULL CHECK ("file_size_bytes" >= 0), -- ← — (bảng mới) | Kích thước file.
  "replacement_note" text NULL, -- ← — (bảng mới) | Ghi chú khi thay thế.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người thực hiện thay thế.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo version.
  CONSTRAINT "uq_cic_media_versions_asset_id_version_number" UNIQUE ("asset_id", "version_number")
);

-- [BẢNG MỚI · ĐỀ XUẤT] Biến thể kích thước/định dạng (crop, focal point) của asset.
DROP TABLE IF EXISTS "cic_media_variants" CASCADE;
CREATE TABLE "cic_media_variants" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "asset_id" bigint NOT NULL REFERENCES cic_media_assets(id) ON DELETE CASCADE, -- ← — (bảng mới) | Asset gốc.
  "preset_name" varchar(50) NOT NULL, -- ← — (bảng mới) | Tên preset kích thước.
  "width" integer NOT NULL CHECK ("width" > 0), -- ← — (bảng mới) | Chiều rộng biến thể.
  "height" integer NOT NULL CHECK ("height" > 0), -- ← — (bảng mới) | Chiều cao biến thể.
  "format" varchar(20) NOT NULL, -- ← — (bảng mới) | Định dạng file biến thể.
  "storage_path" text NOT NULL, -- ← — (bảng mới) | Đường dẫn lưu trữ.
  "file_size_bytes" bigint NOT NULL CHECK ("file_size_bytes" >= 0), -- ← — (bảng mới) | Kích thước file.
  "focal_x" numeric(5,2) NULL CHECK ("focal_x" BETWEEN 0 AND 100), -- ← — (bảng mới) | Toạ độ focal point X (%).
  "focal_y" numeric(5,2) NULL CHECK ("focal_y" BETWEEN 0 AND 100), -- ← — (bảng mới) | Toạ độ focal point Y (%).
  "processing_status" varchar(20) NOT NULL DEFAULT 'processing', -- ← — (bảng mới) | Trạng thái xử lý biến thể.
  CONSTRAINT "uq_cic_media_variants_asset_id_preset_name_format" UNIQUE ("asset_id", "preset_name", "format")
);

-- Danh mục các ứng dụng/module chức năng cài đặt trong hệ thống (component).
DROP TABLE IF EXISTS "cic_application" CASCADE;
CREATE TABLE "cic_application" (
  "id" integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← fs_application.id / fs_application_en.id | Khoá chính tự tăng của bảng gốc, dùng identity thay AUTO_INCREMENT.
  "code" varchar(255), -- ← fs_application.code | Mã định danh dạng chuỗi (mã code) của đối tượng.
  "published" boolean, -- ← fs_application.published | Đổi tinyint(4) dạng cờ 0/1 sang boolean thật của Postgres; khuyến nghị NOT NULL DEFAULT.
  "ordering" integer, -- ← fs_application.ordering | Thứ tự sắp xếp hiển thị.
  "created_time" timestamptz, -- ← fs_application.created_time | Đổi datetime → timestamptz; nên thêm DEFAULT now().
  "image" varchar(255), -- ← fs_application.image | Đường dẫn ảnh chính.
  "updated_time" timestamptz, -- ← fs_application.updated_time | Đổi datetime → timestamptz; nên có trigger auto-update khi UPDATE row.
  "name" varchar(255), -- ← fs_application.name + fs_application_en.name | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "alias" varchar(255), -- ← fs_application.alias + fs_application_en.alias | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "description" text, -- ← fs_application.description + fs_application_en.description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_title" varchar(255), -- ← fs_application.seo_title + fs_application_en.seo_title | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_keyword" varchar(255), -- ← fs_application.seo_keyword + fs_application_en.seo_keyword | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "seo_description" varchar(255), -- ← fs_application.seo_description + fs_application_en.seo_description | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "content" text, -- ← fs_application.content + fs_application_en.content | Nội dung theo ngôn ngữ — nằm trực tiếp trong bảng độc lập (không tách bảng dịch riêng, theo quyết định tách VI/EN độc lập).
  "name_en" varchar(255) NULL, -- ← fs_application_en.name | [ĐỢT 10 — GỘP VI/EN] Tên lĩnh vực ứng dụng (Tiếng Anh — remap id=8 Others vào id=13 Khác).
  "alias_en" varchar(255) NULL, -- ← fs_application_en.alias | [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của lĩnh vực ứng dụng.
  "description_en" text NULL -- ← fs_application_en.description | [ĐỢT 10 — GỘP VI/EN] Mô tả lĩnh vực ứng dụng (Tiếng Anh).
);

-- [BẢNG MỚI] Page theo template, giữ pointer Draft/Published hiện hành.
DROP TABLE IF EXISTS "cic_content_pages" CASCADE;
CREATE TABLE "cic_content_pages" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL CHECK ("workspace" IN ('vi','en')), -- ← — (bảng mới) | Workspace của Page.
  "code" varchar(100) NOT NULL, -- ← — (bảng mới) | Mã định danh Page.
  "name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên Page.
  "slug" varchar(512) NOT NULL, -- ← — (bảng mới) | Đường dẫn Page.
  "page_type" varchar(50) NOT NULL, -- ← — (bảng mới) | Loại Page theo registry.
  "template_key" varchar(100) NOT NULL, -- ← — (bảng mới) | Template áp dụng.
  "system_defined" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Page hệ thống, không cho xoá.
  "draft_revision_id" bigint NULL, -- ← — (bảng mới) | Con trỏ revision Draft hiện hành.
  "published_revision_id" bigint NULL, -- ← — (bảng mới) | Con trỏ revision Published hiện hành.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người cập nhật.
  CONSTRAINT "uq_cic_content_pages_workspace_code" UNIQUE ("workspace", "code"),
  CONSTRAINT "uq_cic_content_pages_workspace_slug" UNIQUE ("workspace", "slug")
);

-- [BẢNG MỚI] Revision của Page — lần sửa Draft tiếp theo không ghi đè nội dung đang Published.
DROP TABLE IF EXISTS "cic_content_page_revisions" CASCADE;
CREATE TABLE "cic_content_page_revisions" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "page_id" bigint NOT NULL REFERENCES cic_content_pages(id) ON DELETE CASCADE, -- ← — (bảng mới) | Page sở hữu revision.
  "version_number" integer NOT NULL CHECK ("version_number" >= 1), -- ← — (bảng mới) | Số hiệu revision, UNIQUE (page_id, version_number).
  "state" varchar(20) NOT NULL CHECK ("state" IN ('draft','published')), -- ← — (bảng mới) | Trạng thái revision.
  "seo_title" varchar(255) NOT NULL DEFAULT '', -- ← — (bảng mới) | SEO title snapshot.
  "seo_description" text NOT NULL DEFAULT '', -- ← — (bảng mới) | SEO description snapshot.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo revision.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "published_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm publish.
  "published_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người publish.
  CONSTRAINT "uq_cic_content_page_revisions_page_id_version_number" UNIQUE ("page_id", "version_number")
);

-- [BẢNG MỚI] Section trong một revision, config theo template registry trong code.
DROP TABLE IF EXISTS "cic_content_page_sections" CASCADE;
CREATE TABLE "cic_content_page_sections" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "revision_id" bigint NOT NULL REFERENCES cic_content_page_revisions(id) ON DELETE CASCADE, -- ← — (bảng mới) | Revision sở hữu section.
  "section_key" varchar(150) NOT NULL, -- ← — (bảng mới) | Khoá section theo template.
  "section_type" varchar(100) NOT NULL, -- ← — (bảng mới) | Loại section/component.
  "position" integer NOT NULL CHECK ("position" > 0), -- ← — (bảng mới) | Thứ tự section.
  "config" jsonb NOT NULL DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Cấu hình section (không GIN index nếu không query theo key).
  CONSTRAINT "uq_cic_content_page_sections_revision_id_section_key" UNIQUE ("revision_id", "section_key"),
  CONSTRAINT "uq_cic_content_page_sections_revision_id_position" UNIQUE ("revision_id", "position")
);

-- [BẢNG MỚI] Entity được chọn thủ công trong một section (product/news/service/project/partner/event), có thứ tự.
DROP TABLE IF EXISTS "cic_content_page_section_references" CASCADE;
CREATE TABLE "cic_content_page_section_references" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "section_id" bigint NOT NULL REFERENCES cic_content_page_sections(id) ON DELETE CASCADE, -- ← — (bảng mới) | Section sở hữu reference.
  "entity_type" varchar(30) NOT NULL, -- ← — (bảng mới) | product / news / service / project / partner / event.
  "entity_id" bigint NOT NULL, -- ← — (bảng mới) | ID entity được chọn (polymorphic, không FK cứng).
  "position" integer NOT NULL CHECK ("position" > 0), -- ← — (bảng mới) | Thứ tự hiển thị.
  CONSTRAINT "uq_cic_content_page_section_references_section_id_entity_type_entity_id" UNIQUE ("section_id", "entity_type", "entity_id"),
  CONSTRAINT "uq_cic_content_page_section_references_section_id_entity_type_position" UNIQUE ("section_id", "entity_type", "position")
);

-- [BẢNG MỚI] Dự án (VI) — module mới, không có bảng legacy phù hợp để mở rộng.
DROP TABLE IF EXISTS "cic_projects" CASCADE;
CREATE TABLE "cic_projects" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "title" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên dự án.
  "alias" varchar(255) NOT NULL UNIQUE, -- ← — (bảng mới) | Alias dự án.
  "tagline" text NULL, -- ← — (bảng mới) | Câu giới thiệu ngắn.
  "summary" text NULL, -- ← — (bảng mới) | Tóm tắt dự án.
  "content" text NULL, -- ← — (bảng mới) | Nội dung chi tiết (Rich Text).
  "sector" varchar(150) NULL, -- ← — (bảng mới) | Lĩnh vực dự án.
  "solution" varchar(255) NULL, -- ← — (bảng mới) | Giải pháp áp dụng.
  "technologies" text[] NOT NULL DEFAULT '{}', -- ← — (bảng mới) | Công nghệ áp dụng, giữ thứ tự (danh sách tự do, không phải FK).
  "customer_name" varchar(255) NULL, -- ← — (bảng mới) | Tên khách hàng.
  "location" varchar(255) NULL, -- ← — (bảng mới) | Địa điểm triển khai.
  "start_year" smallint NULL, -- ← — (bảng mới) | Năm bắt đầu.
  "end_year" smallint NULL CHECK ("end_year" >= "start_year"), -- ← — (bảng mới) | Năm kết thúc.
  "is_ongoing" boolean NOT NULL DEFAULT false CHECK (NOT "is_ongoing" OR "end_year" IS NULL), -- ← — (bảng mới) | Dự án đang triển khai.
  "image" varchar(500) NULL, -- ← — (bảng mới) | Ảnh đại diện.
  "is_featured" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Dự án nổi bật.
  "published" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Trạng thái xuất bản.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự hiển thị.
  "seo_title" varchar(255) NULL, -- ← — (bảng mới) | SEO title.
  "seo_keyword" varchar(255) NULL, -- ← — (bảng mới) | SEO keywords.
  "seo_description" varchar(500) NULL, -- ← — (bảng mới) | SEO description.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người cập nhật.
  "created_time" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_time" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "title_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Tên dự án tiêu biểu (Tiếng Anh).
  "alias_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Đường dẫn slug (Tiếng Anh) của dự án.
  "tagline_en" text NULL, -- [ĐỢT 10 — GỘP VI/EN] Khẩu hiệu / tagline ngắn của dự án (Tiếng Anh).
  "summary_en" text NULL, -- [ĐỢT 10 — GỘP VI/EN] Tóm tắt dự án (Tiếng Anh).
  "content_en" text NULL, -- [ĐỢT 10 — GỘP VI/EN] Nội dung chi tiết dự án (Tiếng Anh).
  "sector_en" varchar(150) NULL, -- [ĐỢT 10 — GỘP VI/EN] Lĩnh vực dự án (Tiếng Anh).
  "solution_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Giải pháp triển khai (Tiếng Anh).
  "location_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Địa điểm triển khai (Tiếng Anh).
  "seo_title_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Tiêu đề SEO dự án (Tiếng Anh).
  "seo_keyword_en" varchar(255) NULL, -- [ĐỢT 10 — GỘP VI/EN] Từ khóa SEO dự án (Tiếng Anh).
  "seo_description_en" varchar(500) NULL -- [ĐỢT 10 — GỘP VI/EN] Mô tả SEO dự án (Tiếng Anh).
);

-- [BẢNG MỚI] Quan hệ N–N Dự án (VI) ↔ Sản phẩm (VI), có thứ tự.
DROP TABLE IF EXISTS "cic_projects_products_rel" CASCADE;
CREATE TABLE "cic_projects_products_rel" (
  "project_id" bigint NOT NULL REFERENCES cic_projects(id) ON DELETE CASCADE, -- ← — (bảng mới) | Dự án VI.
  "product_id" integer NOT NULL REFERENCES cic_products(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Sản phẩm VI liên quan.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự hiển thị.
  CONSTRAINT "pk_cic_projects_products_rel" PRIMARY KEY ("project_id", "product_id")
);

-- [BẢNG MỚI] Quan hệ N–N Dự án (VI) ↔ Dịch vụ (VI), có thứ tự.
DROP TABLE IF EXISTS "cic_projects_services_rel" CASCADE;
CREATE TABLE "cic_projects_services_rel" (
  "project_id" bigint NOT NULL REFERENCES cic_projects(id) ON DELETE CASCADE, -- ← — (bảng mới) | Dự án VI.
  "service_id" integer NOT NULL REFERENCES cic_services(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Dịch vụ VI liên quan.
  "ordering" integer NOT NULL DEFAULT 0 CHECK ("ordering" >= 0), -- ← — (bảng mới) | Thứ tự hiển thị.
  CONSTRAINT "pk_cic_projects_services_rel" PRIMARY KEY ("project_id", "service_id")
);

-- [BẢNG MỚI] CTA (Call-To-Action) reusable — các module khác chỉ lưu CTA reference.
DROP TABLE IF EXISTS "cic_ctas" CASCADE;
CREATE TABLE "cic_ctas" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "code" varchar(100) NOT NULL, -- ← — (bảng mới) | Mã CTA.
  "is_system" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | CTA Hệ thống; nhóm Bổ sung dùng is_system=false. CTA Hệ thống không cho xoá hoặc đổi code.
  "admin_name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên hiển thị trong CMS.
  "display_text" varchar(100) NOT NULL, -- ← — (bảng mới) | Text hiển thị trên nút.
  "description" text NULL, -- ← — (bảng mới) | Mô tả CTA.
  "icon" varchar(100) NULL, -- ← — (bảng mới) | Icon (allowlist Lucide).
  "style_variant" varchar(30) NOT NULL DEFAULT 'primary', -- ← — (bảng mới) | Biến thể style theo design system.
  "action_type" varchar(40) NOT NULL, -- ← — (bảng mới) | open_form / download_file / send_email / redirect / scroll / call…
  "action_config" jsonb NOT NULL DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Payload action (URL, target, anchor, phone, email…).
  "form_id" bigint NULL, -- ← — (bảng mới) | Bắt buộc khi action_type = open_form.
  "media_asset_id" bigint NULL REFERENCES cic_media_assets(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Bắt buộc khi action_type = download_file.
  "email_template_id" bigint NULL, -- ← — (bảng mới) | Bắt buộc khi action_type = send_email.
  "status" varchar(20) NOT NULL DEFAULT 'draft', -- ← — (bảng mới) | active / inactive / draft / archived.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "deleted_at" timestamptz NULL, -- ← — (bảng mới) | Xoá mềm.
  CONSTRAINT "uq_cic_ctas_workspace_code" UNIQUE ("workspace", "code")
);

-- [BẢNG MỚI] Tham chiếu CTA/Biểu mẫu được chèn trong các vùng Rich Text hỗ trợ.
DROP TABLE IF EXISTS "cic_content_embeds" CASCADE;
CREATE TABLE "cic_content_embeds" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL CHECK ("workspace" IN ('vi','en')), -- ← — (bảng mới) | Workspace của nội dung.
  "owner_type" varchar(30) NOT NULL CHECK ("owner_type" IN ('news','event','product','service','content_page')), -- ← — (bảng mới) | Loại nội dung sở hữu theo allowlist.
  "owner_id" bigint NOT NULL, -- ← — (bảng mới) | ID nội dung; service kiểm tra theo owner_type.
  "field_key" varchar(100) NOT NULL, -- ← — (bảng mới) | Vùng Rich Text chứa embed.
  "embed_type" varchar(20) NOT NULL CHECK ("embed_type" IN ('cta','form')), -- ← — (bảng mới) | Loại tham chiếu.
  "cta_id" bigint NULL REFERENCES cic_ctas(id) ON DELETE RESTRICT, -- ← — (bảng mới) | CTA được chèn.
  "form_id" bigint NULL, -- ← — (bảng mới) | Biểu mẫu được chèn.
  "position" integer NOT NULL CHECK ("position" > 0), -- ← — (bảng mới) | Thứ tự trong vùng nội dung.
  "display_config" jsonb NOT NULL DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Cấu hình trình bày allowlist, không chứa payload CTA/Form.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  CONSTRAINT "ck_cic_content_embeds_target" CHECK (("embed_type" = 'cta' AND "cta_id" IS NOT NULL AND "form_id" IS NULL) OR ("embed_type" = 'form' AND "form_id" IS NOT NULL AND "cta_id" IS NULL)),
  CONSTRAINT "ck_cic_content_embeds_display_config_object" CHECK (jsonb_typeof("display_config") = 'object'),
  CONSTRAINT "uq_cic_content_embeds_owner_field_position" UNIQUE ("workspace", "owner_type", "owner_id", "field_key", "position")
);

-- [BẢNG MỚI] Định nghĩa Form — cấu hình gửi email, tạo customer request, version hiện hành.
DROP TABLE IF EXISTS "cic_forms" CASCADE;
CREATE TABLE "cic_forms" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "code" varchar(100) NOT NULL, -- ← — (bảng mới) | Mã Form.
  "is_system" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Biểu mẫu Hệ thống; nhóm Bổ sung dùng is_system=false. Biểu mẫu Hệ thống không cho xoá hoặc đổi code.
  "admin_name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên hiển thị trong CMS.
  "title" varchar(255) NOT NULL, -- ← — (bảng mới) | Tiêu đề Form.
  "description" text NULL, -- ← — (bảng mới) | Mô tả Form.
  "status" varchar(20) NOT NULL DEFAULT 'draft', -- ← — (bảng mới) | active / inactive / draft / archived.
  "current_version" integer NOT NULL DEFAULT 1 CHECK ("current_version" >= 1), -- ← — (bảng mới) | Version hiện hành.
  "create_customer_request" boolean NOT NULL DEFAULT true, -- ← — (bảng mới) | Tự tạo customer request khi submit.
  "send_admin_email" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Gửi email cho admin khi submit.
  "admin_emails" text[] NOT NULL DEFAULT '{}', -- ← — (bảng mới) | Danh sách email admin nhận.
  "admin_email_template_id" bigint NULL, -- ← — (bảng mới) | Template email cho admin.
  "send_confirmation_email" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Gửi email xác nhận cho người gửi.
  "confirmation_email_template_id" bigint NULL, -- ← — (bảng mới) | Template email xác nhận.
  "submit_button_text" varchar(100) NOT NULL DEFAULT 'Gửi thông tin', -- ← — (bảng mới) | Text nút submit.
  "success_message" text NOT NULL, -- ← — (bảng mới) | Thông báo khi gửi thành công.
  "redirect_url" text NULL, -- ← — (bảng mới) | URL chuyển hướng sau khi gửi.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "deleted_at" timestamptz NULL, -- ← — (bảng mới) | Xoá mềm.
  CONSTRAINT "uq_cic_forms_workspace_code" UNIQUE ("workspace", "code")
);

-- [BẢNG MỚI] Field definition của Form (label, type, validation, options).
DROP TABLE IF EXISTS "cic_form_fields" CASCADE;
CREATE TABLE "cic_form_fields" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "form_id" bigint NOT NULL REFERENCES cic_forms(id) ON DELETE CASCADE, -- ← — (bảng mới) | Form sở hữu field.
  "field_key" varchar(100) NOT NULL, -- ← — (bảng mới) | Khoá field.
  "field_type" varchar(30) NOT NULL, -- ← — (bảng mới) | Loại field theo allowlist.
  "role_type" varchar(30) NULL, -- ← — (bảng mới) | Vai trò field (VD: email liên hệ chính).
  "label" varchar(255) NOT NULL, -- ← — (bảng mới) | Nhãn hiển thị.
  "placeholder" varchar(255) NULL, -- ← — (bảng mới) | Placeholder.
  "help_text" text NULL, -- ← — (bảng mới) | Text hướng dẫn.
  "is_required" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Bắt buộc nhập.
  "is_locked" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Không cho xoá/sửa field hệ thống.
  "position" integer NOT NULL, -- ← — (bảng mới) | Thứ tự field.
  "validation_config" jsonb NOT NULL DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Cấu hình validate (allowlist key).
  "options_config" jsonb NOT NULL DEFAULT '[]'::jsonb, -- ← — (bảng mới) | Options cho select/radio/checkbox.
  CONSTRAINT "uq_cic_form_fields_form_id_field_key" UNIQUE ("form_id", "field_key"),
  CONSTRAINT "uq_cic_form_fields_form_id_position" UNIQUE ("form_id", "position")
);

-- [BẢNG MỚI] Lượt gửi Form.
DROP TABLE IF EXISTS "cic_form_submissions" CASCADE;
CREATE TABLE "cic_form_submissions" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "form_id" bigint NOT NULL REFERENCES cic_forms(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Form được gửi.
  "form_version" integer NOT NULL CHECK ("form_version" >= 1), -- ← — (bảng mới) | Version Form tại thời điểm gửi.
  "source_type" varchar(50) NULL, -- ← — (bảng mới) | Nguồn gửi (trang, CTA…).
  "source_id" bigint NULL, -- ← — (bảng mới) | ID nguồn gửi.
  "source_path" text NULL, -- ← — (bảng mới) | Đường dẫn trang gửi.
  "cta_id" bigint NULL REFERENCES cic_ctas(id) ON DELETE SET NULL, -- ← — (bảng mới) | CTA đã mở biểu mẫu, nếu có.
  "placement_key" varchar(150) NULL, -- ← — (bảng mới) | Vị trí cố định hoặc vùng Rich Text phát sinh lượt gửi.
  "submitted_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm gửi.
);

-- [BẢNG MỚI] Giá trị từng field trong một submission, snapshot field_key theo version submit.
DROP TABLE IF EXISTS "cic_form_submission_values" CASCADE;
CREATE TABLE "cic_form_submission_values" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "submission_id" bigint NOT NULL REFERENCES cic_form_submissions(id) ON DELETE CASCADE, -- ← — (bảng mới) | Submission sở hữu giá trị.
  "field_id" bigint NOT NULL REFERENCES cic_form_fields(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Field tương ứng.
  "field_key" varchar(100) NOT NULL, -- ← — (bảng mới) | Snapshot key theo version submit.
  "value_text" text NULL, -- ← — (bảng mới) | Giá trị dạng text.
  "value_json" jsonb NULL, -- ← — (bảng mới) | Giá trị dạng cấu trúc (multi-select…).
  "media_asset_id" bigint NULL REFERENCES cic_media_assets(id) ON DELETE RESTRICT, -- ← — (bảng mới) | File upload (nếu field kiểu file).
  CONSTRAINT "uq_cic_form_submission_values_submission_id_field_id" UNIQUE ("submission_id", "field_id")
);

-- [BẢNG MỚI] Cấu hình điểm đến ngoại vi cho biểu mẫu (Google Sheets, Email, Webhook...).
DROP TABLE IF EXISTS "cic_form_destinations" CASCADE;
CREATE TABLE "cic_form_destinations" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "form_id" bigint NOT NULL REFERENCES cic_forms(id) ON DELETE CASCADE, -- ← — (bảng mới) | Form sở hữu destination.
  "destination_type" varchar(50) NOT NULL, -- ← — (bảng mới) | Loại điểm đến (google_sheets, email, webhook...).
  "name" varchar(255) NOT NULL DEFAULT '', -- ← — (bảng mới) | Tên định danh điểm đến (ví dụ: Google Sheet Sale, Email CSKH).
  "is_enabled" boolean NOT NULL DEFAULT true, -- ← — (bảng mới) | Trạng thái bật/tắt điểm đến.
  "config" jsonb NOT NULL DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Cấu hình riêng của adapter (spreadsheetId, mapping, adminEmails...).
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "deleted_at" timestamptz NULL -- ← — (bảng mới) | Thời điểm xóa mềm.
);

-- [BẢNG MỚI] Lịch sử và trạng thái chuyển phát của từng submission đến từng destination.
DROP TABLE IF EXISTS "cic_form_submission_deliveries" CASCADE;
CREATE TABLE "cic_form_submission_deliveries" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "submission_id" bigint NOT NULL REFERENCES cic_form_submissions(id) ON DELETE CASCADE, -- ← — (bảng mới) | Lượt gửi biểu mẫu liên quan.
  "destination_id" bigint NOT NULL REFERENCES cic_form_destinations(id) ON DELETE CASCADE, -- ← — (bảng mới) | Điểm đến cụ thể nhận dữ liệu.
  "destination_type" varchar(50) NOT NULL, -- ← — (bảng mới) | Loại destination snapshot (google_sheets, email...).
  "status" varchar(50) NOT NULL DEFAULT 'pending', -- ← — (bảng mới) | Trạng thái: pending, processing, success, failed.
  "attempt_count" integer NOT NULL DEFAULT 0, -- ← — (bảng mới) | Số lần đã thử chuyển phát.
  "last_error" text NULL, -- ← — (bảng mới) | Thông điệp lỗi chi tiết lần thử gần nhất.
  "response_metadata" jsonb NULL, -- ← — (bảng mới) | Phản hồi từ external service (row_id, message_id...).
  "idempotency_key" varchar(255) NULL, -- ← — (bảng mới) | Khóa chống trùng lặp (submission_id).
  "last_attempt_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm thử gần nhất.
  "delivered_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm chuyển phát thành công.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm cập nhật.
);

-- [BẢNG MỚI] Trạng thái vận hành hợp nhất cho request từ nhiều nguồn (contact/product_contact/order/form_submission).
DROP TABLE IF EXISTS "cic_customer_request_states" CASCADE;
CREATE TABLE "cic_customer_request_states" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "source_type" varchar(30) NOT NULL CHECK ("source_type" IN ('contact','product_contact','order','form_submission')), -- ← — (bảng mới) | Bảng nguồn.
  "source_id" bigint NOT NULL, -- ← — (bảng mới) | ID bản ghi nguồn (resolve theo allowlist, không FK đa hình).
  "status" varchar(30) NOT NULL DEFAULT 'new', -- ← — (bảng mới) | Trạng thái xử lý.
  "assigned_user_id" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người được phân công.
  "priority" varchar(20) NOT NULL DEFAULT 'medium' CHECK ("priority" IN ('low','medium','high','urgent')), -- ← — (bảng mới) | Độ ưu tiên.
  "tags" text[] NOT NULL DEFAULT '{}', -- ← — (bảng mới) | Thẻ gắn request.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo state.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  CONSTRAINT "uq_cic_customer_request_states_workspace_source_type_source_id" UNIQUE ("workspace", "source_type", "source_id")
);

-- [BẢNG MỚI] Ghi chú nội bộ trên một customer request.
DROP TABLE IF EXISTS "cic_customer_request_notes" CASCADE;
CREATE TABLE "cic_customer_request_notes" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "request_state_id" bigint NOT NULL REFERENCES cic_customer_request_states(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Request được ghi chú.
  "content" text NOT NULL, -- ← — (bảng mới) | Nội dung ghi chú (không rỗng sau trim).
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người ghi chú.
  "created_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm ghi chú.
);

-- [BẢNG MỚI] Nhật ký thay đổi (append-only) của customer request — nguồn render timeline.
DROP TABLE IF EXISTS "cic_customer_request_events" CASCADE;
CREATE TABLE "cic_customer_request_events" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "request_state_id" bigint NOT NULL REFERENCES cic_customer_request_states(id) ON DELETE RESTRICT, -- ← — (bảng mới) | Request liên quan.
  "event_type" varchar(50) NOT NULL, -- ← — (bảng mới) | note / status / assignment / priority / tags changes.
  "old_value" jsonb NULL, -- ← — (bảng mới) | Giá trị trước thay đổi.
  "new_value" jsonb NULL, -- ← — (bảng mới) | Giá trị sau thay đổi.
  "actor_id" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người thực hiện.
  "created_at" timestamptz NOT NULL DEFAULT now() -- ← — (bảng mới) | Thời điểm phát sinh.
);

-- [BẢNG MỚI] Template email theo event/audience, giữ pointer Draft/Active version.
DROP TABLE IF EXISTS "cic_email_templates" CASCADE;
CREATE TABLE "cic_email_templates" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "workspace" varchar(5) NOT NULL, -- ← — (bảng mới) | Workspace VI/EN.
  "name" varchar(255) NOT NULL, -- ← — (bảng mới) | Tên template.
  "event_key" varchar(50) NOT NULL, -- ← — (bảng mới) | Event kích hoạt gửi (theo registry).
  "audience" varchar(20) NOT NULL CHECK ("audience" IN ('customer','internal')), -- ← — (bảng mới) | Đối tượng nhận.
  "status" varchar(20) NOT NULL DEFAULT 'draft', -- ← — (bảng mới) | draft / active / inactive / archived.
  "draft_version_id" bigint NULL, -- ← — (bảng mới) | Con trỏ version Draft.
  "active_version_id" bigint NULL, -- ← — (bảng mới) | Con trỏ version Active.
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  "updated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người cập nhật.
  "updated_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm cập nhật.
  "activated_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người kích hoạt version Active.
  "activated_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm kích hoạt.
  "is_system" boolean NOT NULL DEFAULT false -- ← — (cột mới) | [MỚI] Cờ bảo vệ mẫu email hệ thống cốt lõi (chặn xóa/đổi event).
);

-- [BẢNG MỚI] Version immutable của template (subject/content) — Save tạo version mới, Publish đổi active_version_id.
DROP TABLE IF EXISTS "cic_email_template_versions" CASCADE;
CREATE TABLE "cic_email_template_versions" (
  "id" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "template_id" bigint NOT NULL REFERENCES cic_email_templates(id) ON DELETE CASCADE, -- ← — (bảng mới) | Template sở hữu version.
  "version_number" integer NOT NULL CHECK ("version_number" >= 1), -- ← — (bảng mới) | Số hiệu version, UNIQUE (template_id, version_number).
  "subject" text NOT NULL, -- ← — (bảng mới) | Tiêu đề email (không rỗng sau trim).
  "content" text NOT NULL, -- ← — (bảng mới) | Nội dung email (không rỗng sau trim).
  "created_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người tạo version.
  "created_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm tạo.
  CONSTRAINT "uq_cic_email_template_versions_template_id_version_number" UNIQUE ("template_id", "version_number")
);

-- [BẢNG MỚI] Audit log quản trị dùng chung toàn hệ thống — actor, action, target, kết quả, request context, diff trước/sau.
DROP TABLE IF EXISTS "cic_activity_logs" CASCADE;
CREATE TABLE "cic_activity_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), -- ← — (bảng mới) | Khoá chính UUID.
  "occurred_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm phát sinh.
  "actor_id" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người thực hiện (nếu có).
  "actor_label" varchar(255) NULL, -- ← — (bảng mới) | Snapshot/fallback cho system/legacy actor.
  "action_code" varchar(100) NOT NULL, -- ← — (bảng mới) | Mã hành động ổn định từ action registry.
  "category" varchar(50) NOT NULL, -- ← — (bảng mới) | Nhóm hành động.
  "severity" varchar(16) NOT NULL CHECK ("severity" IN ('low','medium','high','critical')), -- ← — (bảng mới) | Mức độ nghiêm trọng.
  "is_sensitive" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Log có dữ liệu nhạy cảm cần redaction.
  "entity_type" varchar(100) NOT NULL, -- ← — (bảng mới) | Loại entity mục tiêu.
  "entity_id" varchar(100) NULL, -- ← — (bảng mới) | ID entity mục tiêu (hỗ trợ ID legacy/new khác kiểu).
  "entity_title" text NULL, -- ← — (bảng mới) | Snapshot tiêu đề để log vẫn đọc được sau khi target đổi/xoá.
  "module" varchar(100) NULL, -- ← — (bảng mới) | Module nguồn.
  "workspace" varchar(50) NOT NULL, -- ← — (bảng mới) | Workspace liên quan.
  "locale" varchar(10) NULL, -- ← — (bảng mới) | Locale liên quan.
  "result" varchar(16) NOT NULL CHECK ("result" IN ('success','failed','partial','denied')), -- ← — (bảng mới) | Kết quả hành động.
  "result_message" text NULL, -- ← — (bảng mới) | Thông điệp kết quả.
  "session_id" varchar(100) NULL, -- ← — (bảng mới) | Phiên làm việc.
  "correlation_id" varchar(100) NULL, -- ← — (bảng mới) | ID liên kết nhiều log cùng một request.
  "source_app" varchar(100) NULL, -- ← — (bảng mới) | Ứng dụng nguồn.
  "environment" varchar(20) NULL, -- ← — (bảng mới) | Môi trường (production/staging…).
  "ip_address" inet NULL, -- ← — (bảng mới) | Địa chỉ IP.
  "user_agent" text NULL, -- ← — (bảng mới) | User agent.
  "http_method" varchar(10) NULL, -- ← — (bảng mới) | HTTP method.
  "endpoint" text NULL, -- ← — (bảng mới) | Endpoint được gọi.
  "execution_time_ms" integer NULL CHECK ("execution_time_ms" >= 0), -- ← — (bảng mới) | Thời gian xử lý (ms).
  "before_data" jsonb NULL, -- ← — (bảng mới) | Dữ liệu trước thay đổi (đã redaction).
  "after_data" jsonb NULL, -- ← — (bảng mới) | Dữ liệu sau thay đổi (đã redaction).
  "redacted_fields" text[] NULL -- ← — (bảng mới) | Danh sách field đã bị che.
);

-- [BẢNG MỚI · ĐỀ XUẤT] Job xuất file audit log theo filter.
DROP TABLE IF EXISTS "cic_audit_export_jobs" CASCADE;
CREATE TABLE "cic_audit_export_jobs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), -- ← — (bảng mới) | Khoá chính UUID.
  "requested_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm yêu cầu.
  "requested_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người yêu cầu.
  "workspace" varchar(50) NOT NULL, -- ← — (bảng mới) | Workspace.
  "filter_payload" jsonb NOT NULL, -- ← — (bảng mới) | Bộ lọc export.
  "status" varchar(16) NOT NULL, -- ← — (bảng mới) | Trạng thái job.
  "total_records" integer NULL, -- ← — (bảng mới) | Tổng số dòng export.
  "file_path" text NULL, -- ← — (bảng mới) | Đường dẫn file kết quả.
  "file_size_bytes" bigint NULL, -- ← — (bảng mới) | Kích thước file.
  "expires_at" timestamptz NULL, -- ← — (bảng mới) | Hạn tải file.
  "error_message" text NULL, -- ← — (bảng mới) | Lỗi (nếu có).
  "completed_at" timestamptz NULL -- ← — (bảng mới) | Thời điểm hoàn tất.
);

-- [BẢNG MỚI] Thùng rác dùng chung — snapshot, restore, conflict handling, retention, purge, legal hold cho nhiều module.
DROP TABLE IF EXISTS "cic_trash_items" CASCADE;
CREATE TABLE "cic_trash_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), -- ← — (bảng mới) | Khoá chính UUID.
  "workspace" varchar(50) NOT NULL, -- ← — (bảng mới) | Workspace của bản ghi bị xoá.
  "entity_type" varchar(100) NOT NULL, -- ← — (bảng mới) | Loại entity theo registry được phép xoá.
  "entity_id" varchar(100) NOT NULL, -- ← — (bảng mới) | ID entity gốc.
  "module" varchar(100) NOT NULL, -- ← — (bảng mới) | Module nguồn.
  "title_snapshot" text NOT NULL, -- ← — (bảng mới) | Snapshot tiêu đề.
  "payload_snapshot" jsonb NOT NULL, -- ← — (bảng mới) | Snapshot dữ liệu (không tự khôi phục mọi FK/media/relation).
  "original_url" text NULL, -- ← — (bảng mới) | URL gốc (nếu có).
  "status" varchar(16) NOT NULL DEFAULT 'trashed' CHECK ("status" IN ('trashed','restored','purged')), -- ← — (bảng mới) | Trạng thái vòng đời.
  "deleted_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người xoá.
  "deleted_at" timestamptz NOT NULL DEFAULT now(), -- ← — (bảng mới) | Thời điểm xoá.
  "purge_after" timestamptz NULL, -- ← — (bảng mới) | Hạn tự động purge.
  "restore_state" varchar(20) NULL, -- ← — (bảng mới) | Trạng thái khi restore (conflict mode…).
  "restored_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người khôi phục.
  "restored_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm khôi phục.
  "purged_by" integer NULL REFERENCES cic_users(id) ON DELETE SET NULL, -- ← — (bảng mới) | Người purge vĩnh viễn.
  "purged_at" timestamptz NULL, -- ← — (bảng mới) | Thời điểm purge.
  "purge_reason" text NULL, -- ← — (bảng mới) | Lý do purge.
  "is_legal_hold" boolean NOT NULL DEFAULT false, -- ← — (bảng mới) | Đang bị giữ lại vì lý do pháp lý (chặn purge).
  "legal_hold_reason" text NULL -- ← — (bảng mới) | Lý do legal hold.
);

-- [BẢNG MỚI] Lưu trữ các sự kiện thông báo thời gian thực (Liên hệ, Báo giá, Đăng ký sự kiện, Biên tập, Hệ thống).
DROP TABLE IF EXISTS "cms_notifications" CASCADE;
CREATE TABLE "cms_notifications" (
  "id" bigserial PRIMARY KEY, -- ← — (bảng mới) | Khoá chính tự tăng.
  "title" varchar(255) NOT NULL, -- ← — (bảng mới) | Tiêu đề thông báo.
  "description" text NULL, -- ← — (bảng mới) | Nội dung tóm tắt chi tiết.
  "type" varchar(50) NOT NULL, -- ← — (bảng mới) | Phân loại ('contact', 'quote', 'registration', 'editorial', 'system', 'security').
  "target_module" varchar(100) NULL, -- ← — (bảng mới) | Module đối chiếu quyền RBAC ('customer_requests', 'news', 'products', 'events', 'system').
  "target_action" varchar(50) DEFAULT 'view', -- ← — (bảng mới) | Hành động đối chiếu RBAC ('view', 'edit').
  "target_user_id" bigint NULL REFERENCES cic_users(id) ON DELETE CASCADE, -- ← — (bảng mới) | ID tài khoản nhận đích danh (NULL nếu broadcast theo quyền).
  "link_url" text NULL, -- ← — (bảng mới) | Đường dẫn thao tác khi click (ví dụ: '/cms/customer-requests?id=123').
  "metadata" jsonb DEFAULT '{}'::jsonb, -- ← — (bảng mới) | Dữ liệu mở rộng (email, tên khách, entity_id...).
  "created_at" timestamptz DEFAULT NOW() -- ← — (bảng mới) | Thời điểm phát sinh thông báo.
);

-- [BẢNG MỚI] Ghi nhận trạng thái đã đọc độc lập cho từng tài khoản người dùng CMS.
DROP TABLE IF EXISTS "cms_notification_reads" CASCADE;
CREATE TABLE "cms_notification_reads" (
  "notification_id" bigint NOT NULL REFERENCES cms_notifications(id) ON DELETE CASCADE, -- ← — (bảng mới) | ID thông báo.
  "user_id" bigint NOT NULL REFERENCES cic_users(id) ON DELETE CASCADE, -- ← — (bảng mới) | ID tài khoản đã đọc.
  "read_at" timestamptz DEFAULT NOW(), -- ← — (bảng mới) | Thời điểm đọc.
  PRIMARY KEY ("notification_id", "user_id")
);

-- [BẢNG MỚI — ĐỢT 11] First-Party Analytics gộp lượt xem trang công khai theo đầu giờ.
DROP TABLE IF EXISTS "cic_page_views_hourly" CASCADE;
CREATE TABLE "cic_page_views_hourly" (
  "view_hour" timestamptz NOT NULL, -- Đầu giờ UTC làm tròn (date_trunc('hour', now())).
  "path" text NOT NULL, -- Đường dẫn công khai chuẩn hóa (không query/hash/trailing slash).
  "locale" varchar(5) NOT NULL DEFAULT 'vi', -- Ngôn ngữ trang ('vi' | 'en').
  "views" integer NOT NULL DEFAULT 1, -- Tổng lượt xem hợp lệ trong giờ.
  PRIMARY KEY ("view_hour", "path", "locale")
);

-- [BẢNG MỚI — ĐỢT 11] First-Party Analytics đếm khách duy nhất toàn site theo ngày VN (ẩn danh, tự dọn sau 90 ngày).
DROP TABLE IF EXISTS "cic_daily_visitors" CASCADE;
CREATE TABLE "cic_daily_visitors" (
  "view_date" date NOT NULL, -- Ngày theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
  "visitor_hash" varchar(32) NOT NULL, -- SHA-256 ẩn danh theo ngày (IP + UA + Daily Salt).
  "locale" varchar(5) NOT NULL DEFAULT 'vi', -- Ngôn ngữ truy cập đầu tiên trong ngày.
  "first_seen" timestamptz NOT NULL DEFAULT NOW(), -- Thời điểm ghi nhận đầu tiên trong ngày.
  PRIMARY KEY ("view_date", "visitor_hash")
);

-- [BẢNG MỚI] Cấu hình tích hợp hệ thống (Gemini AI, SMTP) lưu mã hóa trong DB.
DROP TABLE IF EXISTS "cic_system_integrations" CASCADE;
CREATE TABLE "cic_system_integrations" (
  "setting_key" text PRIMARY KEY,
  "category" text NOT NULL CHECK ("category" IN ('gemini', 'smtp')),
  "is_secret" boolean NOT NULL DEFAULT false,
  "value_text" text NULL,
  "encrypted_value" text NULL,
  "masked_hint" text NULL,
  "updated_at" timestamptz NOT NULL DEFAULT NOW(),
  "updated_by" integer NULL
);

-- [BẢNG MỚI] Nhật ký gửi email hệ thống (SMTP / Resend / simulated).
DROP TABLE IF EXISTS "cic_email_logs" CASCADE;
CREATE TABLE "cic_email_logs" (
  "id" bigserial PRIMARY KEY,
  "provider" text NOT NULL CHECK ("provider" IN ('smtp', 'resend', 'simulated')),
  "provider_message_id" text NULL,
  "status" text NOT NULL DEFAULT 'queued' CHECK ("status" IN ('queued', 'sent', 'delivered', 'bounced', 'complained', 'failed', 'simulated')),
  "from_address" text NOT NULL,
  "to_recipients" text[] NOT NULL DEFAULT '{}'::text[],
  "bcc_recipients" text[] NOT NULL DEFAULT '{}'::text[],
  "reply_to" text NULL,
  "subject" text NOT NULL,
  "html_body" text NULL,
  "text_body" text NULL,
  "source_module" text NOT NULL DEFAULT 'other',
  "source_entity_type" text NULL,
  "source_entity_id" text NULL,
  "audience" text NULL CHECK ("audience" IS NULL OR "audience" IN ('customer', 'internal', 'system')),
  "workspace" text NULL CHECK ("workspace" IS NULL OR "workspace" IN ('vi', 'en')),
  "template_id" bigint NULL,
  "accepted_recipients" text[] NOT NULL DEFAULT '{}'::text[],
  "rejected_recipients" text[] NOT NULL DEFAULT '{}'::text[],
  "error_message" text NULL,
  "provider_response" jsonb NULL,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "attempt_count" integer NOT NULL DEFAULT 1,
  "last_attempt_at" timestamptz NOT NULL DEFAULT NOW(),
  "sent_at" timestamptz NULL,
  "delivered_at" timestamptz NULL,
  "bounced_at" timestamptz NULL,
  "webhook_events" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT NOW(),
  "updated_at" timestamptz NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FK hoãn lại (bảng đích được tạo SAU trong file này) — gắn sau
-- khi toàn bộ 68 bảng đã CREATE TABLE xong
-- ============================================================
ALTER TABLE "cic_news" ADD CONSTRAINT "fk_cic_news_category_id" FOREIGN KEY ("category_id") REFERENCES "cic_news_categories"(id);
ALTER TABLE "cic_products" ADD CONSTRAINT "fk_cic_products_types_id" FOREIGN KEY ("types_id") REFERENCES "cic_products_types"(id);
ALTER TABLE "cic_products_applications_rel" ADD CONSTRAINT "fk_cic_products_applications_rel_application_id" FOREIGN KEY ("application_id") REFERENCES "cic_application"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_content_pages" ADD CONSTRAINT "fk_cic_content_pages_draft_revision_id" FOREIGN KEY ("draft_revision_id") REFERENCES "cic_content_page_revisions"(id);
ALTER TABLE "cic_content_pages" ADD CONSTRAINT "fk_cic_content_pages_published_revision_id" FOREIGN KEY ("published_revision_id") REFERENCES "cic_content_page_revisions"(id);
ALTER TABLE "cic_ctas" ADD CONSTRAINT "fk_cic_ctas_form_id" FOREIGN KEY ("form_id") REFERENCES "cic_forms"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_ctas" ADD CONSTRAINT "fk_cic_ctas_email_template_id" FOREIGN KEY ("email_template_id") REFERENCES "cic_email_templates"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_content_embeds" ADD CONSTRAINT "fk_cic_content_embeds_form_id" FOREIGN KEY ("form_id") REFERENCES "cic_forms"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_forms" ADD CONSTRAINT "fk_cic_forms_admin_email_template_id" FOREIGN KEY ("admin_email_template_id") REFERENCES "cic_email_templates"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_forms" ADD CONSTRAINT "fk_cic_forms_confirmation_email_template_id" FOREIGN KEY ("confirmation_email_template_id") REFERENCES "cic_email_templates"(id) ON DELETE RESTRICT;
ALTER TABLE "cic_email_templates" ADD CONSTRAINT "fk_cic_email_templates_draft_version_id" FOREIGN KEY ("draft_version_id") REFERENCES "cic_email_template_versions"(id);
ALTER TABLE "cic_email_templates" ADD CONSTRAINT "fk_cic_email_templates_active_version_id" FOREIGN KEY ("active_version_id") REFERENCES "cic_email_template_versions"(id);


-- ============================================================
-- INDEX bo sung cho cac cot khoa ngoai (FK-candidate) va alias
-- (schema goc chi co PK, khong co index nao khac)
-- ============================================================
CREATE INDEX IF NOT EXISTS "idx_cic_user_status_history_user_id" ON "cic_user_status_history" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_cic_user_status_history_changed_by" ON "cic_user_status_history" ("changed_by");
CREATE INDEX IF NOT EXISTS "idx_cic_security_events_user_id" ON "cic_security_events" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_cic_roles_created_by" ON "cic_roles" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_roles_updated_by" ON "cic_roles" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_role_permissions_role_id" ON "cic_role_permissions" ("role_id");
CREATE INDEX IF NOT EXISTS "idx_cic_role_permissions_permission_task_id" ON "cic_role_permissions" ("permission_task_id");
CREATE INDEX IF NOT EXISTS "idx_cic_role_permissions_updated_by" ON "cic_role_permissions" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_user_roles_user_id" ON "cic_user_roles" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_cic_user_roles_role_id" ON "cic_user_roles" ("role_id");
CREATE INDEX IF NOT EXISTS "idx_cic_user_roles_assigned_by" ON "cic_user_roles" ("assigned_by");
CREATE INDEX IF NOT EXISTS "idx_cic_menus_items_group_id" ON "cic_menus_items" ("group_id");
CREATE INDEX IF NOT EXISTS "idx_cic_menus_items_parent_id" ON "cic_menus_items" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_cic_branches_created_by" ON "cic_branches" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_branches_updated_by" ON "cic_branches" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_news_category_id" ON "cic_news" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_cic_news_author_id" ON "cic_news" ("author_id");
CREATE INDEX IF NOT EXISTS "idx_cic_news_author_last_id" ON "cic_news" ("author_last_id");
CREATE INDEX IF NOT EXISTS "idx_cic_news_alias" ON "cic_news" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_news_alias_en" ON "cic_news" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_news_categories_parent_id" ON "cic_news_categories" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_cic_news_categories_alias" ON "cic_news_categories" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_news_categories_alias_en" ON "cic_news_categories" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_event_author_id" ON "cic_event" ("author_id");
CREATE INDEX IF NOT EXISTS "idx_cic_event_author_last_id" ON "cic_event" ("author_last_id");
CREATE INDEX IF NOT EXISTS "idx_cic_event_alias" ON "cic_event" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_event_alias_en" ON "cic_event" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_products_types_id" ON "cic_products" ("types_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_alias" ON "cic_products" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_products_alias_en" ON "cic_products" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_parent_id" ON "cic_products_categories" ("parent_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_root_id" ON "cic_products_categories" ("root_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_alias" ON "cic_products_categories" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_alias_en" ON "cic_products_categories" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_rel_product_id" ON "cic_products_categories_rel" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_categories_rel_category_id" ON "cic_products_categories_rel" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_images_record_id" ON "cic_products_images" ("record_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_types_alias" ON "cic_products_types" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_products_types_alias_en" ON "cic_products_types" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_product_contact_products_id" ON "cic_product_contact" ("products_id");
CREATE INDEX IF NOT EXISTS "idx_cic_manufactories_alias" ON "cic_manufactories" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_manufactories_alias_en" ON "cic_manufactories" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_products_applications_rel_product_id" ON "cic_products_applications_rel" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_applications_rel_application_id" ON "cic_products_applications_rel" ("application_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_related_rel_product_id" ON "cic_products_related_rel" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_products_related_rel_related_product_id" ON "cic_products_related_rel" ("related_product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_contact_locale" ON "cic_contact" ("locale");
CREATE INDEX IF NOT EXISTS "idx_cic_business_alias" ON "cic_business" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_services_alias" ON "cic_services" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_services_alias_en" ON "cic_services" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_services_products_rel_service_id" ON "cic_services_products_rel" ("service_id");
CREATE INDEX IF NOT EXISTS "idx_cic_services_products_rel_product_id" ON "cic_services_products_rel" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_assets_created_by" ON "cic_media_assets" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_media_asset_translations_asset_id" ON "cic_media_asset_translations" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_asset_translations_locale" ON "cic_media_asset_translations" ("locale");
CREATE INDEX IF NOT EXISTS "idx_cic_media_asset_translations_updated_by" ON "cic_media_asset_translations" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_media_folders_alias" ON "cic_media_folders" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_media_folder_assets_folder_id" ON "cic_media_folder_assets" ("folder_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_folder_assets_asset_id" ON "cic_media_folder_assets" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_albums_alias" ON "cic_media_albums" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_media_albums_cover_asset_id" ON "cic_media_albums" ("cover_asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_albums_created_by" ON "cic_media_albums" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_media_album_assets_album_id" ON "cic_media_album_assets" ("album_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_album_assets_asset_id" ON "cic_media_album_assets" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_versions_asset_id" ON "cic_media_versions" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_media_versions_created_by" ON "cic_media_versions" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_media_variants_asset_id" ON "cic_media_variants" ("asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_application_alias" ON "cic_application" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_application_alias_en" ON "cic_application" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_content_pages_draft_revision_id" ON "cic_content_pages" ("draft_revision_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_pages_published_revision_id" ON "cic_content_pages" ("published_revision_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_pages_created_by" ON "cic_content_pages" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_content_pages_updated_by" ON "cic_content_pages" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_revisions_page_id" ON "cic_content_page_revisions" ("page_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_revisions_created_by" ON "cic_content_page_revisions" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_revisions_published_by" ON "cic_content_page_revisions" ("published_by");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_sections_revision_id" ON "cic_content_page_sections" ("revision_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_section_references_section_id" ON "cic_content_page_section_references" ("section_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_page_section_references_entity_id" ON "cic_content_page_section_references" ("entity_id");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_alias" ON "cic_projects" ("alias");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_sector" ON "cic_projects" ("sector");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_solution" ON "cic_projects" ("solution");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_customer_name" ON "cic_projects" ("customer_name");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_created_by" ON "cic_projects" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_updated_by" ON "cic_projects" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_updated_time" ON "cic_projects" ("updated_time");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_alias_en" ON "cic_projects" ("alias_en");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_products_rel_project_id" ON "cic_projects_products_rel" ("project_id");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_products_rel_product_id" ON "cic_projects_products_rel" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_services_rel_project_id" ON "cic_projects_services_rel" ("project_id");
CREATE INDEX IF NOT EXISTS "idx_cic_projects_services_rel_service_id" ON "cic_projects_services_rel" ("service_id");
CREATE INDEX IF NOT EXISTS "idx_cic_ctas_form_id" ON "cic_ctas" ("form_id");
CREATE INDEX IF NOT EXISTS "idx_cic_ctas_media_asset_id" ON "cic_ctas" ("media_asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_ctas_email_template_id" ON "cic_ctas" ("email_template_id");
CREATE INDEX IF NOT EXISTS "idx_cic_ctas_created_by" ON "cic_ctas" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_content_embeds_cta_id" ON "cic_content_embeds" ("cta_id");
CREATE INDEX IF NOT EXISTS "idx_cic_content_embeds_form_id" ON "cic_content_embeds" ("form_id");
CREATE INDEX IF NOT EXISTS "idx_cic_forms_admin_email_template_id" ON "cic_forms" ("admin_email_template_id");
CREATE INDEX IF NOT EXISTS "idx_cic_forms_confirmation_email_template_id" ON "cic_forms" ("confirmation_email_template_id");
CREATE INDEX IF NOT EXISTS "idx_cic_forms_created_by" ON "cic_forms" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_form_fields_form_id" ON "cic_form_fields" ("form_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submissions_form_id" ON "cic_form_submissions" ("form_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submissions_cta_id" ON "cic_form_submissions" ("cta_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submission_values_submission_id" ON "cic_form_submission_values" ("submission_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submission_values_field_id" ON "cic_form_submission_values" ("field_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submission_values_media_asset_id" ON "cic_form_submission_values" ("media_asset_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_destinations_form_id" ON "cic_form_destinations" ("form_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submission_deliveries_submission_id" ON "cic_form_submission_deliveries" ("submission_id");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submission_deliveries_destination_id" ON "cic_form_submission_deliveries" ("destination_id");
CREATE INDEX IF NOT EXISTS "idx_cic_customer_request_states_assigned_user_id" ON "cic_customer_request_states" ("assigned_user_id");
CREATE INDEX IF NOT EXISTS "idx_cic_customer_request_notes_request_state_id" ON "cic_customer_request_notes" ("request_state_id");
CREATE INDEX IF NOT EXISTS "idx_cic_customer_request_notes_created_by" ON "cic_customer_request_notes" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_customer_request_events_request_state_id" ON "cic_customer_request_events" ("request_state_id");
CREATE INDEX IF NOT EXISTS "idx_cic_customer_request_events_actor_id" ON "cic_customer_request_events" ("actor_id");
CREATE INDEX IF NOT EXISTS "idx_cic_email_templates_draft_version_id" ON "cic_email_templates" ("draft_version_id");
CREATE INDEX IF NOT EXISTS "idx_cic_email_templates_active_version_id" ON "cic_email_templates" ("active_version_id");
CREATE INDEX IF NOT EXISTS "idx_cic_email_templates_created_by" ON "cic_email_templates" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_email_templates_updated_by" ON "cic_email_templates" ("updated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_email_templates_activated_by" ON "cic_email_templates" ("activated_by");
CREATE INDEX IF NOT EXISTS "idx_cic_email_template_versions_template_id" ON "cic_email_template_versions" ("template_id");
CREATE INDEX IF NOT EXISTS "idx_cic_email_template_versions_created_by" ON "cic_email_template_versions" ("created_by");
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_actor_id" ON "cic_activity_logs" ("actor_id");
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_entity_id" ON "cic_activity_logs" ("entity_id");
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_locale" ON "cic_activity_logs" ("locale");
CREATE INDEX IF NOT EXISTS "idx_cic_audit_export_jobs_requested_by" ON "cic_audit_export_jobs" ("requested_by");
CREATE INDEX IF NOT EXISTS "idx_cic_trash_items_entity_id" ON "cic_trash_items" ("entity_id");
CREATE INDEX IF NOT EXISTS "idx_cic_trash_items_deleted_by" ON "cic_trash_items" ("deleted_by");
CREATE INDEX IF NOT EXISTS "idx_cic_trash_items_restored_by" ON "cic_trash_items" ("restored_by");
CREATE INDEX IF NOT EXISTS "idx_cic_trash_items_purged_by" ON "cic_trash_items" ("purged_by");
CREATE INDEX IF NOT EXISTS "idx_cms_notifications_target_user_id" ON "cms_notifications" ("target_user_id");
CREATE INDEX IF NOT EXISTS "idx_cms_notification_reads_notification_id" ON "cms_notification_reads" ("notification_id");
CREATE INDEX IF NOT EXISTS "idx_cms_notification_reads_user_id" ON "cms_notification_reads" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_cic_page_views_hourly_hour" ON "cic_page_views_hourly" ("view_hour" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_daily_visitors_date" ON "cic_daily_visitors" ("view_date" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_email_logs_created_at" ON "cic_email_logs" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_email_logs_status_created" ON "cic_email_logs" ("status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_email_logs_source" ON "cic_email_logs" ("source_module", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_email_logs_entity" ON "cic_email_logs" ("source_entity_type", "source_entity_id") WHERE "source_entity_id" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "idx_cic_email_logs_provider_msg" ON "cic_email_logs" ("provider", "provider_message_id") WHERE "provider_message_id" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_occurred_at" ON "cic_activity_logs" ("occurred_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_actor_occurred_at" ON "cic_activity_logs" ("actor_id", "occurred_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_action_occurred_at" ON "cic_activity_logs" ("action_code", "occurred_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_entity_occurred_at" ON "cic_activity_logs" ("entity_type", "entity_id", "occurred_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_category_result_occurred_at" ON "cic_activity_logs" ("category", "result", "occurred_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_activity_logs_correlation_id" ON "cic_activity_logs" ("correlation_id");
CREATE INDEX IF NOT EXISTS "idx_cic_audit_export_jobs_requester_requested_at" ON "cic_audit_export_jobs" ("requested_by", "requested_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_cic_audit_export_jobs_status_requested_at" ON "cic_audit_export_jobs" ("status", "requested_at");
CREATE INDEX IF NOT EXISTS "idx_cic_audit_export_jobs_expires_at" ON "cic_audit_export_jobs" ("expires_at");
CREATE INDEX IF NOT EXISTS "idx_cic_content_embeds_owner" ON "cic_content_embeds" ("workspace", "owner_type", "owner_id", "field_key");
CREATE INDEX IF NOT EXISTS "idx_cic_form_submissions_placement_key" ON "cic_form_submissions" ("placement_key");
CREATE UNIQUE INDEX IF NOT EXISTS "ux_cic_roles_code_norm" ON "cic_roles" (lower(trim("code")));
CREATE UNIQUE INDEX IF NOT EXISTS "ux_cic_user_roles_active" ON "cic_user_roles" ("user_id", "role_id") WHERE "status" = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS "ux_cic_branches_head_office" ON "cic_branches" ("workspace") WHERE "is_head_office" = true AND "published" = true;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_cic_trash_items_trashed_entity" ON "cic_trash_items" ("workspace", "entity_type", "entity_id") WHERE "status" = 'trashed';

-- SECURITY NOTE: RLS/policies/grants cho audit logs khong duoc tu suy tu UI/schema note.
-- Can ap dung bang migration security rieng sau khi permission registry, writer role
-- va quyen retention/purge duoc phe duyet; exporter khong tao policy gia.

-- ============================================================
-- TRIGGER auto-update cho cac cot edited_time/updated_time
-- (truoc day chi la ghi chu de xuat, chua co DDL thuc thi)
-- ============================================================

CREATE OR REPLACE FUNCTION set_edited_time() RETURNS trigger AS $$
BEGIN
  NEW."edited_time" := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_updated_time() RETURNS trigger AS $$
BEGIN
  NEW."updated_time" := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cic_users_updated_time ON "cic_users";
CREATE TRIGGER trg_cic_users_updated_time
  BEFORE UPDATE ON "cic_users"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_menus_items_updated_time ON "cic_menus_items";
CREATE TRIGGER trg_cic_menus_items_updated_time
  BEFORE UPDATE ON "cic_menus_items"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_news_updated_time ON "cic_news";
CREATE TRIGGER trg_cic_news_updated_time
  BEFORE UPDATE ON "cic_news"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_news_categories_updated_time ON "cic_news_categories";
CREATE TRIGGER trg_cic_news_categories_updated_time
  BEFORE UPDATE ON "cic_news_categories"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_event_updated_time ON "cic_event";
CREATE TRIGGER trg_cic_event_updated_time
  BEFORE UPDATE ON "cic_event"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_products_edited_time ON "cic_products";
CREATE TRIGGER trg_cic_products_edited_time
  BEFORE UPDATE ON "cic_products"
  FOR EACH ROW EXECUTE FUNCTION set_edited_time();

DROP TRIGGER IF EXISTS trg_cic_products_categories_updated_time ON "cic_products_categories";
CREATE TRIGGER trg_cic_products_categories_updated_time
  BEFORE UPDATE ON "cic_products_categories"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_product_contact_edited_time ON "cic_product_contact";
CREATE TRIGGER trg_cic_product_contact_edited_time
  BEFORE UPDATE ON "cic_product_contact"
  FOR EACH ROW EXECUTE FUNCTION set_edited_time();

DROP TRIGGER IF EXISTS trg_cic_manufactories_updated_time ON "cic_manufactories";
CREATE TRIGGER trg_cic_manufactories_updated_time
  BEFORE UPDATE ON "cic_manufactories"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_order_edited_time ON "cic_order";
CREATE TRIGGER trg_cic_order_edited_time
  BEFORE UPDATE ON "cic_order"
  FOR EACH ROW EXECUTE FUNCTION set_edited_time();

DROP TRIGGER IF EXISTS trg_cic_contact_edited_time ON "cic_contact";
CREATE TRIGGER trg_cic_contact_edited_time
  BEFORE UPDATE ON "cic_contact"
  FOR EACH ROW EXECUTE FUNCTION set_edited_time();

DROP TRIGGER IF EXISTS trg_cic_business_updated_time ON "cic_business";
CREATE TRIGGER trg_cic_business_updated_time
  BEFORE UPDATE ON "cic_business"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

DROP TRIGGER IF EXISTS trg_cic_services_updated_time ON "cic_services";
CREATE TRIGGER trg_cic_services_updated_time
  BEFORE UPDATE ON "cic_services"
  FOR EACH ROW EXECUTE FUNCTION set_updated_time();

-- ============================================================
-- HAM BAO MAT RBAC, AUDIT IMMUTABILITY & RANG BUOC NGHIEP VU (SCHEMA cic_web)
-- ============================================================

-- Standard PostgreSQL immutability & business triggers (unconditional)
CREATE OR REPLACE FUNCTION cic_web.cic_reject_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = cic_web, public, pg_temp
AS $$
BEGIN
  IF current_setting('app.audit_retention_mode', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'cic_activity_logs is append-only';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS cic_activity_logs_append_only ON "cic_activity_logs";
CREATE TRIGGER cic_activity_logs_append_only
  BEFORE UPDATE OR DELETE ON "cic_activity_logs"
  FOR EACH ROW EXECUTE FUNCTION cic_web.cic_reject_audit_log_mutation();

CREATE OR REPLACE FUNCTION cic_web.cic_enforce_news_placement_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = cic_web, public, pg_temp
AS $$
DECLARE
  enabled_count integer;
BEGIN
  IF NEW.is_hot IS TRUE THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME||':is_hot', 0));
    EXECUTE format('SELECT count(*) FROM cic_web.%I WHERE is_hot IS TRUE AND id <> $1', TG_TABLE_NAME)
      INTO enabled_count USING coalesce(NEW.id, -1);
    IF enabled_count >= 4 THEN
      RAISE EXCEPTION '% supports at most 4 Hot News articles', TG_TABLE_NAME USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF NEW.show_in_homepage IS TRUE THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME||':show_in_homepage', 0));
    EXECUTE format('SELECT count(*) FROM cic_web.%I WHERE show_in_homepage IS TRUE AND id <> $1', TG_TABLE_NAME)
      INTO enabled_count USING coalesce(NEW.id, -1);
    IF enabled_count >= 4 THEN
      RAISE EXCEPTION '% supports at most 4 Home News articles', TG_TABLE_NAME USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER TABLE "cic_audit_export_jobs" ADD CONSTRAINT "cic_audit_export_jobs_status_check" CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'expired'));
ALTER TABLE "cic_audit_export_jobs" ADD CONSTRAINT "cic_audit_export_jobs_workspace_check" CHECK (workspace IN ('global', 'vi', 'en'));
ALTER TABLE "cic_audit_export_jobs" ADD CONSTRAINT "cic_audit_export_jobs_total_records_check" CHECK (total_records IS NULL OR total_records >= 0);
ALTER TABLE "cic_audit_export_jobs" ADD CONSTRAINT "cic_audit_export_jobs_file_size_bytes_check" CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0);

-- ============================================================
-- SUPABASE-ONLY RBAC, ROW LEVEL SECURITY & STORAGE POLICIES (SKIPPED ON VANILLA POSTGRES)
-- ============================================================

DO $supabase_rbac$
DECLARE
  tbl record;
  item record;
  policy_name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN

    EXECUTE $fn1$
      CREATE OR REPLACE FUNCTION cic_web.cic_cms_user_id()
      RETURNS integer
      LANGUAGE sql
      STABLE SECURITY DEFINER
      SET search_path = cic_web, public, pg_temp
      AS $body$
        SELECT id FROM cic_web.cic_users
        WHERE auth_user_id = auth.uid()
          AND account_status = 'active' AND published IS DISTINCT FROM false
        LIMIT 1;
      $body$;
    $fn1$;

    EXECUTE $fn2$
      CREATE OR REPLACE FUNCTION cic_web.cic_cms_has_permission(required_module text, required_action text)
      RETURNS boolean
      LANGUAGE sql
      STABLE SECURITY DEFINER
      SET search_path = cic_web, public, pg_temp
      AS $body$
        SELECT EXISTS (
          SELECT 1
          FROM cic_web.cic_users u
          JOIN cic_web.cic_user_roles ur ON ur.user_id = u.id AND ur.status = 'active'
          JOIN cic_web.cic_roles r ON r.id = ur.role_id AND r.status = 'active'
          LEFT JOIN cic_web.cic_role_permissions rp ON rp.role_id = r.id AND rp.allowed = true
          LEFT JOIN cic_web.cic_permission_tasks pt ON pt.id = rp.permission_task_id AND pt.published = true
          WHERE u.auth_user_id = auth.uid()
            AND u.account_status = 'active' AND u.published IS DISTINCT FROM false
            AND (
              lower(r.code) IN ('admin', 'superadmin')
              OR (lower(pt.module) = lower(required_module) AND lower(rp.action) = lower(required_action))
            )
        );
      $body$;
    $fn2$;

    EXECUTE 'REVOKE ALL ON FUNCTION cic_web.cic_cms_user_id() FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION cic_web.cic_cms_user_id() TO authenticated, service_role';
    EXECUTE 'REVOKE ALL ON FUNCTION cic_web.cic_cms_has_permission(text, text) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION cic_web.cic_cms_has_permission(text, text) TO authenticated, service_role';

    EXECUTE 'GRANT USAGE ON SCHEMA cic_web TO authenticated, service_role';
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA cic_web FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA cic_web FROM anon';
    EXECUTE 'REVOKE ALL ON cic_web.cic_activity_logs, cic_web.cic_audit_export_jobs FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE ALL ON TABLE cic_web.cic_system_integrations FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE ALL ON TABLE cic_web.cic_email_logs FROM PUBLIC, anon, authenticated';
    EXECUTE 'REVOKE ALL ON SEQUENCE cic_web.cic_email_logs_id_seq FROM PUBLIC, anon, authenticated';

    FOR tbl IN
      SELECT c.relname AS table_name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'cic_web' AND c.relkind = 'r'
    LOOP
      EXECUTE format('ALTER TABLE cic_web.%I ENABLE ROW LEVEL SECURITY', tbl.table_name);
    END LOOP;

    EXECUTE 'ALTER TABLE cic_web.cic_system_integrations FORCE ROW LEVEL SECURITY';
    EXECUTE 'ALTER TABLE cic_web.cic_email_logs FORCE ROW LEVEL SECURITY';

    FOR item IN
      SELECT * FROM (VALUES
        ('cic_products', 'products'), ('cic_news', 'news'), ('cic_event', 'events'), ('cic_projects', 'projects'), ('cic_services', 'services'), ('cic_content_pages', 'static_pages'), ('cic_contact', 'contacts'),
        ('cic_media_assets', 'media'), ('cic_ctas', 'cta'),
        ('cic_forms', 'forms'), ('cic_form_fields', 'forms'), ('cic_form_destinations', 'forms'),
        ('cic_users', 'users'), ('cic_user_status_history', 'users'), ('cic_security_events', 'users'),
        ('cic_products_categories', 'product_settings'), ('cic_manufactories', 'product_settings'), ('cic_application', 'product_settings'), ('cic_products_types', 'product_settings'),
        ('cic_news_categories', 'news'),
        ('cic_roles', 'roles'), ('cic_user_roles', 'roles'),
        ('cic_role_permissions', 'permissions'), ('cic_permission_tasks', 'permissions'),
        ('cic_config', 'settings'), ('cic_branches', 'settings'), ('cic_menus_groups', 'settings'), ('cic_menus_items', 'settings'),
        ('cic_config_modules', 'function_seo'), ('cic_redirects', 'function_seo'),
        ('cic_products_categories_rel', 'products'), ('cic_products_applications_rel', 'products'), ('cic_products_related_rel', 'products'), ('cic_products_images', 'products'),
        ('cic_projects_products_rel', 'projects'), ('cic_projects_services_rel', 'projects'),
        ('cic_services_products_rel', 'services'),
        ('cic_content_page_revisions', 'static_pages'), ('cic_content_page_sections', 'static_pages'), ('cic_content_page_section_references', 'static_pages')
      ) AS configured(table_name, permission_module)
      WHERE to_regclass('cic_web.' || configured.table_name) IS NOT NULL
    LOOP
      policy_name := 'cms_authenticated_read_' || item.table_name;
      EXECUTE format('GRANT SELECT ON TABLE cic_web.%I TO authenticated', item.table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON cic_web.%I', policy_name, item.table_name);
      EXECUTE format(
        'CREATE POLICY %I ON cic_web.%I FOR SELECT TO authenticated USING (cic_web.cic_cms_has_permission(%L, %L))',
        policy_name, item.table_name, item.permission_module, 'view'
      );
    END LOOP;

    IF to_regclass('storage.objects') IS NOT NULL THEN
      EXECUTE 'DROP POLICY IF EXISTS audit_exports_insert_own ON storage.objects';
      EXECUTE $p$CREATE POLICY audit_exports_insert_own ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='audit-exports' AND cic_web.cic_cms_has_permission('audit','export') AND (storage.foldername(name))[1] = cic_web.cic_cms_user_id()::text)$p$;
      EXECUTE 'DROP POLICY IF EXISTS audit_exports_read_own ON storage.objects';
      EXECUTE $p$CREATE POLICY audit_exports_read_own ON storage.objects FOR SELECT TO authenticated USING (bucket_id='audit-exports' AND cic_web.cic_cms_has_permission('audit','export') AND (storage.foldername(name))[1] = cic_web.cic_cms_user_id()::text)$p$;
      EXECUTE 'DROP POLICY IF EXISTS audit_exports_delete_own ON storage.objects';
      EXECUTE $p$CREATE POLICY audit_exports_delete_own ON storage.objects FOR DELETE TO authenticated USING (bucket_id='audit-exports' AND cic_web.cic_cms_has_permission('audit','export') AND (storage.foldername(name))[1] = cic_web.cic_cms_user_id()::text)$p$;
      EXECUTE 'DROP POLICY IF EXISTS cms_media_read ON storage.objects';
      EXECUTE $p$CREATE POLICY cms_media_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='cms-media' AND cic_web.cic_cms_has_permission('media','view'))$p$;
      EXECUTE 'DROP POLICY IF EXISTS cms_media_insert ON storage.objects';
      EXECUTE $p$CREATE POLICY cms_media_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='cms-media' AND cic_web.cic_cms_has_permission('media','create') AND (storage.foldername(name))[1] IN ('vi','en','global'))$p$;
      EXECUTE 'DROP POLICY IF EXISTS cms_media_update ON storage.objects';
      EXECUTE $p$CREATE POLICY cms_media_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='cms-media' AND cic_web.cic_cms_has_permission('media','replace')) WITH CHECK (bucket_id='cms-media' AND cic_web.cic_cms_has_permission('media','replace') AND (storage.foldername(name))[1] IN ('vi','en','global'))$p$;
      EXECUTE 'DROP POLICY IF EXISTS cms_media_delete ON storage.objects';
      EXECUTE $p$CREATE POLICY cms_media_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='cms-media' AND cic_web.cic_cms_has_permission('media','delete'))$p$;
    END IF;
  END IF;
END
$supabase_rbac$;


