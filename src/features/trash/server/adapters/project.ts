import 'server-only';
import type { Sql } from 'postgres';
import { z } from 'zod';
import type { TrashRestoreMode } from '../../types';
import type { TrashEntityAdapter, TrashInspection } from '../registry-types';

const nullableText = z.string().nullable();
const optionalNullableText = z.string().nullable().optional();
const nullableNumber = z.number().int().nullable();
const projectSnapshotSchema = z.object({
  version: z.literal(1),
  record: z.object({
    id: z.number().int().positive(),
    title: z.string().min(1).max(255),
    alias: z.string().min(1).max(255),
    tagline: nullableText,
    summary: nullableText,
    content: nullableText,
    layout_mode: z.string().optional(),
    layout_config: optionalNullableText,
    layout_config_en: optionalNullableText,
    sector: nullableText,
    solution: nullableText,
    technologies: z.array(z.string()),
    customer_name: nullableText,
    location: nullableText,
    title_en: optionalNullableText,
    alias_en: optionalNullableText,
    tagline_en: optionalNullableText,
    summary_en: optionalNullableText,
    content_en: optionalNullableText,
    sector_en: optionalNullableText,
    solution_en: optionalNullableText,
    location_en: optionalNullableText,
    start_year: nullableNumber,
    end_year: nullableNumber,
    is_ongoing: z.boolean(),
    image: nullableText,
    is_featured: z.boolean(),
    published: z.boolean(),
    ordering: z.number().int().min(0),
    seo_title: nullableText,
    seo_keyword: nullableText,
    seo_description: nullableText,
    seo_title_en: optionalNullableText,
    seo_keyword_en: optionalNullableText,
    seo_description_en: optionalNullableText,
    created_by: nullableNumber,
    updated_by: nullableNumber,
    created_time: z.string().datetime(),
    updated_time: z.string().datetime(),
  }),
  relations: z.object({
    productIds: z.array(z.number().int().positive()),
    serviceIds: z.array(z.number().int().positive()),
  }),
});

export type ProjectTrashSnapshot = z.infer<typeof projectSnapshotSchema>;

const toIso = (value: unknown) => new Date(String(value)).toISOString();
const nullable = (value: unknown) => value == null ? null : String(value);
const nullableInt = (value: unknown) => value == null ? null : Number(value);

export async function moveProjectToTrash(sql: Sql, projectId: number, actorId: number): Promise<{ trashId: string; title: string }> {
  const [row] = await sql`
    SELECT id,title,alias,tagline,summary,content,layout_mode,layout_config,layout_config_en,
      sector,solution,technologies,customer_name,location,
      title_en,alias_en,tagline_en,summary_en,content_en,sector_en,solution_en,location_en,
      start_year,end_year,is_ongoing,image,is_featured,published,ordering,seo_title,seo_keyword,
      seo_description,seo_title_en,seo_keyword_en,seo_description_en,
      created_by,updated_by,created_time,updated_time
    FROM cic_projects WHERE id=${projectId} FOR UPDATE
  `;
  if (!row) throw new Error('Không tìm thấy dự án.');

  const productRows = await sql`SELECT product_id FROM cic_projects_products_rel WHERE project_id=${projectId} ORDER BY ordering,product_id`;
  const serviceRows = await sql`SELECT service_id FROM cic_projects_services_rel WHERE project_id=${projectId} ORDER BY ordering,service_id`;
  const snapshot: ProjectTrashSnapshot = projectSnapshotSchema.parse({
    version: 1,
    record: {
      id: Number(row.id), title: String(row.title), alias: String(row.alias), tagline: nullable(row.tagline),
      summary: nullable(row.summary), content: nullable(row.content),
      layout_mode: row.layout_mode ? String(row.layout_mode) : 'classic',
      layout_config: nullable(row.layout_config),
      layout_config_en: nullable(row.layout_config_en),
      sector: nullable(row.sector), solution: nullable(row.solution),
      technologies: Array.isArray(row.technologies) ? row.technologies.map(String) : [], customer_name: nullable(row.customer_name),
      location: nullable(row.location),
      title_en: nullable(row.title_en), alias_en: nullable(row.alias_en), tagline_en: nullable(row.tagline_en),
      summary_en: nullable(row.summary_en), content_en: nullable(row.content_en), sector_en: nullable(row.sector_en),
      solution_en: nullable(row.solution_en), location_en: nullable(row.location_en),
      start_year: nullableInt(row.start_year), end_year: nullableInt(row.end_year),
      is_ongoing: Boolean(row.is_ongoing), image: nullable(row.image), is_featured: Boolean(row.is_featured),
      published: Boolean(row.published), ordering: Number(row.ordering), seo_title: nullable(row.seo_title),
      seo_keyword: nullable(row.seo_keyword), seo_description: nullable(row.seo_description),
      seo_title_en: nullable(row.seo_title_en), seo_keyword_en: nullable(row.seo_keyword_en),
      seo_description_en: nullable(row.seo_description_en),
      created_by: nullableInt(row.created_by),
      updated_by: nullableInt(row.updated_by), created_time: toIso(row.created_time), updated_time: toIso(row.updated_time),
    },
    relations: {
      productIds: productRows.map((item) => Number(item.product_id)),
      serviceIds: serviceRows.map((item) => Number(item.service_id)),
    },
  });

  const [trash] = await sql`
    INSERT INTO cic_trash_items
      (workspace,entity_type,entity_id,module,title_snapshot,payload_snapshot,original_url,status,deleted_by,purge_after,restore_state)
    VALUES
      ('vi','project',${String(projectId)},'projects',${snapshot.record.title},${sql.json(snapshot as never)},${`/projects/${snapshot.record.alias}`},'trashed',${actorId},now()+interval '30 days','draft')
    RETURNING id
  `;
  await sql`DELETE FROM cic_projects WHERE id=${projectId}`;
  return { trashId: String(trash.id), title: snapshot.record.title };
}

async function inspectProject(sql: Sql, rawSnapshot: unknown): Promise<TrashInspection> {
  const parsed = projectSnapshotSchema.safeParse(rawSnapshot);
  if (!parsed.success) return { status: 'schema_mismatch', details: 'Snapshot dự án không đúng phiên bản được hỗ trợ.', restoreModes: [] };
  const snapshot = parsed.data;
  const [idConflict] = await sql`SELECT 1 FROM cic_projects WHERE id=${snapshot.record.id} LIMIT 1`;
  if (idConflict) return { status: 'conflict', details: 'ID dự án gốc đã được sử dụng; cần xử lý thủ công trước khi phục hồi.', restoreModes: [] };
  const [aliasConflict] = await sql`SELECT 1 FROM cic_projects WHERE lower(alias)=lower(${snapshot.record.alias}) LIMIT 1`;
  const aliasEn = snapshot.record.alias_en?.trim() || null;
  const [aliasEnConflict] = aliasEn
    ? await sql`SELECT 1 FROM cic_projects WHERE lower(alias_en)=lower(${aliasEn}) LIMIT 1`
    : [null];
  const products = snapshot.relations.productIds.length
    ? await sql`SELECT id FROM cic_products WHERE id IN ${sql(snapshot.relations.productIds)}` : [];
  const services = snapshot.relations.serviceIds.length
    ? await sql`SELECT id FROM cic_services WHERE id IN ${sql(snapshot.relations.serviceIds)}` : [];
  if (products.length !== snapshot.relations.productIds.length || services.length !== snapshot.relations.serviceIds.length) {
    return { status: 'conflict', details: 'Một hoặc nhiều sản phẩm/dịch vụ liên quan không còn tồn tại.', restoreModes: [] };
  }
  if (aliasConflict) return { status: 'conflict', details: `Slug “${snapshot.record.alias}” đang được một dự án khác sử dụng.`, restoreModes: ['auto_rename'] };
  if (aliasEnConflict) return { status: 'conflict', details: `Slug tiếng Anh “${aliasEn}” đang được một dự án khác sử dụng.`, restoreModes: ['auto_rename'] };
  return { status: 'clear', details: 'Snapshot và các quan hệ dự án sẵn sàng phục hồi.', restoreModes: ['as_draft'] };
}

async function uniqueRestoredAlias(sql: Sql, original: string, column: 'alias' | 'alias_en' = 'alias') {
  const base = `${original.replace(/-restored(?:-\d+)?$/, '')}-restored`.slice(0, 240);
  let candidate = base;
  for (let suffix = 2; (await sql.unsafe(`SELECT 1 FROM cic_projects WHERE lower(${column})=lower($1) LIMIT 1`, [candidate])).length; suffix += 1) {
    candidate = `${base.slice(0, 246 - String(suffix).length)}-${suffix}`;
  }
  return candidate;
}

async function restoreProject(sql: Sql, rawSnapshot: unknown, mode: TrashRestoreMode) {
  const snapshot = projectSnapshotSchema.parse(rawSnapshot);
  const inspection = await inspectProject(sql, snapshot);
  if (!inspection.restoreModes.includes(mode)) throw new Error(inspection.details);
  const record = snapshot.record;
  const [aliasConflict] = await sql`SELECT 1 FROM cic_projects WHERE lower(alias)=lower(${record.alias}) LIMIT 1`;
  const alias = mode === 'auto_rename' && aliasConflict ? await uniqueRestoredAlias(sql, record.alias, 'alias') : record.alias;
  const rawAliasEn = record.alias_en?.trim() ? record.alias_en : null;
  const [aliasEnConflict] = rawAliasEn
    ? await sql`SELECT 1 FROM cic_projects WHERE lower(alias_en)=lower(${rawAliasEn}) LIMIT 1`
    : [null];
  const aliasEn = mode === 'auto_rename' && rawAliasEn && aliasEnConflict
    ? await uniqueRestoredAlias(sql, rawAliasEn, 'alias_en')
    : (record.alias_en ?? null);
  await sql`
    INSERT INTO cic_projects
      (id,title,alias,tagline,summary,content,layout_mode,layout_config,layout_config_en,sector,solution,technologies,customer_name,location,
       title_en,alias_en,tagline_en,summary_en,content_en,sector_en,solution_en,location_en,
       start_year,end_year,is_ongoing,image,is_featured,published,ordering,seo_title,seo_keyword,seo_description,
       seo_title_en,seo_keyword_en,seo_description_en,created_by,updated_by,created_time,updated_time)
    OVERRIDING SYSTEM VALUE
    VALUES
      (${record.id},${record.title},${alias},${record.tagline},${record.summary},${record.content},
       ${record.layout_mode ?? 'classic'},${record.layout_config ?? null},${record.layout_config_en ?? null},
       ${record.sector},${record.solution},
       ${sql.array(record.technologies ?? [], 1009)},${record.customer_name},${record.location},
       ${record.title_en ?? null},${aliasEn},${record.tagline_en ?? null},${record.summary_en ?? null},${record.content_en ?? null},
       ${record.sector_en ?? null},${record.solution_en ?? null},${record.location_en ?? null},
       ${record.start_year},${record.end_year},${record.is_ongoing},
       ${record.image},${record.is_featured},false,${record.ordering},${record.seo_title},${record.seo_keyword},${record.seo_description},
       ${record.seo_title_en ?? null},${record.seo_keyword_en ?? null},${record.seo_description_en ?? null},
       ${record.created_by},${record.updated_by},${record.created_time},now())
  `;
  for (const [ordering, productId] of snapshot.relations.productIds.entries()) {
    await sql`INSERT INTO cic_projects_products_rel (project_id,product_id,ordering) VALUES (${record.id},${productId},${ordering})`;
  }
  for (const [ordering, serviceId] of snapshot.relations.serviceIds.entries()) {
    await sql`INSERT INTO cic_projects_services_rel (project_id,service_id,ordering) VALUES (${record.id},${serviceId},${ordering})`;
  }
  return { title: record.title, restoredEntityId: String(record.id), restoredState: 'draft' as const, originalAlias: record.alias, restoredAlias: alias };
}

export const projectTrashAdapter: TrashEntityAdapter = {
  entityType: 'project', module: 'projects', label: 'Dự án', itemType: 'Dự án', workspace: 'vi',
  restoreState: 'draft', supportsPurge: true,
  getRevalidationTargets: () => [
    { path: '/cms/projects' },
    { path: '/projects' },
    { path: '/projects/[slug]', type: 'page' },
  ],
  parseSnapshot: (value) => projectSnapshotSchema.parse(value),
  inspect: inspectProject,
  restore: restoreProject,
  purge: async () => undefined,
  presentSnapshot: (value) => {
    const snapshot = projectSnapshotSchema.parse(value);
    return {
      version: snapshot.version,
      title: snapshot.record.title,
      slug: snapshot.record.alias,
      publishedBeforeDelete: snapshot.record.published,
      image: snapshot.record.image,
      productRelations: snapshot.relations.productIds.length,
      serviceRelations: snapshot.relations.serviceIds.length,
    };
  },
};
