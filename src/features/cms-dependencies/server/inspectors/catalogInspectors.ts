import 'server-only';
import type { Sql } from 'postgres';
import type { CmsDependencyGroup } from '../../types';
import {
  buildSearchHref,
  DEPENDENCY_LIST_LIMIT,
  formatPublishStatus,
  parseCsvNumericIds,
  parseNumericId,
  pickLocalizedText,
  SALES_OWNER_SLOTS,
} from './shared';

async function inspectStaticPageReferences(
  sql: Sql,
  entityType: 'product' | 'service',
  entityId: number,
  locale: 'vi' | 'en',
): Promise<CmsDependencyGroup | null> {
  const countRows = await sql<Array<{ cnt: number }>>`
    SELECT count(DISTINCT r.id)::int AS cnt
    FROM cic_content_page_section_references r
    JOIN cic_content_page_sections s ON s.id = r.section_id
    JOIN cic_content_page_revisions rev ON rev.id = s.revision_id
    JOIN cic_content_pages p
      ON p.id = rev.page_id
     AND (p.draft_revision_id = rev.id OR p.published_revision_id = rev.id)
    WHERE r.entity_type = ${entityType}
      AND r.entity_id = ${entityId}
  `;
  const totalCount = Number(countRows[0]?.cnt ?? 0);
  if (totalCount === 0) return null;

  const rows = await sql<Array<{ ref_id: string; page_name: string; section_key: string; rev_state: string }>>`
    SELECT DISTINCT ON (r.id)
      r.id::text AS ref_id,
      p.name AS page_name,
      s.section_key,
      rev.state AS rev_state
    FROM cic_content_page_section_references r
    JOIN cic_content_page_sections s ON s.id = r.section_id
    JOIN cic_content_page_revisions rev ON rev.id = s.revision_id
    JOIN cic_content_pages p
      ON p.id = rev.page_id
     AND (p.draft_revision_id = rev.id OR p.published_revision_id = rev.id)
    WHERE r.entity_type = ${entityType}
      AND r.entity_id = ${entityId}
    ORDER BY r.id
    LIMIT ${DEPENDENCY_LIST_LIMIT}
  `;

  return {
    relationKey: entityType === 'product' ? 'product.referenced_by_pages' : 'service.referenced_by_pages',
    title: locale === 'en' ? 'Referenced in Static Pages' : 'Đang hiển thị trên Trang tĩnh',
    description:
      'Nếu xóa, mục này sẽ tự biến mất khỏi các block được ghim thủ công trên trang tĩnh (có thể gỡ trước ngay tại đây).',
    blocking: false,
    actionKind: 'unlink',
    totalCount,
    unlinkItemLabel: 'Gỡ',
    unlinkAllLabel: 'Gỡ khỏi trang tĩnh',
    items: rows.map((row) => ({
      id: row.ref_id,
      label: row.page_name,
      secondaryLabel: `Block: ${row.section_key}`,
      status: row.rev_state === 'published' ? 'Đang xuất bản' : 'Bản nháp',
      cmsHref: '/cms/static-pages',
    })),
  };
}

export async function inspectProductDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [product] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_products WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = product ? pickLocalizedText(locale, product.name, product.name_en, `#${id}`) : `Sản phẩm #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [projCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_projects_products_rel WHERE product_id = ${id}`;
  if (Number(projCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; title: string | null; title_en: string | null; published: boolean }>>`
      SELECT pr.id::text AS id, pr.title, pr.title_en, pr.published
      FROM cic_projects_products_rel r
      JOIN cic_projects pr ON pr.id = r.project_id
      WHERE r.product_id = ${id}
      ORDER BY pr.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'product.used_by_projects',
      title: 'Dự án đang sử dụng sản phẩm này',
      description: 'Cần gỡ sản phẩm khỏi danh sách sản phẩm liên quan của các dự án bên dưới trước khi xóa.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(projCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả dự án',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.title, row.title_en, `Dự án #${row.id}`);
        return { id: row.id, label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/projects', label) };
      }),
    });
  }

  const [svcCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_services_products_rel WHERE product_id = ${id}`;
  if (Number(svcCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: number; title: string | null; title_en: string | null; published: number | null }>>`
      SELECT s.id, s.title, s.title_en, s.published
      FROM cic_services_products_rel r
      JOIN cic_services s ON s.id = r.service_id
      WHERE r.product_id = ${id}
      ORDER BY s.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'product.used_by_services',
      title: 'Dịch vụ đang gắn sản phẩm này',
      description: 'Cần gỡ sản phẩm khỏi danh sách sản phẩm liên quan của các dịch vụ bên dưới trước khi xóa.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(svcCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả dịch vụ',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.title, row.title_en, `Dịch vụ #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/services', label) };
      }),
    });
  }

  const [relCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_products_related_rel WHERE related_product_id = ${id}`;
  if (Number(relCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
      SELECT p.id, p.name, p.name_en, p.published
      FROM cic_products_related_rel r
      JOIN cic_products p ON p.id = r.product_id
      WHERE r.related_product_id = ${id}
      ORDER BY p.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'product.related_by_products',
      title: 'Sản phẩm khác đang trỏ "Sản phẩm liên quan"',
      description: 'Các sản phẩm bên dưới đang chọn sản phẩm này làm sản phẩm liên quan.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(relCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ tất cả liên kết',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.name, row.name_en, `Sản phẩm #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/products', label) };
      }),
    });
  }

  const pageRefGroup = await inspectStaticPageReferences(sql, 'product', id, locale);
  if (pageRefGroup) groups.push(pageRefGroup);

  return { entityLabel, groups };
}

export async function inspectServiceDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [svc] = await sql<Array<{ id: number; title: string | null; title_en: string | null }>>`
    SELECT id, title, title_en FROM cic_services WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = svc ? pickLocalizedText(locale, svc.title, svc.title_en, `#${id}`) : `Dịch vụ #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [projCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_projects_services_rel WHERE service_id = ${id}`;
  if (Number(projCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: string; title: string | null; title_en: string | null; published: boolean }>>`
      SELECT pr.id::text AS id, pr.title, pr.title_en, pr.published
      FROM cic_projects_services_rel r
      JOIN cic_projects pr ON pr.id = r.project_id
      WHERE r.service_id = ${id}
      ORDER BY pr.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'service.used_by_projects',
      title: 'Dự án đang sử dụng dịch vụ này',
      description: 'Cần gỡ dịch vụ khỏi các dự án bên dưới trước khi xóa để tránh lỗi khóa ngoại.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(projCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả dự án',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.title, row.title_en, `Dự án #${row.id}`);
        return { id: row.id, label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/projects', label) };
      }),
    });
  }

  const pageRefGroup = await inspectStaticPageReferences(sql, 'service', id, locale);
  if (pageRefGroup) groups.push(pageRefGroup);

  return { entityLabel, groups };
}

export async function inspectProductCategoryDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [cat] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_products_categories WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = cat ? pickLocalizedText(locale, cat.name, cat.name_en, `#${id}`) : `Danh mục #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [childCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_products_categories WHERE parent_id = ${id}`;
  if (Number(childCount?.cnt ?? 0) > 0) {
    const [rows, options] = await Promise.all([
      sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
        SELECT id, name, name_en, published FROM cic_products_categories WHERE parent_id = ${id} ORDER BY ordering, id LIMIT ${DEPENDENCY_LIST_LIMIT}
      `,
      sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
        SELECT id, name, name_en FROM cic_products_categories WHERE id <> ${id} AND (parent_id IS NULL OR parent_id <> ${id}) ORDER BY name, id LIMIT 200
      `,
    ]);
    groups.push({
      relationKey: 'product_category.child_categories',
      title: 'Danh mục con trực thuộc',
      description: 'Bạn có thể chuyển các danh mục con ra cấp gốc ("Gỡ") hoặc chuyển sang danh mục cha khác.',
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
        cmsHref: '/cms/product-settings/categories',
      })),
    });
  }

  const [prodCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_products_categories_rel WHERE category_id = ${id}`;
  if (Number(prodCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
      SELECT p.id, p.name, p.name_en, p.published
      FROM cic_products_categories_rel r
      JOIN cic_products p ON p.id = r.product_id
      WHERE r.category_id = ${id}
      ORDER BY p.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'product_category.used_by_products',
      title: 'Sản phẩm đang thuộc danh mục này',
      description: 'Cần gỡ sản phẩm khỏi danh mục này hoặc mở sang sản phẩm để chọn danh mục khác.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(prodCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả sản phẩm',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.name, row.name_en, `Sản phẩm #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/products', label) };
      }),
    });
  }

  return { entityLabel, groups };
}

export async function inspectProductApplicationDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [app] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_application WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = app ? pickLocalizedText(locale, app.name, app.name_en, `#${id}`) : `Lĩnh vực #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [prodCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_products_applications_rel WHERE application_id = ${id}`;
  if (Number(prodCount?.cnt ?? 0) > 0) {
    const rows = await sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
      SELECT p.id, p.name, p.name_en, p.published
      FROM cic_products_applications_rel r
      JOIN cic_products p ON p.id = r.product_id
      WHERE r.application_id = ${id}
      ORDER BY p.id DESC
      LIMIT ${DEPENDENCY_LIST_LIMIT}
    `;
    groups.push({
      relationKey: 'product_application.used_by_products',
      title: 'Sản phẩm đang gắn lĩnh vực ứng dụng này',
      description: 'Có thể gỡ trực tiếp lĩnh vực này khỏi danh sách sản phẩm bên dưới trước khi xóa.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: Number(prodCount.cnt),
      unlinkItemLabel: 'Gỡ',
      unlinkAllLabel: 'Gỡ khỏi tất cả sản phẩm',
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.name, row.name_en, `Sản phẩm #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/products', label) };
      }),
    });
  }

  return { entityLabel, groups };
}

export async function inspectProductTypeDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [typeRow] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_products_types WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = typeRow ? pickLocalizedText(locale, typeRow.name, typeRow.name_en, `#${id}`) : `Loại SP #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [prodCount] = await sql<Array<{ cnt: number }>>`SELECT count(*)::int AS cnt FROM cic_products WHERE types_id = ${id}`;
  if (Number(prodCount?.cnt ?? 0) > 0) {
    const [rows, options] = await Promise.all([
      sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
        SELECT id, name, name_en, published FROM cic_products WHERE types_id = ${id} ORDER BY id DESC LIMIT ${DEPENDENCY_LIST_LIMIT}
      `,
      sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
        SELECT id, name, name_en FROM cic_products_types WHERE id <> ${id} ORDER BY ordering, id LIMIT 100
      `,
    ]);
    groups.push({
      relationKey: 'product_type.used_by_products',
      title: 'Sản phẩm đang thuộc loại sản phẩm này',
      description: 'Chọn một loại sản phẩm thay thế để chuyển toàn bộ sản phẩm trước khi xóa.',
      blocking: true,
      actionKind: 'reassign',
      totalCount: Number(prodCount.cnt),
      reassignLabel: 'Chuyển sang loại SP',
      reassignOptions: options.map((opt) => ({
        id: String(opt.id),
        label: pickLocalizedText(locale, opt.name, opt.name_en, `#${opt.id}`),
      })),
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.name, row.name_en, `Sản phẩm #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/products', label) };
      }),
    });
  }

  return { entityLabel, groups };
}

export async function inspectProductBrandDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [brand] = await sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
    SELECT id, name, name_en FROM cic_manufactories WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = brand ? pickLocalizedText(locale, brand.name, brand.name_en, `#${id}`) : `Hãng #${id}`;
  const groups: CmsDependencyGroup[] = [];

  const [prodCount] = await sql<Array<{ cnt: number }>>`
    SELECT count(*)::int AS cnt FROM cic_products
    WHERE CASE WHEN manufactory ~ '^[0-9]+$' THEN manufactory::int END = ${id}
  `;
  if (Number(prodCount?.cnt ?? 0) > 0) {
    const [rows, options] = await Promise.all([
      sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
        SELECT id, name, name_en, published FROM cic_products
        WHERE CASE WHEN manufactory ~ '^[0-9]+$' THEN manufactory::int END = ${id}
        ORDER BY id DESC
        LIMIT ${DEPENDENCY_LIST_LIMIT}
      `,
      sql<Array<{ id: number; name: string | null; name_en: string | null }>>`
        SELECT id, name, name_en FROM cic_manufactories WHERE id <> ${id} ORDER BY name, id LIMIT 200
      `,
    ]);
    groups.push({
      relationKey: 'product_brand.used_by_products',
      title: 'Sản phẩm đang thuộc hãng sản xuất này',
      description: 'Chọn hãng sản xuất thay thế để chuyển toàn bộ sản phẩm trước khi xóa.',
      blocking: true,
      actionKind: 'reassign',
      totalCount: Number(prodCount.cnt),
      reassignLabel: 'Chuyển sang hãng',
      reassignOptions: options.map((opt) => ({
        id: String(opt.id),
        label: pickLocalizedText(locale, opt.name, opt.name_en, `#${opt.id}`),
      })),
      items: rows.map((row) => {
        const label = pickLocalizedText(locale, row.name, row.name_en, `Sản phẩm #${row.id}`);
        return { id: String(row.id), label, status: formatPublishStatus(row.published), cmsHref: buildSearchHref('/cms/products', label) };
      }),
    });
  }

  return { entityLabel, groups };
}

export async function inspectSalesOwnerDependencies(sql: Sql, rawId: string, locale: 'vi' | 'en') {
  const id = parseNumericId(rawId);
  const [owner] = await sql<Array<Record<string, unknown>>>`
    SELECT id, name, name_en, lienhe, lienhe_kd, lienhe_kt, lienhe_kdmb, lienhe_kdmn
    FROM cic_business WHERE id = ${id} LIMIT 1
  `;
  const entityLabel = owner ? pickLocalizedText(locale, owner.name, owner.name_en, `#${id}`) : `Nhân sự #${id}`;
  const groups: CmsDependencyGroup[] = [];
  if (!owner) return { entityLabel, groups };

  const slotsByProduct = new Map<number, string[]>();
  for (const slot of SALES_OWNER_SLOTS) {
    for (const productId of parseCsvNumericIds(owner[slot.column])) {
      const existing = slotsByProduct.get(productId) ?? [];
      if (!existing.includes(slot.label)) existing.push(slot.label);
      slotsByProduct.set(productId, existing);
    }
  }

  const allIds = [...slotsByProduct.keys()];
  if (allIds.length > 0) {
    const productRows = await sql<Array<{ id: number; name: string | null; name_en: string | null; published: boolean | null }>>`
      SELECT id, name, name_en, published
      FROM cic_products
      WHERE id = ANY(${allIds.slice(0, DEPENDENCY_LIST_LIMIT)}::int[])
    `;
    const productMap = new Map(productRows.map((p) => [Number(p.id), p]));

    groups.push({
      relationKey: 'sales_owner.assigned_products',
      title: 'Sản phẩm đang gán nhân sự phụ trách này',
      description: 'Có thể bỏ gán từng sản phẩm hoặc bỏ gán tất cả trước khi xóa nhân sự.',
      blocking: true,
      actionKind: 'unlink',
      totalCount: allIds.length,
      unlinkItemLabel: 'Bỏ gán',
      unlinkAllLabel: 'Bỏ gán tất cả',
      items: allIds.slice(0, DEPENDENCY_LIST_LIMIT).map((productId) => {
        const prod = productMap.get(productId);
        const label = prod
          ? pickLocalizedText(locale, prod.name, prod.name_en, `Sản phẩm #${productId}`)
          : `Sản phẩm #${productId} (không còn tồn tại)`;
        return {
          id: String(productId),
          label,
          secondaryLabel: `Vai trò: ${(slotsByProduct.get(productId) ?? []).join(', ')}`,
          status: prod ? formatPublishStatus(prod.published) : 'Đã xóa',
          cmsHref: prod ? buildSearchHref('/cms/products', label) : '/cms/products',
        };
      }),
    });
  }

  return { entityLabel, groups };
}
