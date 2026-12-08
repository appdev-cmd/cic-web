-- Additional legacy https://www.cic.com.vn/ redirects discovered during full sitemap + crawl audit
INSERT INTO cic_web.cic_redirects (source_path, target_path, status_code, source, is_active, note)
VALUES
  ('/rss.xml', '/news', 301, 'Legacy cic.com.vn', true, 'Nguồn cấp RSS cũ chuyển về Tin tức'),
  ('/tim-kiem.html', '/search', 301, 'Legacy cic.com.vn', true, 'Trang tìm kiếm cũ (VI)'),
  ('/tim-kiem', '/search', 301, 'Legacy cic.com.vn', true, 'Đường dẫn tìm kiếm cũ không .html (VI)'),
  ('/search.html', '/en/search', 301, 'Legacy cic.com.vn', true, 'Legacy English search page'),
  ('/flipbooks/index.html', '/gioi-thieu/nang-luc-kinh-nghiem', 301, 'Legacy cic.com.vn', true, 'Flipbook hồ sơ năng lực CIC cũ')
ON CONFLICT (source_path) DO NOTHING;
