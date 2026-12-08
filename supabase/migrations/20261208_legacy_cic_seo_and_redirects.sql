-- Legacy https://www.cic.com.vn/ SEO parity & 301 redirect registry migration
-- Idempotent: safe to re-run without overwriting custom CMS SEO fields or existing redirect rules.

-- 1. Seed legacy https://www.cic.com.vn/ hub, static-page, taxonomy, and service 301 redirects
INSERT INTO cic_web.cic_redirects (source_path, target_path, status_code, source, is_active, note)
VALUES
  -- Hubs (VI)
  ('/san-pham.html', '/products', 301, 'Legacy cic.com.vn', true, 'Trang danh sách sản phẩm cũ (VI)'),
  ('/san-pham', '/products', 301, 'Legacy cic.com.vn', true, 'Đường dẫn danh sách sản phẩm không .html (VI)'),
  ('/tin-tuc.html', '/news', 301, 'Legacy cic.com.vn', true, 'Trang danh sách tin tức cũ (VI)'),
  ('/tin-tuc', '/news', 301, 'Legacy cic.com.vn', true, 'Đường dẫn danh sách tin tức không .html (VI)'),
  ('/su-kien.html', '/events', 301, 'Legacy cic.com.vn', true, 'Trang danh sách sự kiện cũ (VI)'),
  ('/su-kien', '/events', 301, 'Legacy cic.com.vn', true, 'Đường dẫn danh sách sự kiện không .html (VI)'),
  ('/dich-vu.html', '/services', 301, 'Legacy cic.com.vn', true, 'Trang dịch vụ cũ (VI)'),
  ('/dich-vu', '/services', 301, 'Legacy cic.com.vn', true, 'Đường dẫn dịch vụ không .html (VI)'),
  ('/du-an.html', '/projects', 301, 'Legacy cic.com.vn', true, 'Trang dự án cũ (VI)'),
  ('/du-an', '/projects', 301, 'Legacy cic.com.vn', true, 'Đường dẫn dự án không .html (VI)'),
  ('/thu-vien-anh.html', '/news', 301, 'Legacy cic.com.vn', true, 'Thư viện ảnh cũ chuyển về Tin tức & Truyền thông'),
  ('/web360', '/services/dung-showroom-ao-web-360', 301, 'Legacy cic.com.vn', true, 'Landing page Web360 cũ'),

  -- Hubs (EN)
  ('/products.html', '/en/products', 301, 'Legacy cic.com.vn', true, 'Legacy English products hub'),
  ('/news.html', '/en/news', 301, 'Legacy cic.com.vn', true, 'Legacy English news hub'),
  ('/contact.html', '/en/contact', 301, 'Legacy cic.com.vn', true, 'Legacy English contact page'),
  ('/event.html', '/en/events', 301, 'Legacy cic.com.vn', true, 'Legacy English events hub'),
  ('/events.html', '/en/events', 301, 'Legacy cic.com.vn', true, 'Legacy English events alias'),
  ('/photo-library.html', '/en/news', 301, 'Legacy cic.com.vn', true, 'Legacy English photo library -> EN news'),
  ('/en/lien-he.html', '/en/contact', 301, 'Legacy cic.com.vn', true, 'Legacy EN Vietnamese-slug contact'),
  ('/en/gioi-thieu.html', '/en/about', 301, 'Legacy cic.com.vn', true, 'Legacy EN Vietnamese-slug about'),

  -- Static content pages (-c{id}.html / -ce{id}.html) & legal aliases
  ('/gioi-thieu-c1.html', '/gioi-thieu', 301, 'Legacy cic.com.vn', true, 'Trang Giới thiệu CIC cũ (-c1)'),
  ('/co-cau-to-chuc-c2.html', '/gioi-thieu/co-cau-to-chuc', 301, 'Legacy cic.com.vn', true, 'Cơ cấu tổ chức CIC cũ (-c2)'),
  ('/nang-luc-va-kinh-nghiem-c3.html', '/gioi-thieu/nang-luc-kinh-nghiem', 301, 'Legacy cic.com.vn', true, 'Năng lực & kinh nghiệm cũ (-c3)'),
  ('/mot-so-thanh-tuu-dat-duoc-c4.html', '/gioi-thieu/nang-luc-kinh-nghiem', 301, 'Legacy cic.com.vn', true, 'Thành tựu đạt được cũ (-c4)'),
  ('/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-c12.html', '/privacy', 301, 'Legacy cic.com.vn', true, 'Chính sách bảo mật cũ (-c12)'),
  ('/ho-so-nang-luc-c13.html', '/gioi-thieu/nang-luc-kinh-nghiem', 301, 'Legacy cic.com.vn', true, 'Hồ sơ năng lực cũ (-c13)'),
  ('/gioi-thieu-ce1.html', '/en/about', 301, 'Legacy cic.com.vn', true, 'Legacy EN About CIC (-ce1)'),
  ('/co-cau-to-chuc-ce2.html', '/en/about?tab=structure', 301, 'Legacy cic.com.vn', true, 'Legacy EN Organizational Structure (-ce2)'),
  ('/nang-luc-va-kinh-nghiem-ce3.html', '/en/about?tab=experience', 301, 'Legacy cic.com.vn', true, 'Legacy EN Capabilities & Experience (-ce3)'),
  ('/mot-so-thanh-tuu-dat-duoc-ce4.html', '/en/about?tab=experience', 301, 'Legacy cic.com.vn', true, 'Legacy EN Achievements (-ce4)'),
  ('/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-ce12.html', '/en/privacy', 301, 'Legacy cic.com.vn', true, 'Legacy EN Privacy Policy (-ce12)'),
  ('/ho-so-nang-luc-ce13.html', '/en/about?tab=experience', 301, 'Legacy cic.com.vn', true, 'Legacy EN Profile (-ce13)'),
  ('/chinh-sach-bao-mat', '/privacy', 301, 'Legacy cic.com.vn', true, 'Chuẩn hóa slug chính sách bảo mật về /privacy'),
  ('/dieu-khoan-su-dung', '/terms', 301, 'Legacy cic.com.vn', true, 'Chuẩn hóa slug điều khoản sử dụng về /terms'),
  ('/en/privacy-policy', '/en/privacy', 301, 'Legacy cic.com.vn', true, 'Canonical EN privacy slug'),
  ('/en/terms-of-use', '/en/terms', 301, 'Legacy cic.com.vn', true, 'Canonical EN terms slug'),

  -- News categories (-cn{id}.html / -cne{id}.html)
  ('/tin-cong-ty-cn7.html', '/news?category=tin-cong-ty', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Tin công ty cũ (-cn7)'),
  ('/tin-chuyen-nganh-cn8.html', '/news?category=tin-chuyen-nganh', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Tin chuyên ngành cũ (-cn8)'),
  ('/tin-khuyen-mai-cn9.html', '/news?category=tin-khuyen-mai', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Tin khuyến mãi cũ (-cn9)'),
  ('/tin-tuyen-dung-cn10.html', '/news?category=tin-tuyen-dung', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Tuyển dụng cũ (-cn10)'),
  ('/quan-he-co-dong-cn11.html', '/news?category=quan-he-co-dong', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Quan hệ cổ đông cũ (-cn11)'),
  ('/thong-bao-co-dong-cn12.html', '/news?category=thong-bao-co-dong', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Thông báo cổ đông cũ (-cn12)'),
  ('/dieu-le-cong-ty-cn13.html', '/news?category=dieu-le-cong-ty', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Điều lệ công ty cũ (-cn13)'),
  ('/bao-cao-tai-chinh-cn14.html', '/news?category=bao-cao-tai-chinh', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Báo cáo tài chính cũ (-cn14)'),
  ('/bao-cao-thuong-nien-cn15.html', '/news?category=bao-cao-thuong-nien', 301, 'Legacy cic.com.vn', true, 'Chuyên mục Báo cáo thường niên cũ (-cn15)'),
  ('/tin-cong-ty-cne7.html', '/en/news?category=tin-cong-ty', 301, 'Legacy cic.com.vn', true, 'Legacy EN Company News (-cne7)'),
  ('/tin-chuyen-nganh-cne8.html', '/en/news?category=tin-chuyen-nganh', 301, 'Legacy cic.com.vn', true, 'Legacy EN Industry News (-cne8)'),
  ('/tin-khuyen-mai-cne9.html', '/en/news?category=tin-khuyen-mai', 301, 'Legacy cic.com.vn', true, 'Legacy EN Promotions (-cne9)'),
  ('/tin-tuyen-dung-cne10.html', '/en/news?category=tin-tuyen-dung', 301, 'Legacy cic.com.vn', true, 'Legacy EN Careers (-cne10)'),
  ('/quan-he-co-dong-cne11.html', '/en/news?category=quan-he-co-dong', 301, 'Legacy cic.com.vn', true, 'Legacy EN Shareholder Relations (-cne11)'),

  -- Product field categories (-cp{id}.html)
  ('/xay-dung-cp62.html', '/products?category=X%C3%A2y+d%E1%BB%B1ng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Xây dựng cũ (-cp62)'),
  ('/giao-thong-cp63.html', '/products?category=Giao+th%C3%B4ng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Giao thông cũ (-cp63)'),
  ('/thuy-loi-cp64.html', '/products?category=Thu%E1%BB%B7+l%E1%BB%A3i', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Thuỷ lợi cũ (-cp64)'),
  ('/dau-khi-cp65.html', '/products?category=D%E1%BA%A7u+kh%C3%AD', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Dầu khí cũ (-cp65)'),
  ('/moi-truong-cp66.html', '/products?category=M%C3%B4i+tr%C6%B0%E1%BB%9Dng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Môi trường cũ (-cp66)'),
  ('/co-khi-che-tao-cp67.html', '/products?category=C%C6%A1+kh%C3%AD+ch%E1%BA%BF+t%E1%BA%A1o', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Cơ khí chế tạo cũ (-cp67)'),
  ('/giao-duc-dao-tao-cp68.html', '/products?category=Gi%C3%A1o+d%E1%BB%A5c+-+%C4%90%C3%A0o+t%E1%BA%A1o', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Giáo dục - Đào tạo cũ (-cp68)'),
  ('/khac-cp69.html', '/products?category=Kh%C3%A1c', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Khác cũ (-cp69)'),
  ('/an-ninh-quan-su-cp70.html', '/products?category=An+ninh+-+Qu%C3%A2n+s%E1%BB%B1', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực An ninh - Quân sự cũ (-cp70)'),
  ('/noi-that-vat-lieu-xay-dung-cp80.html', '/products?category=N%E1%BB%99i+th%E1%BA%A5t+v%C3%A0+V%E1%BA%ADt+li%E1%BB%87u+x%C3%A2y+d%E1%BB%B1ng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Nội thất & VLXD cũ (-cp80)'),
  ('/dien-luc-cp81.html', '/products?category=%C4%90i%E1%BB%87n+l%E1%BB%B1c', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Điện lực cũ (-cp81)'),
  ('/mo-khai-khoang-cp82.html', '/products?category=M%E1%BB%8F%2C+khai+kho%C3%A1ng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Mỏ, khai khoáng cũ (-cp82)'),
  ('/van-phong-cp83.html', '/products?category=V%C4%83n+ph%C3%B2ng', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Văn phòng cũ (-cp83)'),
  ('/dia-vat-ly-cp84.html', '/products?category=%C4%90%E1%BB%8Ba+v%E1%BA%ADt+l%C3%BD', 301, 'Legacy cic.com.vn', true, 'Lĩnh vực Địa vật lý cũ (-cp84)'),

  -- Services (-s{id}.html / -se{id}.html)
  ('/tu-van-bim-s5.html', '/services/tu-van-bim', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Tư vấn BIM cũ (-s5)'),
  ('/tu-van-xay-dung-s6.html', '/services/tu-van-xay-dung', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Tư vấn xây dựng cũ (-s6)'),
  ('/tu-van-du-an-s7.html', '/services/tu-van-du-an', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Tư vấn dự án cũ (-s7)'),
  ('/tu-van-giai-phap-nganh-thep-s8.html', '/services/tu-van-giai-phap-nganh-thep', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Giải pháp ngành thép cũ (-s8)'),
  ('/tu-van-lap-don-gia-chi-so-gia-s9.html', '/services/tu-van-lap-don-gia-chi-so-gia', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Lập đơn giá, chỉ số giá cũ (-s9)'),
  ('/danh-gia-san-luong-nang-luong-dien-gio-dat-chuan-bankable-s10.html', '/services/danh-gia-san-luong-nang-luong-dien-gio-dat-chuan-bankable', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Đánh giá sản lượng điện gió cũ (-s10)'),
  ('/dung-showroom-ao-web-360-s13.html', '/services/dung-showroom-ao-web-360', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Web 360 cũ (-s13)'),
  ('/tu-van-kiem-ke-khi-nha-kinh-s14.html', '/services/tu-van-kiem-ke-khi-nha-kinh', 301, 'Legacy cic.com.vn', true, 'Dịch vụ Kiểm kê khí nhà kính cũ (-s14)'),
  ('/bim-consultancy-se5.html', '/en/services/bim-consultancy', 301, 'Legacy cic.com.vn', true, 'Legacy EN BIM Consultancy (-se5)'),
  ('/tu-van-bim-se5.html', '/en/services/bim-consultancy', 301, 'Legacy cic.com.vn', true, 'Legacy EN BIM mixed-slug (-se5)'),
  ('/construction-consultancy-se6.html', '/en/services/construction-consultancy', 301, 'Legacy cic.com.vn', true, 'Legacy EN Construction Consultancy (-se6)'),
  ('/project-consultancy-se7.html', '/en/services/project-consultancy', 301, 'Legacy cic.com.vn', true, 'Legacy EN Project Consultancy (-se7)'),
  ('/project-consultanct-se7.html', '/en/services/project-consultancy', 301, 'Legacy cic.com.vn', true, 'Legacy EN Project Consultancy live typo (-se7)'),
  ('/steel-industry-solutions-consultancy-se8.html', '/en/services/steel-industry-solutions', 301, 'Legacy cic.com.vn', true, 'Legacy EN Steel Industry Solutions (-se8)'),
  ('/unit-price-setting-price-index-consultancy-se9.html', '/en/services/unit-price-and-price-index-consulting', 301, 'Legacy cic.com.vn', true, 'Legacy EN Unit Price Consulting (-se9)'),
  ('/consulting-on-greenhouse-gas-inventory-s14.html', '/en/services/greenhouse-gas-inventory', 301, 'Legacy cic.com.vn', true, 'Legacy EN GHG Inventory (-s14 EN slug)')
ON CONFLICT (source_path) DO NOTHING;

-- 2. Align cic_config_modules with https://www.cic.com.vn/ VI & EN brand SEO metadata
UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(
    NULLIF(btrim(value_seo_title), ''),
    'CIC - Công ty Cổ phần Công nghệ và Tư vấn CIC'
  ),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Công ty Cổ phần Công nghệ và Tư vấn CIC - Giải pháp phần mềm, thiết bị KHKT và dịch vụ tư vấn chuyển đổi số, BIM, ESG hàng đầu Việt Nam.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'CIC, phần mềm xây dựng, BIM, chuyển đổi số, tư vấn xây dựng, thiết bị khoa học kỹ thuật, ESG, kiểm kê khí nhà kính'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Trang chủ' THEN 'Home'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(
    NULLIF(btrim(value_seo_title_en), ''),
    'CIC Technology & Consultancy Joint-Stock Company'
  ),
  value_seo_description_en = COALESCE(
    NULLIF(btrim(value_seo_description_en), ''),
    'CIC Technology & Consultancy Joint-Stock Company - Leading engineering software, scientific equipment, BIM, digital transformation and ESG consultancy in Vietnam.'
  ),
  value_seo_keyword_en = COALESCE(
    NULLIF(btrim(value_seo_keyword_en), ''),
    'CIC Vietnam, engineering software, BIM consultancy, digital transformation, scientific equipment, ESG, GHG inventory'
  ),
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en'),
  updated_at = NOW()
WHERE module = 'home' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Sản phẩm & Giải pháp Công nghệ'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Danh mục phần mềm kỹ thuật, giải pháp BIM, thiết bị đo đạc và công nghệ công nghiệp do CIC phân phối và triển khai.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'sản phẩm CIC, phần mềm kỹ thuật, thiết bị thí nghiệm, BIM software, giải pháp công nghệ'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/products'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Trang chủ sản phẩm' THEN 'Products & Solutions'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Products & Technology Solutions'),
  value_seo_description_en = CASE
    WHEN NULLIF(btrim(value_seo_description_en), '') IS NULL OR btrim(value_seo_description_en) = 'Sản phẩm'
      THEN 'Explore engineering software, BIM platforms, industrial technologies, and scientific equipment provided by CIC.'
    ELSE value_seo_description_en
  END,
  value_seo_keyword_en = CASE
    WHEN NULLIF(btrim(value_seo_keyword_en), '') IS NULL OR btrim(value_seo_keyword_en) = 'Sản phẩm'
      THEN 'CIC products, engineering software, BIM software, scientific equipment, industrial technology'
    ELSE value_seo_keyword_en
  END,
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/products'),
  updated_at = NOW()
WHERE module = 'products' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Tin Tức & Truyền Thông'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Cập nhật tin tức doanh nghiệp CIC, chia sẻ kiến thức chuyên ngành xây dựng, công nghệ BIM, chuyển đổi số và quan hệ cổ đông.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'tin tức CIC, tin chuyên ngành xây dựng, công nghệ BIM, quan hệ cổ đông CIC'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/news'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Trang chủ tin tức' THEN 'News & Media'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'News & Media'),
  value_seo_description_en = CASE
    WHEN NULLIF(btrim(value_seo_description_en), '') IS NULL OR btrim(value_seo_description_en) = 'Tin tức'
      THEN 'Latest company updates, industry insights, BIM knowledge, digital transformation news, and investor relations from CIC.'
    ELSE value_seo_description_en
  END,
  value_seo_keyword_en = CASE
    WHEN NULLIF(btrim(value_seo_keyword_en), '') IS NULL OR btrim(value_seo_keyword_en) = 'Tin tức'
      THEN 'CIC news, engineering insights, BIM news, digital transformation, investor relations'
    ELSE value_seo_keyword_en
  END,
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/news'),
  updated_at = NOW()
WHERE module = 'news' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Dịch vụ Tư vấn & Giải pháp'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Dịch vụ tư vấn BIM, tư vấn xây dựng, chuyển đổi số, đánh giá sản lượng điện gió, kiểm kê khí nhà kính và Web 360 từ CIC.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'dịch vụ CIC, tư vấn BIM, tư vấn xây dựng, kiểm kê khí nhà kính, điện gió bankable, Web 360'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/services'),
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Consultancy & Engineering Services'),
  value_seo_description_en = COALESCE(
    NULLIF(btrim(value_seo_description_en), ''),
    'BIM consultancy, construction & project consultancy, steel industry solutions, GHG inventory, wind yield assessment, and 360 web services.'
  ),
  value_seo_keyword_en = COALESCE(
    NULLIF(btrim(value_seo_keyword_en), ''),
    'CIC services, BIM consultancy, construction consultancy, GHG inventory, wind power assessment, 360 web'
  ),
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/services'),
  updated_at = NOW()
WHERE module = 'services' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Dự án Tiêu biểu'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Tổng hợp các dự án chuyển đổi số, ứng dụng BIM, cung cấp phần mềm và thiết bị kỹ thuật tiêu biểu do CIC triển khai.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'dự án CIC, dự án BIM, dự án hạ tầng, chuyển đổi số xây dựng'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/projects'),
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Featured Projects'),
  value_seo_description_en = COALESCE(
    NULLIF(btrim(value_seo_description_en), ''),
    'Featured BIM, digital transformation, engineering software, and technical infrastructure projects delivered by CIC.'
  ),
  value_seo_keyword_en = COALESCE(
    NULLIF(btrim(value_seo_keyword_en), ''),
    'CIC projects, BIM projects, infrastructure engineering, digital transformation'
  ),
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/projects'),
  updated_at = NOW()
WHERE module = 'projects' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Sự kiện & Hội thảo'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Lịch hội thảo chuyên đề, webinar đào tạo phần mềm kỹ thuật, công nghệ BIM và chuyển đổi số cùng CIC.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'sự kiện CIC, hội thảo BIM, webinar kỹ thuật, đào tạo phần mềm'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/events'),
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Events & Webinars'),
  value_seo_description_en = COALESCE(
    NULLIF(btrim(value_seo_description_en), ''),
    'Upcoming workshops, engineering software training webinars, BIM conferences, and industry events hosted by CIC.'
  ),
  value_seo_keyword_en = COALESCE(
    NULLIF(btrim(value_seo_keyword_en), ''),
    'CIC events, BIM webinars, engineering workshops, software training'
  ),
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/events'),
  updated_at = NOW()
WHERE module = 'events' AND view = 'home';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Liên hệ & Tư vấn giải pháp'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Kết nối với Công ty Cổ phần Công nghệ và Tư vấn CIC để nhận tư vấn phần mềm kỹ thuật, thiết bị, BIM và chuyển đổi số.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'liên hệ CIC, tư vấn giải pháp công nghệ, báo giá phần mềm CIC'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/contact'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Liên hệ' THEN 'Contact'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Contact CIC Technology'),
  value_seo_description_en = CASE
    WHEN NULLIF(btrim(value_seo_description_en), '') IS NULL OR btrim(value_seo_description_en) = 'Liên hệ'
      THEN 'Get in touch with CIC Technology & Consultancy Joint-Stock Company for software, engineering equipment, and BIM consultancy.'
    ELSE value_seo_description_en
  END,
  value_seo_keyword_en = CASE
    WHEN NULLIF(btrim(value_seo_keyword_en), '') IS NULL OR btrim(value_seo_keyword_en) = 'Liên hệ'
      THEN 'contact CIC, CIC Vietnam, engineering software inquiry, BIM consultation'
    ELSE value_seo_keyword_en
  END,
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/contact'),
  updated_at = NOW()
WHERE module = 'contact' AND view = 'contact';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Tìm kiếm giải pháp & Tin tức'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Tìm kiếm sản phẩm, phần mềm kỹ thuật, giải pháp chuyển đổi số, dịch vụ tư vấn và tin tức tại CIC.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'tìm kiếm CIC, tìm phần mềm kỹ thuật, tra cứu giải pháp'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/search'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Tìm kiếm sản phẩm' THEN 'Search'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'Search Solutions & Insights'),
  value_seo_description_en = CASE
    WHEN NULLIF(btrim(value_seo_description_en), '') IS NULL OR btrim(value_seo_description_en) = 'Tìm kiếm'
      THEN 'Search CIC engineering software, technology products, consultancy services, projects, and news.'
    ELSE value_seo_description_en
  END,
  value_seo_keyword_en = CASE
    WHEN NULLIF(btrim(value_seo_keyword_en), '') IS NULL OR btrim(value_seo_keyword_en) = 'Tìm kiếm'
      THEN 'search CIC, find engineering software, consultancy search'
    ELSE value_seo_keyword_en
  END,
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/search'),
  updated_at = NOW()
WHERE module = 'products' AND view = 'search';

UPDATE cic_web.cic_config_modules
SET
  value_seo_title = COALESCE(NULLIF(btrim(value_seo_title), ''), 'Giới thiệu về CIC'),
  value_seo_description = COALESCE(
    NULLIF(btrim(value_seo_description), ''),
    'Thông tin giới thiệu Công ty Cổ phần Công nghệ và Tư vấn CIC, cơ cấu tổ chức, năng lực kinh nghiệm và chính sách.'
  ),
  value_seo_keyword = COALESCE(
    NULLIF(btrim(value_seo_keyword), ''),
    'giới thiệu CIC, cơ cấu tổ chức CIC, năng lực kinh nghiệm CIC'
  ),
  canonical_path = COALESCE(NULLIF(btrim(canonical_path), ''), '/gioi-thieu'),
  title_en = CASE
    WHEN NULLIF(btrim(title_en), '') IS NULL OR btrim(title_en) = 'Danh mục trang tĩnh' THEN 'About CIC'
    ELSE title_en
  END,
  value_seo_title_en = COALESCE(NULLIF(btrim(value_seo_title_en), ''), 'About CIC Technology'),
  value_seo_description_en = COALESCE(
    NULLIF(btrim(value_seo_description_en), ''),
    'Learn about CIC Technology & Consultancy Joint-Stock Company, organizational structure, capabilities, and corporate policies.'
  ),
  value_seo_keyword_en = COALESCE(
    NULLIF(btrim(value_seo_keyword_en), ''),
    'about CIC, CIC organization, CIC experience and capabilities'
  ),
  canonical_path_en = COALESCE(NULLIF(btrim(canonical_path_en), ''), '/en/about'),
  updated_at = NOW()
WHERE module = 'contents' AND view = 'cat';
