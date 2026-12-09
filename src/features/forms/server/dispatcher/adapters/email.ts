import 'server-only';
import type { FormDestinationEntity, EmailDestinationConfig } from '@/features/forms/types';
import type { IDestinationAdapter, FormSubmissionContext, DeliveryResult } from '../types';
import { dispatchTemplatedEmail } from '@/lib/email/dispatcher';
import { getResolvedAdminNotificationEmail, sendEmail } from '@/lib/email/transporter';
import { escapeHtml } from '@/lib/email/tokens';
import type { SendMailResult } from '@/lib/email/types';

export class EmailDestinationAdapter implements IDestinationAdapter {
  readonly type = 'email';

  async deliver(destination: FormDestinationEntity, context: FormSubmissionContext): Promise<DeliveryResult> {
    const config = destination.config as EmailDestinationConfig;

    if (!config?.sendAdminEmail && !config?.sendConfirmationEmail) {
      return {
        destinationId: destination.id,
        destinationType: this.type,
        destinationName: destination.name,
        status: 'success',
        responseMetadata: {
          skipped: true,
          note: 'Không có tùy chọn gửi email nào được bật trong cấu hình.',
        },
      };
    }

    try {
      const formattedValues: Record<string, string> = {};
      for (const [key, f] of Object.entries(context.fields)) {
        formattedValues[f.label || key] = String(f.value ?? '');
      }

      const workspace: 'vi' | 'en' = context.workspace === 'en' ? 'en' : 'vi';
      const errors: string[] = [];
      const logIds: string[] = [];
      const messageIds: string[] = [];

      let attemptedCount = 0;
      let sentCount = 0;
      let anySimulated = false;
      let lastProvider: string | undefined;
      let adminResult: SendMailResult | null = null;
      let customerResult: SendMailResult | null = null;

      const trackOutcome = (roleLabel: string, res: SendMailResult) => {
        attemptedCount += 1;
        lastProvider = res.provider;
        if (res.logId) logIds.push(res.logId);
        if (res.messageId) messageIds.push(res.messageId);
        if (res.simulated) anySimulated = true;

        if (res.success) {
          sentCount += 1;
        } else if (res.simulated) {
          errors.push(
            `${roleLabel}: Chưa cấu hình máy chủ gửi email (SMTP) — email chỉ được mô phỏng.`
          );
        } else {
          errors.push(`${roleLabel}: ${res.error || 'Lỗi gửi email'}`);
        }
      };

      // 1. Admin Email Notification
      if (config.sendAdminEmail) {
        try {
          const adminRecipients =
            Array.isArray(config.adminEmails) && config.adminEmails.length > 0
              ? config.adminEmails
              : [await getResolvedAdminNotificationEmail()];

          const adminTemplateId = config.adminEmailTemplateId ? Number(config.adminEmailTemplateId) : null;

          if (adminTemplateId && Number.isSafeInteger(adminTemplateId) && adminTemplateId > 0) {
            adminResult = await dispatchTemplatedEmail({
              workspace,
              templateId: adminTemplateId,
              audience: 'internal',
              to: adminRecipients,
              variables: {
                '{{customer.full_name}}': context.customerName,
                '{{customer.email}}': context.customerEmail,
                '{{customer.phone}}': context.customerPhone,
                '{{form.title}}': context.formTitle,
                '{{submission.id}}': context.submissionId,
                ...formattedValues,
              },
              metadata: {
                sourceModule: 'form_submission',
                sourceEntityType: 'form_submission',
                sourceEntityId: context.submissionId,
                audience: 'internal',
                workspace,
                templateId: adminTemplateId,
                extra: { formId: context.formId, formCode: context.formCode, destinationId: destination.id },
              },
            });
          } else {
            const tableRows = Object.entries(formattedValues)
              .map(
                ([lbl, v]) =>
                  `<tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; width: 140px;"><strong>${escapeHtml(lbl)}:</strong></td><td style="padding: 8px 0; color: #1e293b;">${escapeHtml(v)}</td></tr>`
              )
              .join('');

            adminResult = await sendEmail({
              to: adminRecipients,
              subject: `[Biểu mẫu] Lượt gửi mới: ${context.formTitle} - ${context.customerName}`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                  <h3 style="color: #ea580c; margin-top: 0;">Thông báo: Lượt gửi biểu mẫu mới</h3>
                  <p>Biểu mẫu: <strong>${escapeHtml(context.formTitle)}</strong></p>
                  <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">${tableRows}</table>
                  <p style="font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; margin: 0;">Mã lượt gửi: ${escapeHtml(context.submissionId)} · Đã lưu vào CSDL hệ thống.</p>
                </div>
              `,
              metadata: {
                sourceModule: 'form_submission',
                sourceEntityType: 'form_submission',
                sourceEntityId: context.submissionId,
                audience: 'internal',
                workspace,
                extra: { formId: context.formId, formCode: context.formCode, destinationId: destination.id },
              },
            });
          }

          trackOutcome('Email quản trị', adminResult);
        } catch (adminErr: any) {
          console.error('[EmailAdapter] Admin email dispatch error:', adminErr);
          attemptedCount += 1;
          errors.push(`Email quản trị: ${adminErr?.message || 'Lỗi gửi mail'}`);
        }
      }

      // 2. Customer Confirmation Email (require strict valid email format)
      const safeCustomerEmail = (context.customerEmail || '').trim();
      const isValidCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(safeCustomerEmail);
      if (config.sendConfirmationEmail && isValidCustomerEmail) {
        try {
          const confirmTemplateId = config.confirmationEmailTemplateId
            ? Number(config.confirmationEmailTemplateId)
            : null;

          if (confirmTemplateId && Number.isSafeInteger(confirmTemplateId) && confirmTemplateId > 0) {
            customerResult = await dispatchTemplatedEmail({
              workspace,
              templateId: confirmTemplateId,
              audience: 'customer',
              to: safeCustomerEmail,
              variables: {
                '{{customer.full_name}}': context.customerName,
                '{{customer.email}}': safeCustomerEmail,
                '{{customer.phone}}': context.customerPhone,
                '{{form.title}}': context.formTitle,
                '{{submission.id}}': context.submissionId,
                ...formattedValues,
              },
              metadata: {
                sourceModule: 'form_submission',
                sourceEntityType: 'form_submission',
                sourceEntityId: context.submissionId,
                audience: 'customer',
                workspace,
                templateId: confirmTemplateId,
                extra: { formId: context.formId, formCode: context.formCode, destinationId: destination.id },
              },
            });
          } else {
            customerResult = await sendEmail({
              to: safeCustomerEmail,
              subject: `[CIC Technology] Tiếp nhận biểu mẫu: ${context.formTitle}`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                  <h3 style="color: #ea580c; margin-top: 0;">CIC Technology & Consultancy</h3>
                  <p>Kính gửi <strong>${escapeHtml(context.customerName)}</strong>,</p>
                  <p>Cảm ơn Quý khách đã gửi thông tin qua biểu mẫu <strong>${escapeHtml(context.formTitle)}</strong> của CIC Technology.</p>
                  <p>${escapeHtml(context.successMessage) || 'Chúng tôi đã tiếp nhận thông tin và sẽ liên hệ phản hồi sớm nhất có thể.'}</p>
                  <p style="font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 20px;">Trân trọng,<br/><strong>CIC Technology</strong></p>
                </div>
              `,
              metadata: {
                sourceModule: 'form_submission',
                sourceEntityType: 'form_submission',
                sourceEntityId: context.submissionId,
                audience: 'customer',
                workspace,
                extra: { formId: context.formId, formCode: context.formCode, destinationId: destination.id },
              },
            });
          }

          trackOutcome('Email khách hàng', customerResult);
        } catch (customerErr: any) {
          console.error('[EmailAdapter] Customer confirmation email error:', customerErr);
          attemptedCount += 1;
          errors.push(`Email khách hàng: ${customerErr?.message || 'Lỗi gửi mail'}`);
        }
      }

      if (attemptedCount === 0) {
        return {
          destinationId: destination.id,
          destinationType: this.type,
          destinationName: destination.name,
          status: 'success',
          responseMetadata: {
            skipped: true,
            note: 'Khách hàng không cung cấp email hợp lệ và không bật gửi email quản trị.',
          },
        };
      }

      const responseMetadata: Record<string, any> = {
        sentAt: errors.length === 0 ? new Date().toISOString() : undefined,
        provider: lastProvider || 'smtp',
        simulated: anySimulated,
        emailsAttempted: attemptedCount,
        emailsSent: sentCount,
        emailLogIds: logIds,
        messageIds,
        admin: adminResult
          ? {
              status: adminResult.status,
              provider: adminResult.provider,
              logId: adminResult.logId,
              messageId: adminResult.messageId,
              error: adminResult.error,
            }
          : null,
        customer: customerResult
          ? {
              status: customerResult.status,
              provider: customerResult.provider,
              logId: customerResult.logId,
              messageId: customerResult.messageId,
              error: customerResult.error,
            }
          : null,
      };

      if (errors.length > 0) {
        return {
          destinationId: destination.id,
          destinationType: this.type,
          destinationName: destination.name,
          status: 'failed',
          lastError: errors.join(' | '),
          responseMetadata,
        };
      }

      return {
        destinationId: destination.id,
        destinationType: this.type,
        destinationName: destination.name,
        status: 'success',
        responseMetadata,
      };
    } catch (err: any) {
      console.error('[EmailAdapter Delivery Error]', err);
      return {
        destinationId: destination.id,
        destinationType: this.type,
        destinationName: destination.name,
        status: 'failed',
        lastError: err?.message || 'Lỗi không xác định khi gửi email.',
      };
    }
  }
}
