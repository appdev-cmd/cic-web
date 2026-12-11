import 'server-only';

import { escapeHtml } from './tokens';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';

export type EmailLocale = 'vi' | 'en';

export interface EmailContactFooter {
  hotline: string;
  email: string;
  website: string;
}

/** Converts client interaction `source` metadata into a clean human-readable string for admin emails. */
export function formatInteractionSource(source: unknown): string {
  if (typeof source === 'string') {
    return source.trim() || 'Trang web';
  }
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return 'Trang web';
  }

  const record = source as Record<string, unknown>;
  const pick = (key: string) =>
    typeof record[key] === 'string' ? record[key].trim() : '';

  const ctaName = pick('ctaName');
  const pageUrl = pick('pageUrl');
  const pageTitle = pick('pageTitle');
  const pageType = pick('pageType');
  const pageId = pick('pageId');
  const placementKey = pick('placementKey');

  const parts: string[] = [];
  if (ctaName) parts.push(ctaName);
  if (pageUrl) {
    parts.push(pageUrl);
  } else if (pageTitle) {
    parts.push(pageTitle);
  } else if (pageType || pageId) {
    parts.push([pageType, pageId].filter(Boolean).join(':'));
  }
  if (!parts.length && placementKey) {
    parts.push(placementKey);
  }

  return parts.join(' · ') || 'Trang web';
}

/** Resolves live hotline, contact email, and website from `cic_config` (`PublicSystemSettings`). */
export async function resolveEmailContactFooter(
  locale: EmailLocale
): Promise<EmailContactFooter> {
  try {
    const settings = await getPublicSystemSettings(locale);
    const values = settings?.values;
    const hotline = values?.tel?.trim() || '024 3976 1381';
    const email =
      values?.public_email?.trim() || values?.admin_email?.trim() || 'info@cic.com.vn';
    const rawDomain = values?.domain?.trim() || 'https://www.cic.com.vn';
    const website = rawDomain.startsWith('http') ? rawDomain : `https://${rawDomain}`;
    return { hotline, email, website };
  } catch {
    return {
      hotline: '024 3976 1381',
      email: 'info@cic.com.vn',
      website: 'https://www.cic.com.vn',
    };
  }
}

export function buildContactCustomerEmail(params: {
  locale: EmailLocale;
  customerName: string;
  contactSubject: string;
  footer: EmailContactFooter;
}): { subject: string; html: string } {
  const safeName = escapeHtml(params.customerName);
  const safeSubject = escapeHtml(params.contactSubject);
  const safeHotline = escapeHtml(params.footer.hotline);
  const safeEmail = escapeHtml(params.footer.email);
  const safeWebsite = escapeHtml(params.footer.website);

  if (params.locale === 'en') {
    return {
      subject: '[CIC Technology] Confirmation of Your Contact Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3 style="color: #ea580c; margin-top: 0;">CIC Technology &amp; Consultancy</h3>
          <p>Dear <strong>${safeName}</strong>,</p>
          <p>Thank you for contacting <strong>CIC Technology and Consultancy Joint Stock Company</strong>.</p>
          <p>We have received your inquiry regarding: <em>&ldquo;${safeSubject}&rdquo;</em>. Our specialists will review and get back to you shortly.</p>
          <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
            <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Support Hotline:</strong> ${safeHotline}</p>
            <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> ${safeEmail} | <strong>Website:</strong> ${safeWebsite}</p>
          </div>
          <p style="font-size: 13px; color: #64748b;">Best regards,<br/><strong>CIC Technology Customer Support Team</strong></p>
        </div>
      `,
    };
  }

  return {
    subject: '[CIC Technology] Xác nhận tiếp nhận thông tin liên hệ của Quý khách',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h3 style="color: #ea580c; margin-top: 0;">CIC Technology &amp; Consultancy</h3>
        <p>Kính gửi <strong>${safeName}</strong>,</p>
        <p>Cảm ơn Quý khách đã gửi thông tin liên hệ tới <strong>Công ty Cổ phần Công nghệ và Tư vấn CIC</strong>.</p>
        <p>Chúng tôi đã tiếp nhận yêu cầu với nội dung: <em>&ldquo;${safeSubject}&rdquo;</em>. Bộ phận chuyên trách của CIC sẽ liên hệ lại với Quý khách trong thời gian sớm nhất.</p>
        <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
          <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Hotline hỗ trợ:</strong> ${safeHotline}</p>
          <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> ${safeEmail} | <strong>Website:</strong> ${safeWebsite}</p>
        </div>
        <p style="font-size: 13px; color: #64748b;">Trân trọng cảm ơn,<br/><strong>Đội ngũ Chăm sóc Khách hàng CIC Technology</strong></p>
      </div>
    `,
  };
}

export function buildInteractionCustomerEmail(params: {
  locale: EmailLocale;
  customerName: string;
  formTitle: string;
  footer: EmailContactFooter;
}): { subject: string; html: string } {
  const safeName = escapeHtml(params.customerName);
  const safeFormTitle = escapeHtml(params.formTitle);
  const safeHotline = escapeHtml(params.footer.hotline);
  const safeEmail = escapeHtml(params.footer.email);
  const safeWebsite = escapeHtml(params.footer.website);

  if (params.locale === 'en') {
    return {
      subject: `[CIC Technology] Request Received: ${params.formTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3 style="color: #ea580c; margin-top: 0;">CIC Technology &amp; Consultancy</h3>
          <p>Dear <strong>${safeName}</strong>,</p>
          <p>Thank you for submitting your <strong>${safeFormTitle}</strong> request on the <strong>CIC Technology</strong> website.</p>
          <p>Your information has been recorded and our technical &amp; consulting team will reach out to you soon.</p>
          <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
            <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Support Hotline:</strong> ${safeHotline}</p>
            <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> ${safeEmail} | <strong>Website:</strong> ${safeWebsite}</p>
          </div>
          <p style="font-size: 13px; color: #64748b;">Best regards,<br/><strong>CIC Technology Consulting &amp; Engineering Team</strong></p>
        </div>
      `,
    };
  }

  return {
    subject: `[CIC Technology] Xác nhận tiếp nhận: ${params.formTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h3 style="color: #ea580c; margin-top: 0;">CIC Technology &amp; Consultancy</h3>
        <p>Kính gửi <strong>${safeName}</strong>,</p>
        <p>Cảm ơn Quý khách đã gửi yêu cầu <strong>${safeFormTitle}</strong> tại website <strong>CIC Technology</strong>.</p>
        <p>Chúng tôi đã tiếp nhận thông tin và chuyên viên phụ trách sẽ liên hệ tư vấn trong thời gian sớm nhất.</p>
        <div style="background-color: #f8fafc; padding: 12px 16px; border-left: 4px solid #ea580c; margin: 16px 0;">
          <p style="margin: 0; font-size: 14px; color: #475569;"><strong>Hotline hỗ trợ:</strong> ${safeHotline}</p>
          <p style="margin: 4px 0 0; font-size: 14px; color: #475569;"><strong>Email:</strong> ${safeEmail} | <strong>Website:</strong> ${safeWebsite}</p>
        </div>
        <p style="font-size: 13px; color: #64748b;">Trân trọng cảm ơn,<br/><strong>Đội ngũ Kỹ thuật &amp; Tư vấn CIC Technology</strong></p>
      </div>
    `,
  };
}

export function buildEventCustomerEmail(params: {
  locale: EmailLocale;
  fullName: string;
  eventTitle: string;
  eventTime?: string;
  eventLocation?: string;
  attendeesCount: number;
  footer: EmailContactFooter;
}): { subject: string; html: string } {
  const safeName = escapeHtml(params.fullName);
  const safeTitle = escapeHtml(params.eventTitle);
  const safeTime = params.eventTime ? escapeHtml(params.eventTime) : '';
  const safeLocation = params.eventLocation ? escapeHtml(params.eventLocation) : '';
  const safeHotline = escapeHtml(params.footer.hotline);
  const safeEmail = escapeHtml(params.footer.email);

  if (params.locale === 'en') {
    return {
      subject: `[CIC Technology] Event Registration Confirmed: "${params.eventTitle}"`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
          <h2 style="color: #ea580c; margin-top: 0; font-size: 20px;">CIC Technology &amp; Consultancy</h2>
          <p>Dear <strong>${safeName}</strong>,</p>
          <p>Thank you for registering for the event organized by <strong>CIC Technology</strong>.</p>
          <div style="background: #fff7ed; border-left: 4px solid #ea580c; padding: 16px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0 0 6px 0; font-size: 15px; color: #9a3412;"><strong>EVENT: ${safeTitle}</strong></p>
            ${safeTime ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Schedule:</strong> ${safeTime}</p>` : ''}
            ${safeLocation ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Venue:</strong> ${safeLocation}</p>` : ''}
            <p style="margin: 0; font-size: 14px; color: #431407;"><strong>Attendees:</strong> ${params.attendeesCount}</p>
          </div>
          <p style="font-size: 14px; color: #334155; line-height: 1.6;">Our organizers will reach out prior to the event with detailed participation instructions or the online meeting link.</p>
          <p style="font-size: 14px; color: #334155; line-height: 1.6;">For any questions, please contact hotline: <strong>${safeHotline}</strong> or email <a href="mailto:${safeEmail}">${safeEmail}</a>.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 13px; color: #64748b; margin: 0;">Best regards,<br/><strong>CIC Technology Event Organizing Committee</strong></p>
        </div>
      `,
    };
  }

  return {
    subject: `[CIC Technology] Xác nhận đăng ký tham dự sự kiện "${params.eventTitle}"`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <h2 style="color: #ea580c; margin-top: 0; font-size: 20px;">CIC Technology &amp; Consultancy</h2>
        <p>Kính gửi <strong>${safeName}</strong>,</p>
        <p>Cảm ơn Quý khách đã quan tâm và đăng ký tham gia sự kiện do <strong>CIC Technology</strong> tổ chức.</p>
        <div style="background: #fff7ed; border-left: 4px solid #ea580c; padding: 16px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0 0 6px 0; font-size: 15px; color: #9a3412;"><strong>SỰ KIỆN: ${safeTitle}</strong></p>
          ${safeTime ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Thời gian:</strong> ${safeTime}</p>` : ''}
          ${safeLocation ? `<p style="margin: 0 0 6px 0; font-size: 14px; color: #431407;"><strong>Địa điểm:</strong> ${safeLocation}</p>` : ''}
          <p style="margin: 0; font-size: 14px; color: #431407;"><strong>Số người tham dự:</strong> ${params.attendeesCount} người</p>
        </div>
        <p style="font-size: 14px; color: #334155; line-height: 1.6;">Ban tổ chức sẽ liên hệ lại với Quý khách trước ngày diễn ra sự kiện để gửi thông tin tham dự chi tiết hoặc liên kết phòng họp trực tuyến.</p>
        <p style="font-size: 14px; color: #334155; line-height: 1.6;">Nếu Quý khách có bất kỳ câu hỏi nào, vui lòng liên hệ hotline: <strong>${safeHotline}</strong> hoặc gửi thư về <a href="mailto:${safeEmail}">${safeEmail}</a>.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 13px; color: #64748b; margin: 0;">Trân trọng,<br/><strong>Ban Tổ chức Sự kiện CIC Technology</strong></p>
      </div>
    `,
  };
}
