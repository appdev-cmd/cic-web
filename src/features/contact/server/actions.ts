'use server';

import { headers } from 'next/headers';
import { contactInputSchema } from '../schemas/contactInput';
import { getDatabaseClient } from '@/server/db/foundation';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { getPostgresClient } from '@/server/db/postgres';
import { customerInteractionInputSchema } from '../schemas/customerInteractionInput';
import { getResolvedAdminNotificationEmail, sendEmail } from '@/lib/email/transporter';
import { escapeHtml } from '@/lib/email/tokens';
import { checkRateLimit, getClientIp } from '@/server/auth/rate-limit';
import { createCmsNotification } from '@/server/notifications/service';
import { issueThankYouCookie, type ThankYouLeadType } from '@/server/forms/thankYouGate';
import { SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';

interface ContactStateNotificationInput {
  contactId: number;
  eventPayload: Record<string, unknown>;
  notificationTitle: string;
  notificationDescription: string;
  notificationType: 'contact' | 'quote';
  notificationMetadata: Record<string, unknown>;
}

/**
 * Initializes the operational request state in Postgres and dispatches a CMS notification
 * for newly submitted public contact or consultation requests.
 */
async function initializeContactRequestAndNotify({
  contactId,
  eventPayload,
  notificationTitle,
  notificationDescription,
  notificationType,
  notificationMetadata,
}: ContactStateNotificationInput) {
  const sql = getPostgresClient();
  try {
    const [state] = await sql`
      INSERT INTO cic_customer_request_states (
        workspace, source_type, source_id, status, priority, tags, created_at, updated_at
      ) VALUES (
        'vi', 'contact', ${contactId}, 'new', 'medium', '{}', now(), now()
      )
      ON CONFLICT (workspace, source_type, source_id)
      DO UPDATE SET
        status = EXCLUDED.status,
        priority = EXCLUDED.priority,
        tags = EXCLUDED.tags,
        updated_at = now()
      RETURNING id
    `;
    if (state?.id) {
      await sql`
        INSERT INTO cic_customer_request_events (
          request_state_id, event_type, old_value, new_value, actor_id, created_at
        ) VALUES (
          ${state.id}, 'created', NULL, ${sql.json(eventPayload as never)}, NULL, now()
        )
      `;
    }
  } catch (err) {
    console.error('[initializeContactRequestAndNotify] Error initializing customer request state:', err);
  }

  await createCmsNotification({
    title: notificationTitle,
    description: notificationDescription,
    type: notificationType,
    targetModule: 'customer-requests',
    targetAction: 'view',
    linkUrl: `/cms/customer-requests/detail/contact:${contactId}`,
    metadata: notificationMetadata,
  });
}


export async function submitContactAction(payload: unknown) {
  let headersList: Headers;
  try {
    headersList = await headers();
  } catch {
    headersList = new Headers();
  }
  const ip = getClientIp(headersList);
  const rateLimit = checkRateLimit(`contact:${ip}`, { maxRequests: 10, windowSeconds: 60 });
  if (!rateLimit.success) {
    throw new Error('Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.');
  }

  const input = contactInputSchema.parse(payload);
  if (input._hp && input._hp.trim().length > 0) {
    return { ok: true };
  }
  const { _hp, formId, formName, locale: inputLocale, ...contactData } = input;
  const referer = headersList.get('referer') || '';
  const payloadLocale: 'vi' | 'en' =
    inputLocale === 'en' ? 'en' : referer.includes('/en') ? 'en' : 'vi';
  const now = new Date().toISOString();
  const sql = getPostgresClient();
  let data: { id: number; created_time: string };
  try {
    const [row] = await sql`
      INSERT INTO cic_contact (
        email, fullname, telephone, subject, message, locale, edited_time, created_time, published
      ) VALUES (
        ${contactData.email}, ${contactData.fullname ?? null}, ${contactData.telephone ?? null}, ${contactData.subject ?? null}, ${contactData.message ?? null}, ${payloadLocale}, ${now}, ${now}, false
      )
      RETURNING id, created_time
    `;
    data = row as { id: number; created_time: string };
  } catch (dbErr) {
    console.error('[submitContactAction DB error]:', dbErr);
    throw new Error('Unable to submit contact request.');
  }

  await initializeContactRequestAndNotify({
    contactId: data.id,
    eventPayload: { source: 'contact_form', formCode: 'form_lienhe', subject: input.subject || 'Liên hệ mới' },
    notificationTitle: `Liên hệ mới: ${input.fullname || 'Khách hàng'}`,
    notificationDescription: `${input.subject || input.message || 'Liên hệ từ website'} (SĐT: ${input.telephone || 'Chưa cung cấp'})`,
    notificationType: 'contact',
    notificationMetadata: {
      contactId: data.id,
      name: input.fullname,
      email: input.email,
      telephone: input.telephone,
      subject: input.subject,
    },
  });

  // Send automatic email notifications
  try {
    const adminEmail = await getResolvedAdminNotificationEmail();
    const customerName = escapeHtml(input.fullname || 'Khách hàng');
    const contactSubject = escapeHtml(input.subject || 'Yêu cầu liên hệ mới');
    const safeEmail = escapeHtml(input.email);
    const safeTelephone = escapeHtml(input.telephone || 'Chưa cung cấp');
    const safeMessage = escapeHtml(input.message || 'Không có nội dung tin nhắn');

    // 1. Send notification to admin
    await sendEmail({
      to: adminEmail,
      subject: `[CIC Web] Liên hệ mới: ${customerName} - ${contactSubject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3 style="color: #ea580c; margin-top: 0;">Thông báo: Yêu cầu liên hệ mới từ Website</h3>
          <p>Hệ thống vừa tiếp nhận một yêu cầu liên hệ mới từ khách hàng qua form liên hệ hệ thống:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; width: 140px;"><strong>Họ và tên:</strong></td><td style="padding: 8px 0; color: #1e293b;"><strong>${customerName}</strong></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Email:</strong></td><td style="padding: 8px 0; color: #1e293b;"><a href="mailto:${safeEmail}">${safeEmail}</a></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Số điện thoại:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safeTelephone}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Tiêu đề:</strong></td><td style="padding: 8px 0; color: #1e293b;">${contactSubject}</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b; vertical-align: top;"><strong>Nội dung:</strong></td><td style="padding: 8px 0; color: #1e293b; white-space: pre-wrap;">${safeMessage}</td></tr>
          </table>
          <p style="font-size: 13px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 12px;">Yêu cầu này đã được đồng bộ vào hệ thống quản lý CMS Yêu cầu khách hàng.</p>
        </div>
      `,
      metadata: {
        sourceModule: 'contact',
        sourceEntityType: 'contact',
        sourceEntityId: String(data.id),
        audience: 'internal',
        workspace: payloadLocale,
        extra: { formId: formId || 'system-contact-request' },
      },
    });

    // 2. Send confirmation to customer
    if (input.email) {
      await sendEmail({
        to: input.email,
        subject: `[CIC Technology] Xác nhận tiếp nhận thông tin liên hệ của Quý khách`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
            <h3 style="color: #ea580c; margin-top: 0;">CIC Technology & Consultancy</h3>
            <p>Kính gửi <strong>${customerName}</strong>,</p>
            <p>Cảm ơn Quý khách đã gửi thông tin liên hệ tới <strong>Công ty Cổ phần Công nghệ và Tư vấn CIC</strong>.</p>
            <p>Chúng tôi đã tiếp nhận yêu cầu với nội dung: <em>"${contactSubject}"</em>. Bộ phận chuyên trách của CIC sẽ liên hệ lại với Quý khách trong thời gian sớm nhất.</p>
            <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
              <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Hotline hỗ trợ:</strong> 024 3974 1373 - 0866 059 659</p>
              <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> info@cic.com.vn | <strong>Website:</strong> https://www.cic.com.vn</p>
            </div>
            <p style="font-size: 13px; color: #64748b;">Trân trọng cảm ơn,<br/><strong>Đội ngũ Chăm sóc Khách hàng CIC Technology</strong></p>
          </div>
        `,
        metadata: {
          sourceModule: 'contact',
          sourceEntityType: 'contact',
          sourceEntityId: String(data.id),
          audience: 'customer',
          workspace: payloadLocale,
          extra: { formId: formId || 'system-contact-request' },
        },
      });
    }
  } catch (emailErr) {
    console.error('[submitContactAction] Error sending notification email:', emailErr);
  }

  await issueThankYouCookie({
    requestId: `contact:${data.id}`,
    referenceCode: `YC-${data.id}`,
    formId: formId || 'contact_form',
    formName:
      formName ||
      input.subject ||
      (payloadLocale === 'en' ? 'Contact Request' : 'Yêu cầu liên hệ'),
    leadType: formId?.includes('news') ? 'consultation' : 'contact',
    locale: payloadLocale,
  });

  return { ok: true, requestId: String(data.id) };
}

export async function submitCustomerInteractionAction(payload: unknown) {
  let headersList: Headers;
  try {
    headersList = await headers();
  } catch {
    headersList = new Headers();
  }
  const ip = getClientIp(headersList);
  const rateLimit = checkRateLimit(`interaction:${ip}`, { maxRequests: 10, windowSeconds: 60 });
  if (!rateLimit.success) {
    throw new Error('Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.');
  }

  const input = customerInteractionInputSchema.parse(payload);
  const values = input.values;

  // Honeypot check - silently discard bot submission
  if (values && typeof values._hp === 'string' && values._hp.trim().length > 0) {
    return { ok: true, requestId: `hp-${Date.now()}` };
  }

  const now = new Date().toISOString();
  let client;
  try {
    client = createSupabaseAdminClient();
  } catch {
    client = await getDatabaseClient();
  }

  const email = typeof values.email === 'string' ? values.email.trim() : '';

  const fullname =
    typeof values.fullName === 'string' && values.fullName.trim()
      ? values.fullName.trim()
      : typeof values.fullname === 'string' && values.fullname.trim()
      ? values.fullname.trim()
      : typeof values.name === 'string' && values.name.trim()
      ? values.name.trim()
      : null;

  const telephone =
    typeof values.phone === 'string' && values.phone.trim()
      ? values.phone.trim()
      : typeof values.phoneNumber === 'string' && values.phoneNumber.trim()
      ? values.phoneNumber.trim()
      : typeof values.telephone === 'string' && values.telephone.trim()
      ? values.telephone.trim()
      : null;

  const subject =
    typeof values.subject === 'string' && values.subject.trim()
      ? values.subject.trim()
      : input.formName || 'Yêu cầu liên hệ';

  const message =
    typeof values.message === 'string' && values.message.trim()
      ? values.message.trim()
      : typeof values.note === 'string' && values.note.trim()
      ? values.note.trim()
      : typeof values.notes === 'string' && values.notes.trim()
      ? values.notes.trim()
      : null;

  const sql = getPostgresClient();
  const interactionLocale =
    input.source?.pageUrl?.startsWith('/en') || input.source?.pageUrl?.includes('/en/') ? 'en' : 'vi';
  let data: { id: number; created_time: string };
  try {
    const [row] = await sql`
      INSERT INTO cic_contact (
        email, fullname, telephone, subject, message, parts_email, locale, edited_time, created_time, published
      ) VALUES (
        ${email}, ${fullname}, ${telephone}, ${subject}, ${message}, ${JSON.stringify({ formId: input.formId, source: input.source, values })}, ${interactionLocale}, ${now}, ${now}, false
      )
      RETURNING id, created_time
    `;
    data = row as { id: number; created_time: string };
  } catch (dbErr: any) {
    console.error('[submitCustomerInteractionAction DB error]:', dbErr);
    throw new Error('Unable to submit customer request: ' + (dbErr?.message || 'db error'));
  }

  const isQuoteRequest =
    input.source?.ctaName?.toLowerCase().includes('báo giá') ||
    input.source?.pageTitle?.toLowerCase().includes('báo giá') ||
    input.formName?.toLowerCase().includes('báo giá') ||
    Boolean(subject?.toLowerCase().includes('báo giá'));

  await initializeContactRequestAndNotify({
    contactId: data.id,
    eventPayload: { formId: input.formId, source: input.source, subject },
    notificationTitle: `${isQuoteRequest ? 'Yêu cầu báo giá mới' : 'Yêu cầu tư vấn mới'}: ${fullname || 'Khách hàng'}`,
    notificationDescription: `${subject || message || 'Yêu cầu từ website'} (SĐT: ${telephone || 'Chưa cung cấp'})`,
    notificationType: isQuoteRequest ? 'quote' : 'contact',
    notificationMetadata: {
      contactId: data.id,
      name: fullname,
      email,
      telephone,
      formName: input.formName,
      source: input.source,
      subject,
    },
  });

  // Send automatic email notifications for customer interaction
  try {
    const adminEmail = await getResolvedAdminNotificationEmail();
    const customerName = escapeHtml(fullname || 'Khách hàng');
    const formTitle = escapeHtml(input.formName || 'Đăng ký tư vấn');
    const safeEmail = escapeHtml(email || 'Chưa cung cấp');
    const safeTelephone = escapeHtml(telephone || 'Chưa cung cấp');
    const safeSource = escapeHtml(input.source || 'Trang web');
    const safeMessage = escapeHtml(message || 'Không có ghi chú thêm');

    // 1. Send notification to admin
    await sendEmail({
      to: adminEmail,
      subject: `[CIC Web] ${formTitle}: ${customerName} (${safeEmail || safeTelephone || 'N/A'})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3 style="color: #ea580c; margin-top: 0;">Thông báo: ${formTitle} mới từ Website</h3>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; width: 140px;"><strong>Biểu mẫu:</strong></td><td style="padding: 8px 0; color: #1e293b;"><strong>${formTitle}</strong></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Khách hàng:</strong></td><td style="padding: 8px 0; color: #1e293b;"><strong>${customerName}</strong></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Email:</strong></td><td style="padding: 8px 0; color: #1e293b;"><a href="mailto:${safeEmail}">${safeEmail}</a></td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Số điện thoại:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safeTelephone}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;"><strong>Nguồn phát sinh:</strong></td><td style="padding: 8px 0; color: #1e293b;">${safeSource}</td></tr>
            <tr><td style="padding: 8px 0; color: #64748b; vertical-align: top;"><strong>Nội dung / Ghi chú:</strong></td><td style="padding: 8px 0; color: #1e293b; white-space: pre-wrap;">${safeMessage}</td></tr>
          </table>
          <p style="font-size: 13px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 12px;">Đã tự động lưu vào hệ thống Yêu cầu khách hàng (Customer Requests).</p>
        </div>
      `,
      metadata: {
        sourceModule: 'customer_interaction',
        sourceEntityType: 'contact',
        sourceEntityId: String(data.id),
        audience: 'internal',
        workspace: interactionLocale,
        extra: { formId: input.formId, formName: input.formName, pageUrl: input.source?.pageUrl },
      },
    });

    // 2. Send confirmation to customer if email is present
    if (email && email.includes('@')) {
      await sendEmail({
        to: email,
        subject: `[CIC Technology] Xác nhận tiếp nhận: ${formTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
            <h3 style="color: #ea580c; margin-top: 0;">CIC Technology & Consultancy</h3>
            <p>Kính gửi <strong>${customerName}</strong>,</p>
            <p>Cảm ơn Quý khách đã gửi yêu cầu <strong>${formTitle}</strong> tại website <strong>CIC Technology</strong>.</p>
            <p>Chúng tôi đã tiếp nhận thông tin và chuyên viên phụ trách sẽ liên hệ tư vấn trong thời gian sớm nhất.</p>
            <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
              <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Hotline hỗ trợ:</strong> 024 3974 1373 - 0866 059 659</p>
              <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> info@cic.com.vn | <strong>Website:</strong> https://www.cic.com.vn</p>
            </div>
            <p style="font-size: 13px; color: #64748b;">Trân trọng cảm ơn,<br/><strong>Đội ngũ Kỹ thuật & Tư vấn CIC Technology</strong></p>
          </div>
        `,
        metadata: {
          sourceModule: 'customer_interaction',
          sourceEntityType: 'contact',
          sourceEntityId: String(data.id),
          audience: 'customer',
          workspace: interactionLocale,
          extra: { formId: input.formId, formName: input.formName, pageUrl: input.source?.pageUrl },
        },
      });
    }
  } catch (emailErr) {
    console.error('[submitCustomerInteractionAction] Error sending notification email:', emailErr);
  }

  const isNewsletter =
    input.formId === SYSTEM_FORM_IDS.newsletterSubscription ||
    input.formId === 'newsletter_subscription';

  if (!isNewsletter) {
    const inferredLeadType: ThankYouLeadType =
      input.formId === SYSTEM_FORM_IDS.productTrial ||
      input.formId === 'product-download' ||
      values.requestType === 'download'
        ? 'download'
        : isQuoteRequest ||
          input.formId === SYSTEM_FORM_IDS.productQuote ||
          input.formId === SYSTEM_FORM_IDS.productBuy ||
          input.formId === 'product-contact'
        ? 'quote'
        : input.formId === SYSTEM_FORM_IDS.contactRequest ||
          input.formId === 'contact_request' ||
          input.formId === 'system-contact-request'
        ? 'contact'
        : 'consultation';

    const productId =
      values.productId !== undefined && values.productId !== null && String(values.productId).trim()
        ? String(values.productId).trim()
        : undefined;
    const productName =
      typeof values.productName === 'string' && values.productName.trim()
        ? values.productName.trim()
        : undefined;
    const customMessage =
      inferredLeadType === 'download'
        ? interactionLocale === 'en'
          ? 'Download request recorded. CIC will review and send the appropriate installer package to your email.'
          : 'Đã ghi nhận yêu cầu tải phần mềm. CIC sẽ kiểm tra và gửi bộ cài phù hợp tới bạn trong thời gian sớm nhất.'
        : undefined;

    await issueThankYouCookie({
      requestId: `contact:${data.id}`,
      referenceCode: `YC-${data.id}`,
      formId: input.formId,
      formName: input.formName,
      leadType: inferredLeadType,
      locale: interactionLocale,
      productId,
      productName,
      customMessage,
    });
  }

  return { requestId: String(data.id), submittedAt: String(data.created_time) };
}
