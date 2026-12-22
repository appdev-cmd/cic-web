import 'server-only';
import type { Sql } from 'postgres';
import type { CmsDependencyGroup } from '../../types';
import {
  buildSearchHref,
  DEPENDENCY_LIST_LIMIT,
  formatPublishStatus,
  parseNumericId,
  pickLocalizedText,
  resolveEmbedOwnerHref,
  resolveEmbedOwnerTypeLabel,
} from './shared';

export async function inspectNewsCategoryDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [cat] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_news_categories WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = cat ? pickLocalizedText(locale, cat.name, cat.name_en, `#${id}`) : `Danh mục #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [childCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_news_categories WHERE parent_id = ${id}`;
  if (Number(childCount?.cnt ?? 0) > 0) {
    const [rows, options] = await Promise.all([
      sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean }>>`
        SELECT id, name, name_en, published FROM cic_news_categories WHERE parent_id = ${id} ORDER BY ordering, id LIMIT ${DEPENDENCY_LIST_LIMIT}
      `,
      sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
        SELECT id, name, name_en FROM cic_news_categories WHERE id <> ${id} AND (parent_id IS NULL OR parent_id <> ${id}) ORDER BY name, id LIMIT 200
      `,
    ]);
    groups.push({
      relationKey: 'news_category.child_categories',
      title: 'Danh mục tin con trực thuộc',
      description: 'Bạn có thể đưa các danh mục con ra cấp gốc ("Đưa ra gốc") hoặc chuyển sang danh mục cha khác.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(childCount.cnt),
      unlinkItemLabel: 'Đưa ra gốc',
      unlinkAllLabel: 'Đưa tất cả ra gốc',
      reassignLabel: 'Chuyển sang danh mục cha',
      reassignOptions: options.map((opt) => ({
        id: String(opt.id),
        label: pickLocalizedText(locale, opt.name, opt.name_en, `#${opt.id}`),
      })),
      items: rows.map((row) => ({
        id: String(row.id),
        label: pickLocalizedText(locale, row.name, row.name_en, `Danh mục #${row.id}`),
        status: formatPublishStatus(row.published),
        cmsHref: '/cms/news/categories',
      })),
    });
  }

  const [newsCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_news WHERE category_id = ${id}`;
  if (Number(newsCount?.cnt ?? 0) > 0) {
    const [rows, options] = await Promise.all([
      sql<Array<{ id: number; title: string | null; title_en: string | null; published: boolean | null }>>`
        SELECT id, title, title_en, published FROM cic_news WHERE category_id = ${id} ORDER BY id DESC LIMIT ${DEPENDENCY_LIST_LIMIT}
      `,
      sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
        SELECT id, name, name_en FROM cic_news_categories WHERE id <> ${id} ORDER BY name, id LIMIT 200
      `,
    ]);
    groups.push({
      relationKey: 'news_category.used_by_news',
      title: 'Bài viết tin tức đang thuộc danh mục này',
      description: 'Mỗi bài viết cần thuộc một danh mục hợp lệ. Hãy chọn danh mục thay thế để chuyển trước khi xóa.',
      blocking: true,
      actionKind: 'reassign',
      totalCount: Number(newsCount.cnt),
      reassignLabel: 'Chuyển bài viết sang',
      reassignOptions: options.map((opt) => ({
        id: String(opt.id),
        label: pickLocalizedText(locale, opt.name, opt.name_en, `#${opt.id}`),
      })),
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.title, row.title_en, `Bài viết #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/news', label) };
      }),
    });
  }

  return { entityLabel, groups };
}

export async function inspectEmailTemplateDependencies(sql: Sql, rawId: string) {
  const id = parseNumericId(rawId);
  const [tpl] = await sql<Array<{ id: string; name: string }>>`
    SELECT id::text AS id, name FROM cic_email_templates WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = tpl?.name || `Mẫu email #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [formCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_forms
    WHERE deleted_at IS NULL
      AND (admin_email_template_id = ${id} OR confirmation_email_template_id = ${id})
  `;
  if (Number(formCount?.cnt ?? 0) > 0) {
    const rows = await sql<
      Array<{
        id: string;
        admin_name: string;
        title: string;
        status: string;
        admin_email_template_id: string | null;
        confirmation_email_template_id: string | null;
      }>
    >`
      SELECT
        id::text AS id,
        admin_name,
        title,
        status,
        admin_email_template_id::text AS admin_email_template_id,
        confirmation_email_template_id::text AS confirmation_email_template_id
      FROM cic_forms
      WHERE deleted_at IS NULL
        AND (admin_email_template_id = ${id} OR confirmation_email_template_id = ${id})
      ORDER BY id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'email_template.used_by_forms',
      title: 'Biểu mẫu đang sử dụng mẫu email này',
      description: 'Cần gỡ mẫu email khỏi cấu hình thông báo/xác nhận của biểu mẫu trước khi xóa.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(formCount.cnt),
      unlinkItemLabel: 'Gỡ mẫu',
      unlinkAllLabel: 'Gỡ khỏi tất cả biểu mẫu',
      items: rows.map((row) => {
        const roles: string[] = [];
        if (String(row.admin_email_template_id ?? '') === String(id)) roles.push('Email quản trị');
        if (String(row.confirmation_email_template_id ?? '') === String(id)) roles.push('Email xác nhận khách');
        const label = row.admin_name || row.title || `Biểu mẫu #${row.id}`;
        return {
          id: row.id,
          label,
          secondaryLabel: roles.join(' & '),
          status: formatPublishStatus(row.status),
          cmsHref: buildSearchHref('/cms/forms', label),
        };
      }),
    });
  }

  const [ctaCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_ctas WHERE deleted_at IS NULL AND email_template_id = ${id}
  `;
  if (Number(ctaCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; admin_name: string; code: string; status: string }>>`
      SELECT id::text AS id, admin_name, code, status
      FROM cic_ctas
      WHERE deleted_at IS NULL AND email_template_id = ${id}
      ORDER BY id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'email_template.used_by_ctas',
      title: 'Nút CTA đang sử dụng mẫu email này',
      description: 'Cần gỡ mẫu email khỏi các nút CTA bên dưới trước khi xóa.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(ctaCount.cnt),
      unlinkItemLabel: 'Gỡ mẫu',
      unlinkAllLabel: 'Gỡ khỏi tất cả CTA',
      items: rows.map((row) => ({
        id: row.id,
        label: row.admin_name || row.code,
        secondaryLabel: `Mã: ${row.code}`,
        status: formatPublishStatus(row.status),
        cmsHref: buildSearchHref('/cms/cta', row.admin_name || row.code),
      })),
    });
  }

  return { entityLabel, groups };
}

export async function inspectFormDependencies(sql: Sql, rawId: string) {
  const id = parseNumericId(rawId);
  const [form] = await sql<Array<{ id: string; admin_name: string; title: string }>>`
    SELECT id::text AS id, admin_name, title FROM cic_forms WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = form?.admin_name || form?.title || `Biểu mẫu #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [ctaCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_ctas WHERE deleted_at IS NULL AND form_id = ${id}
  `;
  if (Number(ctaCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; admin_name: string; code: string; status: string }>>`
      SELECT id::text AS id, admin_name, code, status
      FROM cic_ctas
      WHERE deleted_at IS NULL AND form_id = ${id}
      ORDER BY id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'form.used_by_ctas',
      title: 'Nút CTA đang mở biểu mẫu này',
      description: 'Khuyến nghị gỡ liên kết khỏi CTA trước khi ẩn/xóa biểu mẫu để tránh nút bấm bị lỗi.',
      blocking: false,
      actionKind: 'unlink',
      totalCount: Number(ctaCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả CTA',
      items: rows.map((row) => ({
        id: row.id,
        label: row.admin_name || row.code,
        secondaryLabel: `Mã: ${row.code}`,
        status: formatPublishStatus(row.status),
        cmsHref: buildSearchHref('/cms/cta', row.admin_name || row.code),
      })),
    });
  }

  const [embedCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_content_embeds WHERE form_id = ${id}
  `;
  if (Number(embedCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; owner_type: string; owner_id: string; field_key: string }>>`
      SELECT id::text AS id, owner_type, owner_id::text AS owner_id, field_key
      FROM cic_content_embeds
      WHERE form_id = ${id}
      ORDER BY id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'form.used_by_embeds',
      title: 'Nội dung đang nhúng biểu mẫu này',
      description: 'Có thể gỡ các khối nhúng trước khi xóa để tránh hiển thị khung trống.',
      blocking: false,
      actionKind: 'unlink',
      totalCount: Number(embedCount.cnt),
      unlinkItemLabel: 'Gỡ nhúng',
      unlinkAllLabel: 'Gỡ tất cả nhúng',
      items: rows.map((row) => ({
        id: row.id,
        label: `${resolveEmbedOwnerTypeLabel(row.owner_type)} #${row.owner_id}`,
        secondaryLabel: row.field_key ? `Vị trí: ${row.field_key}` : undefined,
        cmsHref: resolveEmbedOwnerHref(row.owner_type),
      })),
    });
  }

  const [subCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_form_submissions WHERE form_id = ${id}
  `;
  if (Number(subCount?.cnt ?? 0) > 0) {
    groups.push({
      relationKey: 'form.submissions',
      title: 'Lịch sử gửi dữ liệu khách hàng',
      description: 'Xóa mềm sẽ giữ nguyên lịch sử khách hàng đã gửi biểu mẫu (bạn vẫn xem được ở mục Yêu cầu khách hàng).',
      blocking: false,
      actionKind: 'navigate',
      totalCount: Number(subCount.cnt),
      items: [
        {
          id: String(id),
          label: `${Number(subCount.cnt)} lượt khách hàng đã gửi`,
          cmsHref: '/cms/customer-requests',
        },
      ],
    });
  }

  return { entityLabel, groups };
}

export async function inspectCtaDependencies(sql: Sql, rawId: string) {
  const id = parseNumericId(rawId);
  const [cta] = await sql<Array<{ id: string; admin_name: string; code: string }>>`
    SELECT id::text AS id, admin_name, code FROM cic_ctas WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = cta?.admin_name || cta?.code || `CTA #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [embedCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_content_embeds WHERE cta_id = ${id}
  `;
  if (Number(embedCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; owner_type: string; owner_id: string; field_key: string }>>`
      SELECT id::text AS id, owner_type, owner_id::text AS owner_id, field_key
      FROM cic_content_embeds
      WHERE cta_id = ${id}
      ORDER BY id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'cta.used_by_embeds',
      title: 'Nội dung đang nhúng CTA này',
      description: 'Gỡ nhúng trước khi xóa để tránh nút CTA không còn hoạt động trong bài viết/trang.',
      blocking: false,
      actionKind: 'unlink',
      totalCount: Number(embedCount.cnt),
      unlinkItemLabel: 'Gỡ nhúng',
      unlinkAllLabel: 'Gỡ tất cả nhúng',
      items: rows.map((row) => ({
        id: row.id,
        label: `${resolveEmbedOwnerTypeLabel(row.owner_type)} #${row.owner_id}`,
        secondaryLabel: row.field_key ? `Vị trí: ${row.field_key}` : undefined,
        cmsHref: resolveEmbedOwnerHref(row.owner_type),
      })),
    });
  }

  return { entityLabel, groups };
}

export async function inspectMenuGroupDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [grp] = await sql<Array<{ id: number; group_name: string | null; group_name_en: string | null }>>`
    SELECT id, group_name, group_name_en FROM cic_menus_groups WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = grp ? pickLocalizedText(locale, grp.group_name, grp.group_name_en, `Nhóm menu #${id}`) : `Nhóm menu #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [itemCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_menus_items WHERE group_id = ${id}`;
  if (Number(itemCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean }>>`
      SELECT id, name, name_en, published FROM cic_menus_items WHERE group_id = ${id} ORDER BY ordering, id LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'menu_group.menu_items',
      title: 'Mục menu sẽ bị xóa kèm nhóm này',
      description: 'Xóa nhóm menu sẽ xóa toàn bộ các mục menu con đang nằm bên trong.',
      blocking: false,
      actionKind: 'navigate',
      totalCount: Number(itemCount.cnt),
      items: rows.map((row) => ({
        id: String(row.id),
        label: pickLocalizedText(locale, row.name, row.name_en, `Mục menu #${row.id}`),
        status: formatPublishStatus(row.published),
        cmsHref: '/cms/frontend-menus',
      })),
    });
  }

  return { entityLabel, groups };
}
