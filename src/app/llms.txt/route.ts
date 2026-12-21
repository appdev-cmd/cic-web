import { NextResponse } from 'next/server';
import { getPostgresClient } from '@/server/db/postgres';
import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

function cleanSummary(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export async function GET() {
  const siteUrl = CANONICAL_SITE_URL.replace(/\/+$/, '');

  let services: { title: string | null; alias: string | null; summary: string | null }[] = [];
  let products: { name: string | null; alias: string | null; summary: string | null }[] = [];
  let news: { title: string | null; alias: string | null; summary: string | null }[] = [];

  try {
    const sql = getPostgresClient();
    [services, products, news] = await Promise.all([
      sql<{ title: string | null; alias: string | null; summary: string | null }[]>`
        SELECT title, alias, summary
        FROM cic_services
        WHERE published::int = 1
          AND alias IS NOT NULL AND btrim(alias) != ''
        ORDER BY ordering, id
        LIMIT 15
      `.catch(() => []),
      sql<{ name: string | null; alias: string | null; summary: string | null }[]>`
        SELECT name, alias, summary
        FROM cic_products
        WHERE published = true
          AND alias IS NOT NULL AND btrim(alias) != ''
        ORDER BY COALESCE(edited_time, created_time) DESC NULLS LAST, id DESC
        LIMIT 20
      `.catch(() => []),
      sql<{ title: string | null; alias: string | null; summary: string | null }[]>`
        SELECT n.title, n.alias, n.summary
        FROM cic_news n
        JOIN cic_news_categories c ON c.id = n.category_id AND c.published = true
        WHERE n.published = true
          AND (n.start_time IS NULL OR n.start_time <= NOW())
          AND n.alias IS NOT NULL AND btrim(n.alias) != ''
        ORDER BY COALESCE(n.updated_time, n.created_time) DESC NULLS LAST, n.id DESC
        LIMIT 15
      `.catch(() => []),
    ]);
  } catch {
    // Fallback cleanly to core links if database is temporarily unavailable
  }

  const lines: string[] = [
    '# Công ty Cổ phần Công nghệ và Tư vấn CIC (CIC Technology & Consultancy Corp.)',
    '',
    `> Công ty Cổ phần Công nghệ và Tư vấn CIC (${siteUrl}) là doanh nghiệp khoa học công nghệ hàng đầu Việt Nam (tiền thân thuộc Bộ Xây dựng, thành lập từ năm 1990), chuyên cung cấp phần mềm kỹ thuật xây dựng, giải pháp BIM/CAD, chuyển đổi số quản lý dự án (PMS-CDE), thiết bị thí nghiệm & robot công trình, và tư vấn kiểm kê khí nhà kính / phát triển bền vững (ESG & NetZero 2050).`,
    '',
    '## Hệ sinh thái số CIC',
    '',
    `- [Trang chủ CIC](${siteUrl}/)`,
    `- [Giới thiệu CIC](${siteUrl}/gioi-thieu)`,
    `- [Danh mục Sản phẩm & Phần mềm](${siteUrl}/products)`,
    `- [Dịch vụ Tư vấn & Triển khai](${siteUrl}/services)`,
    `- [Dự án Tiêu biểu](${siteUrl}/projects)`,
    `- [Tin tức & Sự kiện](${siteUrl}/news)`,
    `- [Liên hệ](${siteUrl}/contact)`,
    '- [PMS-CDE — Nền tảng Quản lý Dự án & CDE](https://quanlyduanxaydung.vn/)',
    '- [enjiCAD — Phần mềm Thiết kế CAD 2D/3D](https://enjicad.vn/)',
    '- [enjiBIM — Phần mềm Thiết kế BIM 3D](https://enjibim.vn/)',
    '- [CIC Robotics — Tổ đội Robot Thi công](https://robotcongtrinh.vn/)',
    '- [CIC NetZero 2050 — Kiểm kê Khí nhà kính](https://app.netzero2050.vn/)',
    '- [ALTUS — Thiết bị Công nghiệp & Đo kiểm](https://altus.com.vn/)',
  ];

  if (services.length > 0) {
    lines.push('', '## Dịch vụ Tư vấn & Triển khai', '');
    for (const s of services) {
      if (!s.title || !s.alias) continue;
      const desc = cleanSummary(s.summary);
      lines.push(`- [${s.title.trim()}](${siteUrl}/services/${s.alias.trim()})${desc ? `: ${desc}` : ''}`);
    }
  }

  if (products.length > 0) {
    lines.push('', '## Sản phẩm & Giải pháp Nổi bật', '');
    for (const p of products) {
      if (!p.name || !p.alias) continue;
      const desc = cleanSummary(p.summary);
      lines.push(`- [${p.name.trim()}](${siteUrl}/products/${p.alias.trim()})${desc ? `: ${desc}` : ''}`);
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

  lines.push(
    '',
    '## Liên hệ',
    '',
    '- **Công ty Cổ phần Công nghệ và Tư vấn CIC**',
    '- **Trụ sở chính:** Tầng 4, Tòa nhà VG Building, Số 235 Nguyễn Trãi, Phường Khương Đình, Hà Nội',
    `- **Website:** ${siteUrl}`,
    '- **Email:** info@cic.com.vn',
    '',
  );

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
}
