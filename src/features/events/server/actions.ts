'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { requirePermission } from '@/server/auth/guards';
import { z } from 'zod';
import { eventInputSchema } from '../schemas/eventInput';
import { escapeHtml } from '@/lib/email/tokens';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import {
  saveEvent,
  setEventsPublished,
  trashEvent,
} from './repository';
import type { EventLocale } from '../types';
import { translateStructuredContentFields } from '@/features/ai-operator/server/translation-service';
import { getPostgresClient } from '@/server/db/postgres';
import { normalizeEventSlug } from '../domain/slug';
import { createCmsNotification } from '@/server/notifications/service';
import { invalidateHomePageCache } from '@/features/static-pages/server/homeResolver';
import { invalidatePublicEventsCache } from './queries';
import { getCmsEventContentFields, invalidateCmsEventsCache } from './cms-queries';
import { assignUncategorizedMediaToFolder } from '@/features/media/server/autoClassify';

const localeSchema = z.enum(['vi', 'en']);
const idSchema = z.coerce.number().int().positive();
const idsSchema = z.array(idSchema).min(1);

function revalidateEvents() {
  invalidateHomePageCache();
  invalidatePublicEventsCache();
  invalidateCmsEventsCache();
  revalidatePath('/events');
  revalidatePath('/events/[slug]', 'page');
  revalidatePath('/en/events');
  revalidatePath('/en/events/[slug]', 'page');
  revalidatePath('/cms/events');
  revalidatePath('/');
  revalidatePath('/en');
}

export async function getCmsEventContentAction(idRaw: unknown) {
  await requirePermission('events', 'view');
  const id = idSchema.parse(idRaw);
  return getCmsEventContentFields(String(id));
}

export async function saveEventsUnifiedOrderAction(payload: {
  pinnedIds: string[];
  nonFeaturedIds: string[];
  nonFeaturedChanged?: boolean;
}) {
  await requirePermission('events', 'edit');
  const sql = getPostgresClient();
  const pinnedNums = (payload.pinnedIds ?? [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 4);
  const pinnedOrders = pinnedNums.map((_, idx) => idx + 1);

  await sql.unsafe(
    `UPDATE cic_event
     SET is_hot = false,
         show_in_homepage = false,
         ordering = CASE WHEN coalesce(ordering, 0) < 50 THEN 50 ELSE ordering END
     WHERE (is_hot = true OR show_in_homepage = true OR (coalesce(ordering, 0) >= 1 AND coalesce(ordering, 0) <= 4))
       AND NOT (id = ANY($1::int[]))`,
    [pinnedNums]
  );

  if (pinnedNums.length > 0) {
    await sql.unsafe(
      `UPDATE cic_event AS e
       SET is_hot = true,
           show_in_homepage = true,
           ordering = u.ord
       FROM unnest($1::int[], $2::int[]) AS u(id, ord)
       WHERE e.id = u.id`,
      [pinnedNums, pinnedOrders]
    );
  }

  if (payload.nonFeaturedChanged && Array.isArray(payload.nonFeaturedIds)) {
    const normalNums = payload.nonFeaturedIds
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0 && !pinnedNums.includes(n));
    const normalOrders = normalNums.map((_, idx) => 100 + idx);
    if (normalNums.length > 0) {
      await sql.unsafe(
        `UPDATE cic_event AS e
         SET is_hot = false,
             show_in_homepage = false,
             ordering = u.ord
         FROM unnest($1::int[], $2::int[]) AS u(id, ord)
         WHERE e.id = u.id`,
        [normalNums, normalOrders]
      );
    }
  }

  revalidateEvents();
  return { ok: true };
}

export async function saveEventAction(
  localeRaw: unknown,
  idRaw: unknown,
  payloadRaw: unknown
) {
  const locale = localeSchema.parse(localeRaw) as EventLocale;
  const id = idRaw ? idSchema.parse(idRaw) : null;
  const input = eventInputSchema.parse(payloadRaw);

  const actor = await requirePermission('events', id ? 'edit' : 'create');
  const result = await saveEvent(locale, id, input, actor);
  await assignUncategorizedMediaToFolder(
    [input.image, input.content, input.content_en],
    'events',
    locale
  );
  revalidateEvents();
  return result;
}

export async function setEventsPublishedAction(
  localeRaw: unknown,
  idsRaw: unknown,
  publishedRaw: unknown
) {
  const locale = localeSchema.parse(localeRaw) as EventLocale;
  const ids = idsSchema.parse(idsRaw);
  const published = z.boolean().parse(publishedRaw);

  const actor = await requirePermission('events', 'edit');
  await setEventsPublished(locale, ids, published, actor);
  revalidateEvents();
  return { ok: true, count: ids.length };
}

export async function trashEventAction(localeRaw: unknown, idRaw: unknown) {
  const locale = localeSchema.parse(localeRaw) as EventLocale;
  const id = idSchema.parse(idRaw);

  const actor = await requirePermission('events', 'delete');
  const result = await trashEvent(locale, id, actor);
  revalidateEvents();
  return result;
}

export async function trashEventsAction(localeRaw: unknown, idsRaw: unknown) {
  const locale = localeSchema.parse(localeRaw) as EventLocale;
  const ids = idsSchema.parse(idsRaw);

  const actor = await requirePermission('events', 'delete');
  const results = [];
  for (const id of ids) {
    results.push(await trashEvent(locale, id, actor));
  }
  revalidateEvents();
  return { ok: true, count: results.length };
}

export interface TranslateAndCreateEnEventInput {
  sourceEventId?: string | number;
  title: string;
  chuDe?: string;
  place?: string;
  timeEvent: string;
  endTime: string;
  linkDangky?: string;
  summary?: string;
  content: string;
  image?: string;
  tags?: string[];
  productsRelated?: string[];
  newsRelated?: string[];
  eventRelated?: string[];
  ordering?: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeyword?: string;
}

export async function translateAndCreateEnEventAction(input: TranslateAndCreateEnEventInput) {
  const actor = await requirePermission('events', 'create');
  const title = input.title?.trim();
  if (!title) {
    throw new Error('Vui lòng nhập tiêu đề sự kiện trước khi dịch sang tiếng Anh.');
  }
  if (!input.timeEvent || !input.endTime) {
    throw new Error('Vui lòng nhập thời gian bắt đầu và kết thúc sự kiện.');
  }

  const fieldsToTranslate: Record<string, string> = { title };
  if (input.chuDe?.trim()) fieldsToTranslate.chu_de = input.chuDe.trim();
  if (input.place?.trim()) fieldsToTranslate.place = input.place.trim();
  if (input.summary?.trim()) fieldsToTranslate.summary = input.summary.trim();
  if (input.content?.trim()) fieldsToTranslate.content = input.content.trim();
  if (input.seoTitle?.trim()) fieldsToTranslate.seo_title = input.seoTitle.trim();
  if (input.seoDescription?.trim()) fieldsToTranslate.seo_description = input.seoDescription.trim();
  if (input.seoKeyword?.trim()) fieldsToTranslate.seo_keyword = input.seoKeyword.trim();

  const translated = await translateStructuredContentFields({
    fields: fieldsToTranslate,
    targetLang: 'en',
    domainContext: 'an engineering seminar, webinar, or B2B AEC event (BIM, Structural Analysis, Geotechnical, Smart Port, Rail, Digital Twin)',
  });

  const enTitle = String(translated.title || title).trim();
  const baseEnAlias = normalizeEventSlug(enTitle) || normalizeEventSlug(title);
  const sql = getPostgresClient();
  const sourceId =
    input.sourceEventId && Number.isInteger(Number(input.sourceEventId)) && Number(input.sourceEventId) > 0
      ? Number(input.sourceEventId)
      : null;

  let finalEnAlias = baseEnAlias;
  const isTaken = await sql.unsafe<{ id: number }[]>(
    `SELECT id FROM cic_event WHERE lower(btrim(alias_en)) = lower(btrim($1)) AND ($2::int IS NULL OR id <> $2) LIMIT 1`,
    [finalEnAlias, sourceId]
  );
  if (isTaken.length > 0) {
    finalEnAlias = `${baseEnAlias}-${Date.now().toString().slice(-4)}`;
  }

  const enChuDe = String(translated.chu_de || input.chuDe || '').trim();
  const enPlace = String(translated.place || input.place || '').trim();
  const enSummary = String(translated.summary || input.summary || '').trim();
  const enContent = String(translated.content || input.content || '<p>Event information coming soon.</p>').trim();
  const enSeoTitle = String(translated.seo_title || enTitle).trim();
  const enSeoKeyword = String(translated.seo_keyword || '').trim();
  const enSeoDescription = String(translated.seo_description || enSummary || input.summary || '').trim();

  if (sourceId) {
    await sql.unsafe(
      `UPDATE cic_event
       SET title_en = $1,
           alias_en = $2,
           chu_de_en = $3,
           place_en = $4,
           summary_en = $5,
           content_en = $6,
           seo_title_en = $7,
           seo_keyword_en = $8,
           seo_description_en = $9,
           updated_time = now(),
           author_last_id = $10
       WHERE id = $11`,
      [
        enTitle,
        finalEnAlias,
        enChuDe,
        enPlace,
        enSummary,
        enContent,
        enSeoTitle,
        enSeoKeyword,
        enSeoDescription,
        actor.legacyUserId,
        sourceId,
      ]
    );
    revalidateEvents();
  }

  return {
    enId: sourceId ? String(sourceId) : '',
    enTitle,
    enAlias: finalEnAlias,
    isUpdate: Boolean(sourceId),
    title_en: enTitle,
    alias_en: finalEnAlias,
    chu_de_en: enChuDe,
    place_en: enPlace,
    summary_en: enSummary,
    content_en: enContent,
    seo_title_en: enSeoTitle,
    seo_keyword_en: enSeoKeyword,
    seo_description_en: enSeoDescription,
  };
}

const eventRegistrationInputSchema = z.object({
  eventId: z.union([z.string(), z.number()]),
  eventTitle: z.string().min(1),
  eventTime: z.string().optional(),
  eventLocation: z.string().optional(),
  fullName: z.string().trim().min(1, 'Họ tên không được để trống'),
  company: z.string().trim().optional(),
  position: z.string().trim().optional(),
  email: z.string().trim().email('Email không đúng định dạng'),
  phone: z.string().trim().min(9, 'Số điện thoại không hợp lệ'),
  attendeesCount: z.coerce.number().int().min(1).default(1),
  note: z.string().optional(),
  consent: z.boolean().default(true),
});

export type EventRegistrationPayload = z.infer<typeof eventRegistrationInputSchema>;

export async function registerEventAction(payload: unknown) {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const rateLimit = checkRateLimit(`event-reg:${ip}`, { maxRequests: 10, windowSeconds: 60 });
  if (!rateLimit.success) {
    throw new Error('Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.');
  }

  const input = eventRegistrationInputSchema.parse(payload);
  const now = new Date().toISOString();
  const { getPostgresClient } = await import('@/server/db/postgres');

  const detailsNote = [
    input.company ? `Đơn vị: ${input.company}` : null,
    input.position ? `Chức vụ: ${input.position}` : null,
    `Số lượng tham dự: ${input.attendeesCount} người`,
    input.note ? `Ghi chú: ${input.note}` : null,
  ].filter(Boolean).join('\n');

  const sql = getPostgresClient();
  let data: { id: number; created_time: string };
  try {
    const partsPayload = JSON.stringify({
      sourceType: 'event_registration',
      eventId: String(input.eventId),
      eventTitle: input.eventTitle,
      company: input.company,
      position: input.position,
      attendeesCount: input.attendeesCount,
    });
    const [row] = await sql`
      INSERT INTO cic_contact (
        email, fullname, telephone, subject, message, parts_email, edited_time, created_time, published
      ) VALUES (
        ${input.email}, ${input.fullName}, ${input.phone}, ${`Đăng ký tham dự sự kiện: ${input.eventTitle}`}, ${detailsNote}, ${partsPayload}, ${now}, ${now}, false
      )
      RETURNING id, created_time
    `;
    data = row as { id: number; created_time: string };
  } catch (error) {
    console.error('[registerEventAction] Error inserting contact:', error);
    throw new Error('Không thể ghi nhận đăng ký sự kiện.');
  }

  // Create Customer Request State
  try {
    const [state] = await sql`
      INSERT INTO cic_customer_request_states (
        workspace, source_type, source_id, status, priority, tags, created_at, updated_at
      ) VALUES (
        'vi', 'contact', ${data.id}, 'new', 'high', '{event_registration}', now(), now()
      )
      ON CONFLICT (workspace, source_type, source_id) DO NOTHING
      RETURNING id
    `;
    if (state?.id) {
      await sql`
        INSERT INTO cic_customer_request_events (
          request_state_id, event_type, old_value, new_value, actor_id, created_at
        ) VALUES (
          ${state.id}, 'created', NULL, ${sql.json({
            source: 'event_registration',
            eventId: String(input.eventId),
            eventTitle: input.eventTitle,
            attendeesCount: input.attendeesCount,
          })}, NULL, now()
        )
      `;
    }
  } catch (err) {
    console.error('[registerEventAction] Error initializing customer request state:', err);
  }

  // Trigger CMS Notification
  await createCmsNotification({
    title: `Đăng ký sự kiện: ${input.fullName || 'Khách hàng'}`,
    description: `${input.eventTitle} (${input.attendeesCount} người) - SĐT: ${input.phone || ''} - Email: ${input.email}`,
    type: 'registration',
    targetModule: 'customer-requests',
    targetAction: 'view',
    linkUrl: `/cms/customer-requests/detail/contact:${data.id}`,
    metadata: {
      eventId: input.eventId,
      eventTitle: input.eventTitle,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      company: input.company,
      attendeesCount: input.attendeesCount,
    },
  });

  // Send Emails
  try {
    const { getResolvedAdminNotificationEmail, sendEmail: sendEventMail } = await import('@/lib/email/transporter');
    const adminEmail = await getResolvedAdminNotificationEmail();
    const safeTitle = escapeHtml(input.eventTitle);
    const safeFullName = escapeHtml(input.fullName);
    const safeCompany = escapeHtml(input.company || 'Chưa cung cấp');
    const safePosition = escapeHtml(input.position || 'Chưa cung cấp');
    const safeEmail = escapeHtml(input.email);
    const safePhone = escapeHtml(input.phone);
    const safeNote = escapeHtml(input.note || 'Không có ghi chú');
    const safeTime = input.eventTime ? escapeHtml(input.eventTime) : '';
    const safeLocation = input.eventLocation ? escapeHtml(input.eventLocation) : '';

    // 1. Admin notification
    await sendEventMail({
      to: adminEmail,
      subject: `[Sự kiện] Đăng ký mới: ${safeFullName} tham dự "${safeTitle}"`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3 style="color: #ea580c; margin-top: 0;">Thông báo: Đăng ký tham dự sự kiện mới</h3>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; width: 150px;"><strong>Sự kiện:</strong></td><td style="padding: 8px 0; color: #1e293b;"><strong>${safeTitle}</strong></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Họ và tên:</strong></td><td style="padding: 8px 0; color: #1e293b;"><strong>${safeFullName}</strong></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Công ty/Đơn vị:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safeCompany}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Chức vụ:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safePosition}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Email:</strong></td><td style="padding: 8px 0; color: #1e293b;"><a href="mailto:${safeEmail}">${safeEmail}</a></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Số điện thoại:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safePhone}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Số vé đăng ký:</strong></td><td style="padding: 8px 0; color: #1e293b;">${input.attendeesCount} người</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b; vertical-align: top;"><strong>Ghi chú:</strong></td><td style="padding: 8px 0; color: #1e293b; white-space: pre-wrap;">${safeNote}</td></tr>
          </table>
          <p style="font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; margin: 0;">Đã lưu vào danh sách Yêu cầu khách hàng CMS.</p>
        </div>
      `,
      metadata: {
        sourceModule: 'event_registration',
        sourceEntityType: 'event',
        sourceEntityId: String(input.eventId),
        audience: 'internal',
        workspace: 'vi',
        extra: { contactId: String(data.id), eventTitle: input.eventTitle },
      },
    });

    // 2. Customer Confirmation Email
    if (input.email) {
      await sendEventMail({
        to: input.email,
        subject: `[CIC Technology] Xác nhận đăng ký tham dự sự kiện "${safeTitle}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
            <h2 style="color: #ea580c; margin-top: 0; font-size: 20px;">CIC Technology & Consultancy</h2>
            <p>Kính gửi <strong>${safeFullName}</strong>,</p>
            <p>Cảm ơn Quý khách đã quan tâm và đăng ký tham gia sự kiện do <strong>CIC Technology</strong> tổ chức.</p>
            <div style="background: #fff7ed; border-left: 4px solid #ea580c; padding: 16px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0 0 6px 0; font-size: 15px; color: #9a3412;"><strong>SỰ KIỆN: ${safeTitle}</strong></p>
              ${safeTime ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Thời gian:</strong> ${safeTime}</p>` : ''}
              ${safeLocation ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Địa điểm:</strong> ${safeLocation}</p>` : ''}
              <p style="margin: 0; font-size: 14px; color: #431407;"><strong>Số người tham dự:</strong> ${input.attendeesCount} người</p>
            </div>
            <p style="font-size: 14px; color: #334155; line-height: 1.6;">Ban tổ chức sẽ liên hệ lại với Quý khách trước ngày diễn ra sự kiện để gửi thông tin tham dự chi tiết hoặc liên kết phòng họp trực tuyến.</p>
            <p style="font-size: 14px; color: #334155; line-height: 1.6;">Nếu Quý khách có bất kỳ câu hỏi nào, vui lòng liên hệ hotline: <strong>024 3974 1373 - 0866 059 659</strong> hoặc gửi thư về <a href="mailto:info@cic.com.vn">info@cic.com.vn</a>.</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="font-size: 13px; color: #64748b; margin: 0;">Trân trọng,<br/><strong>Ban Tổ chức Sự kiện CIC Technology</strong></p>
          </div>
        `,
        metadata: {
          sourceModule: 'event_registration',
          sourceEntityType: 'event',
          sourceEntityId: String(input.eventId),
          audience: 'customer',
          workspace: 'vi',
          extra: { contactId: String(data.id), eventTitle: input.eventTitle },
        },
      });
    }
  } catch (emailErr) {
    console.error('[registerEventAction] Error sending confirmation email:', emailErr);
  }

  return {
    requestId: `event:${data.id}`,
    eventId: String(input.eventId),
    eventTitle: input.eventTitle,
    fullName: input.fullName,
    company: input.company || '',
    position: input.position || '',
    email: input.email,
    phone: input.phone,
    attendeesCount: input.attendeesCount,
    note: input.note || '',
    consent: input.consent,
    registeredAt: now,
  };
}

