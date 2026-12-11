'use client';

import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Mail, Phone, Send } from 'lucide-react';
import { submitCustomerInteractionAction } from '@/features/contact/server/actions';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';
import type { ServiceDetail } from '../types';
import { formatHotlineHref } from './serviceHelpers';

interface PrefillRequest {
  service: string;
  notes: string;
  nonce: number;
}

interface ServiceConsultationCardProps {
  activeService: ServiceDetail;
  isEn: boolean;
  hotline: string;
  email: string;
  prefillRequest?: PrefillRequest | null;
}

export function ServiceConsultationCard({
  activeService,
  isEn,
  hotline,
  email,
  prefillRequest,
}: ServiceConsultationCardProps) {
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    fullname: '',
    phone: '',
    email: '',
    service: activeService.title,
    notes: '',
    consent: false,
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      service: activeService.title,
    }));
  }, [activeService.id, activeService.title]);

  useEffect(() => {
    if (!prefillRequest) return;
    setFormSubmitted(false);
    setFormData((prev) => ({
      ...prev,
      service: prefillRequest.service,
      notes: prefillRequest.notes,
    }));
  }, [prefillRequest]);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const lang = isEn ? 'en' : 'vi';
    const nextErrors: Record<string, string> = {};
    const nameErr = validateFullName(formData.fullname, lang);
    if (nameErr) nextErrors.fullname = nameErr;
    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) nextErrors.phone = phoneErr;
    const emailErr = validateEmail(formData.email, lang, false);
    if (emailErr) nextErrors.email = emailErr;
    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) nextErrors.consent = consentErr;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const pageUrl = typeof window !== 'undefined' ? window.location.href : '/services';
      await submitCustomerInteractionAction({
        formId: SYSTEM_FORM_IDS.serviceConsultation,
        formName: `${isEn ? 'Service Consultation' : 'Tư vấn Dịch vụ'}: ${activeService.title}`,
        values: {
          fullname: formData.fullname.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          service: formData.service || activeService.title,
          notes: formData.notes,
          consent: true,
        },
        source: enrichSubmissionSource({
          pageType: 'service_detail',
          pageId: activeService.id,
          pageUrl,
          pageTitle: activeService.title,
          placementKey: 'services.detail_form',
          ctaId: SYSTEM_CTA_IDS.serviceConsultation,
          ctaName: isEn ? 'Consult Services' : 'Tư vấn dịch vụ',
        }),
      });

      setFormSubmitted(true);
      setFormData({
        fullname: '',
        phone: '',
        email: '',
        service: activeService.title,
        notes: '',
        consent: false,
      });
      setFieldErrors({});
      navigateToThankYou(lang);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : null;
      setSubmitError(
        msg || (isEn ? 'Unable to send request right now. Please try again later.' : 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const baseInputClass =
    'w-full bg-slate-50/50 border rounded-lg px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-colors';
  const normalInputClass = `${baseInputClass} border-slate-200 hover:border-slate-300 focus:border-orange-500 focus:ring-orange-500/15`;
  const errorInputClass = `${baseInputClass} border-red-500 focus:border-red-500 focus:ring-red-500/15`;

  return (
    <div id="consultation-form" className="bg-white text-slate-900 rounded-xl border border-slate-200/80 p-4 scroll-mt-28">
      <div className="pb-2.5 mb-3 border-b border-slate-100">
        <h3 className="text-[15px] font-bold text-slate-800 tracking-tight leading-snug">
          {isEn ? 'Consult Suitable Solution' : 'Tư vấn giải pháp phù hợp'}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 leading-snug">
          {isEn
            ? 'Our CIC specialists will contact you within 15 minutes.'
            : 'Chuyên gia CIC sẽ liên hệ tư vấn chi tiết trong 15 phút.'}
        </p>
      </div>

      {submitError && (
        <div role="alert" className="mb-2.5 p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-lg">
          {submitError}
        </div>
      )}

      {formSubmitted ? (
        <div className="bg-orange-600 p-4 text-center space-y-2 rounded-lg">
          <CheckCircle2 size={28} className="mx-auto text-white animate-bounce" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">
            {isEn ? 'REQUEST SUBMITTED SUCCESSFULLY!' : 'GỬI YÊU CẦU THÀNH CÔNG!'}
          </h4>
          <p className="text-xs text-white/90 leading-relaxed">
            {isEn
              ? 'A CIC specialist will call you shortly. Thank you!'
              : 'Chuyên viên CIC sẽ gọi lại ngay theo số điện thoại bạn cung cấp.'}
          </p>
        </div>
      ) : (
        <form noValidate className="space-y-2.5" onSubmit={handleFormSubmit}>
          <div>
            <label htmlFor="service-detail-fullname" className="block text-[11px] font-semibold text-slate-600 mb-1">
              {isEn ? 'Full name' : 'Họ và tên'} <span className="text-red-500">*</span>
            </label>
            <input
              id="service-detail-fullname"
              type="text"
              value={formData.fullname}
              onChange={(e) => {
                setFormData({ ...formData, fullname: e.target.value });
                clearFieldError('fullname');
              }}
              aria-required="true"
              aria-invalid={!!fieldErrors.fullname}
              placeholder={isEn ? 'Full name' : 'Nguyễn Văn A'}
              className={fieldErrors.fullname ? errorInputClass : normalInputClass}
            />
            <FormFieldError message={fieldErrors.fullname} />
          </div>

          <div>
            <label htmlFor="service-detail-phone" className="block text-[11px] font-semibold text-slate-600 mb-1">
              {isEn ? 'Phone number' : 'Số điện thoại'} <span className="text-red-500">*</span>
            </label>
            <input
              id="service-detail-phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => {
                setFormData({ ...formData, phone: e.target.value });
                clearFieldError('phone');
              }}
              aria-required="true"
              aria-invalid={!!fieldErrors.phone}
              placeholder={isEn ? 'Phone number' : '09xx xxx xxx'}
              className={fieldErrors.phone ? errorInputClass : normalInputClass}
            />
            <FormFieldError message={fieldErrors.phone} />
          </div>

          <div>
            <label htmlFor="service-detail-email" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Email
            </label>
            <input
              id="service-detail-email"
              type="email"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                clearFieldError('email');
              }}
              aria-invalid={!!fieldErrors.email}
              placeholder={isEn ? 'name@company.com' : 'email@congty.com'}
              className={fieldErrors.email ? errorInputClass : normalInputClass}
            />
            <FormFieldError message={fieldErrors.email} />
          </div>

          <div>
            <label htmlFor="service-detail-notes" className="block text-[11px] font-semibold text-slate-600 mb-1">
              {isEn ? 'Request details' : 'Ghi chú nhu cầu'}
            </label>
            <textarea
              id="service-detail-notes"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder={isEn ? 'Describe your requirements...' : 'Mô tả nhu cầu của bạn...'}
              className={`${normalInputClass} resize-none min-h-[52px]`}
            />
          </div>

          <FormConsentCheckbox
            id="service-detail-consent"
            checked={formData.consent}
            onChange={(checked) => {
              setFormData({ ...formData, consent: checked });
              clearFieldError('consent');
            }}
            error={fieldErrors.consent}
            locale={isEn ? 'en' : 'vi'}
            compact
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2 px-3.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>{isEn ? 'Submitting request...' : 'Đang gửi yêu cầu...'}</span>
              </>
            ) : (
              <>
                <span>{isEn ? 'Request Consultation' : 'Đăng ký tư vấn'}</span>
                <Send size={13} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <a
          href={formatHotlineHref(hotline)}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-orange-600 transition-colors"
        >
          <Phone size={12} className="text-orange-600 shrink-0" />
          <span>{hotline}</span>
        </a>
        <a
          href={`mailto:${email}`}
          className="inline-flex items-center gap-1.5 font-medium text-slate-500 hover:text-orange-600 transition-colors"
        >
          <Mail size={12} className="text-orange-600 shrink-0" />
          <span>{email}</span>
        </a>
      </div>
    </div>
  );
}
