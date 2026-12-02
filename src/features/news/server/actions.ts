'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requirePermission } from '@/server/auth/guards';
import { newsIdSchema, newsInputSchema, newsLocaleSchema } from '../schemas/newsInput';
import { saveNews, setNewsPlacement, setNewsPublished, trashNews } from './repository';
import { getCmsNewsContent, getCmsNewsDetailFields, invalidateCmsNewsCache } from './cms-queries';
import { invalidatePublicNewsCache } from './queries';
import { invalidateHomePageCache } from '@/features/static-pages/server/homeResolver';
import { getPostgresClient } from '@/server/db/postgres';
import { getLlmProvider } from '@/features/ai-operator/server/llm-provider';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';

const refresh = () => {
  invalidateCmsNewsCache();
  invalidatePublicNewsCache();
  invalidateHomePageCache();
  revalidatePath('/cms/news');
  revalidatePath('/news');
  revalidatePath('/news/[slug]', 'page');
  revalidatePath('/en/news');
  revalidatePath('/en/news/[slug]', 'page');
  revalidatePath('/');
  revalidatePath('/en');
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

export interface TranslateAndCreateEnNewsInput {
  sourceNewsId?: string | number | null;
  title: string;
  summary?: string;
  content?: string;
  seo_title?: string;
  seo_description?: string;
  seo_keyword?: string;
  tags?: string[];
  categoryId: string | number;
  image?: string;
  video?: string;
  fileUpload?: string;
  newsRelated?: string[];
  productsRelated?: string[];
  isHot?: boolean;
  showInHomepage?: boolean;
  ordering?: number;
  startTime?: string;
  endTime?: string;
}

export async function translateAndCreateEnNewsAction(input: TranslateAndCreateEnNewsInput) {
  await requirePermission('news', input.sourceNewsId ? 'edit' : 'create');
  const title = input.title?.trim();
  if (!title) {
    throw new Error('Vui lòng nhập tiêu đề bài viết trước khi dịch sang tiếng Anh.');
  }

  const fieldsToTranslate: Record<string, string> = { title };
  if (input.summary?.trim()) fieldsToTranslate.summary = input.summary.trim();
  if (input.content?.trim()) fieldsToTranslate.content = input.content.trim();
  if (input.seo_title?.trim()) fieldsToTranslate.seo_title = input.seo_title.trim();
  if (input.seo_description?.trim()) fieldsToTranslate.seo_description = input.seo_description.trim();
  if (input.seo_keyword?.trim()) fieldsToTranslate.seo_keyword = input.seo_keyword.trim();

  const llm = getLlmProvider();
  const systemPrompt = `You are a professional technical translator and technology journalist for CIC Technology (a leading AEC & engineering technology corporation in Vietnam).
Translate the provided key-value fields from Vietnamese into professional, engaging English for a B2B engineering audience.
CRITICAL RULES:
1. Preserve all HTML tags, classes, and attributes completely intact (e.g. <h2>, <h3>, <p>, <b>, <ul>, <li>, <a>, <table>, <tr>, <td>, <img>). Do NOT remove or modify HTML structure.
2. Use precise AEC, software engineering, and BIM terminology (e.g. Building Information Modeling, Structural Engineering, Geotechnical, Smart City, Digital Twin, Infrastructure Lifecycle).
3. Return a JSON object with the exact same keys containing the translated values:
{
  "title": "...",
  "summary": "...",
  "content": "...",
  "seo_title": "...",
  "seo_description": "...",
  "seo_keyword": "..."
}`;

  const raw = await llm.generateStructured<Record<string, string>>({
    systemPrompt,
    userPrompt: JSON.stringify(fieldsToTranslate),
    temperature: 0.2,
  });

  const translated =
    raw &&
    typeof raw === 'object' &&
    'translations' in raw &&
    typeof (raw as Record<string, unknown>).translations === 'object' &&
    (raw as Record<string, unknown>).translations !== null
      ? ((raw as Record<string, unknown>).translations as Record<string, string>)
      : raw && typeof raw === 'object'
      ? raw
      : {};

  const enTitle = String(translated.title || title).trim();
  const baseEnAlias = slugify(enTitle) || slugify(title);
  const sql = getPostgresClient();
  const sourceId =
    input.sourceNewsId && Number.isInteger(Number(input.sourceNewsId)) && Number(input.sourceNewsId) > 0
      ? Number(input.sourceNewsId)
      : null;

  let finalEnAlias = baseEnAlias;
  const isTaken = await sql.unsafe<{ id: number }[]>(
    `SELECT id FROM cic_news WHERE lower(btrim(alias_en)) = lower(btrim($1)) AND ($2::int IS NULL OR id <> $2) LIMIT 1`,
    [finalEnAlias, sourceId]
  );
  if (isTaken.length > 0) {
    finalEnAlias = `${baseEnAlias}-${Date.now().toString().slice(-4)}`;
  }

  const enSummary = String(translated.summary || input.summary || '').trim();
  const enContent = sanitizeHtmlContent(String(translated.content || input.content || '').trim());
  const enSeoTitle = String(translated.seo_title || enTitle).trim();
  const enSeoKeyword = String(translated.seo_keyword || '').trim();
  const enSeoDescription = String(translated.seo_description || enSummary || input.summary || '').trim();
  const enUrl = `/en/news/${finalEnAlias}`;

  if (sourceId) {
    await sql.unsafe(
      `UPDATE cic_news
       SET title_en = $1,
           alias_en = $2,
           summary_en = $3,
           content_en = $4,
           seo_title_en = $5,
           seo_keyword_en = $6,
           seo_description_en = $7,
           other_languages1 = $8,
           updated_time = now()
       WHERE id = $9`,
      [enTitle, finalEnAlias, enSummary, enContent, enSeoTitle, enSeoKeyword, enSeoDescription, enUrl, sourceId]
    );
    refresh();
  }

  return {
    enId: sourceId ? String(sourceId) : '',
    enTitle,
    enAlias: finalEnAlias,
    enUrl,
    title_en: enTitle,
    alias_en: finalEnAlias,
    summary_en: enSummary,
    content_en: enContent,
    seo_title_en: enSeoTitle,
    seo_keyword_en: enSeoKeyword,
    seo_description_en: enSeoDescription,
  };
}

export async function getNewsContentAction(locale: unknown, id: unknown): Promise<string> {
  await requirePermission('news', 'view');
  const validLocale = newsLocaleSchema.parse(locale);
  const validId = newsIdSchema.parse(id);
  return getCmsNewsContent(validLocale, String(validId));
}

export async function getNewsDetailFieldsAction(id: unknown) {
  await requirePermission('news', 'view');
  const validId = newsIdSchema.parse(id);
  return getCmsNewsDetailFields(String(validId));
}

function formatNewsActionError(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    const first = err.issues[0];
    if (first?.message && first.message !== 'Invalid input') {
      return `${first.path.length ? `[${first.path.join('.')}] ` : ''}${first.message}`;
    }
    return `${fallback} (${first?.path.join('.') || 'dữ liệu không hợp lệ'})`;
  }
  if (err instanceof Error && err.message) {
    const msg = err.message;
    if (/supports at most \d+ (Hot|Home) News/i.test(msg)) {
      return 'Tin nổi bật / Trang chủ chỉ được chọn tối đa 6 bài. Vui lòng gỡ bớt bài cũ trước khi ghim thêm.';
    }
    if (/duplicate key|unique constraint/i.test(msg)) {
      return 'Đường dẫn (alias) đã tồn tại, vui lòng đổi tiêu đề hoặc alias khác.';
    }
    return msg;
  }
  return fallback;
}

export async function saveNewsAction(
  locale: unknown,
  id: unknown,
  payload: unknown
): Promise<{ ok: true; id: string; error?: string } | { ok: false; error: string; id?: string }> {
  try {
    const actor = await requirePermission('news', id ? 'edit' : 'create');
    const result = await saveNews(
      newsLocaleSchema.parse(locale),
      id ? newsIdSchema.parse(id) : null,
      newsInputSchema.parse(payload),
      actor
    );
    refresh();
    return { ok: true, id: result.id };
  } catch (err) {
    console.error('[saveNewsAction Error]:', err);
    return {
      ok: false,
      error: formatNewsActionError(err, 'Không thể lưu hoặc xuất bản bài viết. Vui lòng kiểm tra lại thông tin.'),
    };
  }
}

export async function setNewsPublishedAction(
  locale: unknown,
  ids: unknown,
  published: unknown
): Promise<{ ok: true; error?: string } | { ok: false; error: string }> {
  try {
    const actor = await requirePermission('news', 'edit');
    await setNewsPublished(
      newsLocaleSchema.parse(locale),
      z.array(newsIdSchema).min(1).max(100).parse(ids),
      z.boolean().parse(published),
      actor
    );
    refresh();
    return { ok: true };
  } catch (err) {
    console.error('[setNewsPublishedAction Error]:', err);
    return {
      ok: false,
      error: formatNewsActionError(err, 'Không thể cập nhật trạng thái xuất bản bài viết.'),
    };
  }
}

export async function setNewsPlacementAction(locale: unknown, id: unknown, placement: unknown, enabled: unknown) {
  const actor = await requirePermission('news', 'edit');
  await setNewsPlacement(
    newsLocaleSchema.parse(locale),
    newsIdSchema.parse(id),
    z.enum(['hot', 'home']).parse(placement),
    z.boolean().parse(enabled),
    actor
  );
  refresh();
}

export async function trashNewsAction(locale: unknown, id: unknown) {
  const actor = await requirePermission('news', 'delete');
  await trashNews(newsLocaleSchema.parse(locale), newsIdSchema.parse(id), actor);
  refresh();
}

export async function saveNewsUnifiedOrderAction(payload: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  nonFeaturedChanged?: boolean;
}): Promise<{ ok: true; error?: string } | { ok: false; error: string }> {
  try {
    await requirePermission('news', 'edit');
    const sql = getPostgresClient();
    const pinnedNums = (payload.pinnedIds ?? [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 6);
    const pinnedOrders = pinnedNums.map((_, idx) => idx + 1);
    const pinnedHomeFlags = pinnedNums.map((_, idx) => idx < 6);

    await sql.unsafe(
      `UPDATE cic_news
       SET is_hot = false,
           show_in_homepage = false,
           ordering = CASE WHEN coalesce(ordering, 0) < 50 THEN 50 ELSE ordering END
       WHERE (is_hot = true OR show_in_homepage = true OR (coalesce(ordering, 0) >= 1 AND coalesce(ordering, 0) <= 6))
         AND NOT (id = ANY($1::int[]))`,
      [pinnedNums]
    );

    if (pinnedNums.length > 0) {
      await sql.unsafe(
        `UPDATE cic_news AS n
         SET is_hot = true,
             show_in_homepage = u.home,
             ordering = u.ord
         FROM unnest($1::int[], $2::int[], $3::boolean[]) AS u(id, ord, home)
         WHERE n.id = u.id`,
        [pinnedNums, pinnedOrders, pinnedHomeFlags]
      );
    }

    if (payload.nonFeaturedChanged && Array.isArray(payload.nonFeaturedIds)) {
      const normalNums = payload.nonFeaturedIds
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0 && !pinnedNums.includes(n));
      const normalOrders = normalNums.map((_, idx) => 100 + idx);
      if (normalNums.length > 0) {
        await sql.unsafe(
          `UPDATE cic_news AS n
           SET is_hot = false,
               show_in_homepage = false,
               ordering = u.ord
           FROM unnest($1::int[], $2::int[]) AS u(id, ord)
           WHERE n.id = u.id`,
          [normalNums, normalOrders]
        );
      }
    }

    refresh();
    return { ok: true };
  } catch (err) {
    console.error('[saveNewsUnifiedOrderAction Error]:', err);
    return {
      ok: false,
      error: formatNewsActionError(err, 'Không thể lưu thứ tự bài viết nổi bật.'),
    };
  }
}
