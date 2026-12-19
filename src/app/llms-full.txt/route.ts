import { NextResponse } from 'next/server';
import { getPostgresClient } from '@/server/db/postgres';
import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

function cleanSummary(raw: string | null | undefined, maxLen = 220): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export async function GET() {
  const siteUrl = CANONICAL_SITE_URL.replace(/\/+$/, '');

  let services: { title: string | null; alias: string | null; summary: string | null }[] = [];
  let products: { name: string | null; alias: string | null; summary: string | null; manufactory_name: string | null }[] = [];
  let projects: { title: string | null; alias: string | null; summary: string | null }[] = [];
  let news: { title: string | null; alias: string | null; summary: string | null }[] = [];

  try {
    const sql = getPostgresClient();
    [services, products, projects, news] = await Promise.all([
      sql<{ title: string | null; alias: string | null; summary: string | null }[]>`
        SELECT title, alias, summary
        FROM cic_services
        WHERE published::int = 1
          AND alias IS NOT NULL AND btrim(alias) != ''
        ORDER BY ordering, id
        LIMIT 30
      `.catch(() => []),
      sql<{ name: string | null; alias: string | null; summary: string | null; manufactory_name: string | null }[]>`
        SELECT name, alias, summary, manufactory_name
        FROM cic_products
        WHERE published = true
          AND alias IS NOT NULL AND btrim(alias) != ''
        ORDER BY COALESCE(edited_time, created_time) DESC NULLS LAST, id DESC
        LIMIT 50
      `.catch(() => []),
      sql<{ title: string | null; alias: string | null; summary: string | null }[]>`
        SELECT title, alias, summary
        FROM cic_projects
        WHERE published = true
          AND alias IS NOT NULL AND btrim(alias) != ''
        ORDER BY created_time DESC NULLS LAST, id DESC
        LIMIT 25
      `.catch(() => []),
      sql<{ title: string | null; alias: string | null; summary: string | null }[]>`
        SELECT n.title, n.alias, n.summary
        FROM cic_news n
        JOIN cic_news_categories c ON c.id = n.category_id AND c.published = true
        WHERE n.published = true
          AND (n.start_time IS NULL OR n.start_time <= NOW())
          AND n.alias IS NOT NULL AND btrim(n.alias) != ''
        ORDER BY COALESCE(n.updated_time, n.created_time) DESC NULLS LAST, n.id DESC
        LIMIT 30
      `.catch(() => []),
    ]);
  } catch {
    // Graceful fallback if DB is temporarily unavailable
  }

  const lines: string[] = [
    '# Công ty Cổ phần Công nghệ và Tư vấn CIC — Tài liệu Đầy đủ (llms-full.txt)',
    '',
    `> Công ty Cổ phần Công nghệ và Tư vấn CIC (tên tiếng Anh: CIC Technology and Consultancy Corp., MST: 0100105749, thành lập ngày 27/11/1990 với tiền thân là Trung tâm Tin học — Bộ Xây dựng) là doanh nghiệp khoa học công nghệ hàng đầu Việt Nam trong các lĩnh vực: phần mềm kỹ thuật xây dựng, CAD/BIM (enjiCAD, enjiBIM), quản lý dự án & CDE (PMS-CDE), thiết bị đo kiểm & robot công trình (CIC Robotics, ALTUS), và tư vấn kiểm kê khí nhà kính / phát triển bền vững (CIC NetZero 2050).`,
    '',
    '## Thông tin Pháp nhân & Địa chỉ',
    '',
    '- **Tên chính thức:** Công ty Cổ phần Công nghệ và Tư vấn CIC',
    '- **Tên quốc tế:** CIC Technology and Consultancy Corp.',
    '- **Mã số thuế:** 0100105749',
    '- **Thành lập:** 27/11/1990 (Tiền thân: Trung tâm Tin học — Bộ Xây dựng)',
    '- **Trụ sở chính (Hà Nội):** Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Hà Nội | Điện thoại: 024 3976 1381',
    '- **Chi nhánh TP. Hồ Chí Minh:** Điện thoại: 0886 452 020 / (84-28) 6289 9022',
    `- **Website cổng chính:** ${siteUrl} (Tiếng Việt) | ${siteUrl}/en (English)`,
    '- **Email liên hệ:** info@cic.com.vn',
    '',
    '## Hệ sinh thái 7 Nền tảng Số CIC',
    '',
    `- [CIC — Cổng thông tin Tập đoàn](${siteUrl}/): Cổng sản phẩm, dịch vụ tư vấn, dự án tiêu biểu và tin tức chuyên ngành.`,
    '- [PMS-CDE — Quản lý Dự án & CDE](https://quanlyduanxaydung.vn/): Nền tảng Quản lý Dự án đầu tư xây dựng & Môi trường Dữ liệu Chung chuẩn ISO 19650.',
    '- [enjiCAD — Phần mềm CAD 2D/3D](https://enjicad.vn/): Phần mềm thiết kế CAD tương thích 100% DWG, bản quyền vĩnh viễn.',
    '- [enjiBIM — Phần mềm BIM 3D](https://enjibim.vn/): Thiết kế mô hình BIM 3D đa bộ môn Kiến trúc, Kết cấu, MEP hỗ trợ OpenBIM IFC 4.3.',
    '- [CIC Robotics — Robot Thi công](https://robotcongtrinh.vn/): Phân phối & cho thuê tổ đội robot thi công và tự động hóa công trường.',
    '- [CIC NetZero 2050 — Kiểm kê Khí nhà kính](https://app.netzero2050.vn/): Phần mềm kiểm kê khí nhà kính Scope 1/2 theo ISO 14064-1 và Nghị định 06/2022/NĐ-CP.',
    '- [ALTUS — Giải pháp Công nghệ & Thiết bị](https://altus.com.vn/): Thiết bị công nghiệp, giải pháp công nghệ xanh, IoT và phần mềm kỹ thuật.',
  ];

  if (services.length > 0) {
    lines.push('', '## Danh mục Dịch vụ Tư vấn & Triển khai', '');
    for (const s of services) {
      if (!s.title || !s.alias) continue;
      const desc = cleanSummary(s.summary);
      lines.push(`- [${s.title.trim()}](${siteUrl}/services/${s.alias.trim()})${desc ? `: ${desc}` : ''}`);
    }
  }

  if (products.length > 0) {
    lines.push('', '## Danh mục Sản phẩm & Phần mềm Chủ lực', '');
    for (const p of products) {
      if (!p.name || !p.alias) continue;
      const brand = p.manufactory_name && !/^(khác|other)$/i.test(p.manufactory_name.trim()) ? ` (${p.manufactory_name.trim()})` : '';
      const desc = cleanSummary(p.summary);
      lines.push(`- [${p.name.trim()}](${siteUrl}/products/${p.alias.trim()})${brand}${desc ? `: ${desc}` : ''}`);
    }
  }

  if (projects.length > 0) {
    lines.push('', '## Dự án Tiêu biểu đã Triển khai', '');
    for (const pr of projects) {
      if (!pr.title || !pr.alias) continue;
      const desc = cleanSummary(pr.summary);
      lines.push(`- [${pr.title.trim()}](${siteUrl}/projects/${pr.alias.trim()})${desc ? `: ${desc}` : ''}`);
    }
  }

  if (news.length > 0) {
    lines.push('', '## Tin tức & Kiến thức Chuyên ngành Mới nhất', '');
    for (const n of news) {
      if (!n.title || !n.alias) continue;
      const desc = cleanSummary(n.summary);
      lines.push(`- [${n.title.trim()}](${siteUrl}/news/${n.alias.trim()})${desc ? `: ${desc}` : ''}`);
    }
  }

  lines.push('');

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
}
