'use client';

import { FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import type {
  ContactCtaBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { submitCustomerInteractionAction } from '@/features/contact/server/actions';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import { typeButton, typeH2, typeH3, typeLabel } from '@/shared/components/Typography';
import { Reveal } from '@shared/motion';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';
import { formatHotlineHref } from '../../components/serviceHelpers';
import { SERVICE_THEME_PALETTES } from '../themeTokens';

interface ServiceLandingContactBlockProps {
  block: ContactCtaBlock;
  accent: ServiceThemeAccent;
  serviceId: string;
  serviceTitle: string;
  defaultHotline: string;
  defaultEmail: string;
  isEn: boolean;
}

export function ServiceLandingContactBlock({
  block,
  accent,
  serviceId,
  serviceTitle,
  defaultHotline,
  defaultEmail,
  isEn,
}: ServiceLandingContactBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const hotline = block.hotline?.trim() || defaultHotline;
  const secondaryHotline = block.secondaryHotline?.trim() || '';
  const email = block.email?.trim() || defaultEmail;
  const address =
    block.address?.trim() ||
    (isEn
      ? '4F, VG Building, 235 Nguyen Trai, Khuong Dinh Ward, Hanoi'
      : 'Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Phường Khương Đình, Hà Nội');

  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    phone: '',
    company: '',
    notes: '',
    consent: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const lang = isEn ? 'en' : 'vi';
    const errs: Record<string, string> = {};
    const nameErr = validateFullName(formData.fullname, lang);
    if (nameErr) errs.fullname = nameErr;
    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) errs.phone = phoneErr;
    const emailErr = validateEmail(formData.email, lang, false);
    if (emailErr) errs.email = emailErr;
    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) errs.consent = consentErr;

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const pageUrl = typeof window !== 'undefined' ? window.location.href : '/services';
      await submitCustomerInteractionAction({
        formId: SYSTEM_FORM_IDS.serviceConsultation,
        formName: `${isEn ? 'Service Consultation' : 'Tư vấn Dịch vụ'}: ${serviceTitle}`,
        values: {
          fullname: formData.fullname.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          company: formData.company.trim(),
          service: serviceTitle,
          notes: formData.notes.trim(),
          consent: true,
        },
        source: enrichSubmissionSource({
          pageType: 'service_detail',
          pageId: serviceId,
          pageUrl,
          pageTitle: serviceTitle,
          placementKey: 'services.landing_contact_form',
          ctaId: block.ctaCode || SYSTEM_CTA_IDS.serviceConsultation,
          ctaName: block.formHeading || (isEn ? 'Service Consultation' : 'Tư vấn dịch vụ'),
        }),
      });
      setSubmitted(true);
      setFormData({ fullname: '', email: '', phone: '', company: '', notes: '', consent: false });
      navigateToThankYou(lang);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Unable to submit right now. Please try again.'
          : 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBase =
    'w-full rounded-[8px] border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors';

  return (
    <section
      id={block.id || 'lien-he'}
      className="py-16 md:py-20 scroll-mt-28 bg-slate-100 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
          <Reveal variant="left" distance="sm">
            <span className={`block ${typeLabel} mb-3 ${p.eyebrow}`}>
              {block.eyebrow || (isEn ? 'CONNECT WITH CIC' : 'KẾT NỐI VỚI CIC')}
            </span>
            <h2 className={`${typeH2} !normal-case text-slate-900 mb-5`}>
              {block.titleLine1 || (isEn ? 'Start with' : 'Bắt đầu từ')}
              {block.titleLine2 && (
                <span className={`block mt-1 ${p.accentText}`}>{block.titleLine2}</span>
              )}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed max-w-[460px]">
              {block.description ||
                (isEn
                  ? 'Share your goals and scope so CIC can propose the right approach.'
                  : 'Trao đổi mục tiêu, phạm vi và yêu cầu triển khai để cùng CIC lựa chọn phương án phù hợp.')}
            </p>

            <div className="mt-8 space-y-2">
              <a
                href={formatHotlineHref(hotline)}
                className="block text-3xl sm:text-4xl font-black tracking-[-0.03em] tabular-nums text-slate-900 hover:text-orange-600 transition-colors"
              >
                {hotline}
              </a>
              <a
                href={`mailto:${email}`}
                className={`block text-lg font-semibold ${p.accentText} hover:underline underline-offset-4`}
              >
                {email}
              </a>
              {secondaryHotline && (
                <a
                  href={formatHotlineHref(secondaryHotline)}
                  className="block text-base font-medium text-slate-600 hover:text-orange-600 pt-1"
                >
                  {secondaryHotline}
                </a>
              )}
            </div>

            <p className="mt-6 pt-5 border-t border-slate-200/90 text-sm text-slate-500 leading-relaxed max-w-[460px] whitespace-pre-line">
              {address}
            </p>
          </Reveal>

          <Reveal variant="right" distance="sm" delay={0.1} className={`bg-white rounded-[10px] border border-slate-200 border-t-[3px] ${p.accentBorderTop} p-6 sm:p-8 shadow-md`}>
            <h3 className={`${typeH3} text-slate-900 mb-2`}>
              {block.formHeading || (isEn ? 'Discuss Your Needs' : 'Trao đổi nhu cầu tư vấn')}
            </h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              {block.formDescription ||
                (isEn
                  ? 'Our specialists will contact you promptly with tailored recommendations.'
                  : 'Để lại thông tin, đội ngũ chuyên gia CIC sẽ liên hệ tư vấn chi tiết.')}
            </p>

            {submitError && (
              <div role="alert" className="mb-4 p-3 rounded-[8px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {submitError}
              </div>
            )}

            {submitted ? (
              <div className={`p-6 rounded-[10px] text-center text-white space-y-2 ${p.accentBg}`}>
                <CheckCircle2 size={32} className="mx-auto" />
                <h4 className="text-sm font-bold uppercase tracking-wider">
                  {isEn ? 'Request submitted!' : 'Gửi yêu cầu thành công!'}
                </h4>
                <p className="text-sm text-white/90">
                  {isEn
                    ? 'A CIC specialist will reach out to you shortly.'
                    : 'Chuyên gia CIC sẽ liên hệ lại với bạn trong thời gian sớm nhất.'}
                </p>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="svc-landing-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-800 mb-1.5">
                    {isEn ? 'Full name' : 'Họ và tên'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="svc-landing-name"
                    type="text"
                    value={formData.fullname}
                    onChange={(e) => {
                      setFormData({ ...formData, fullname: e.target.value });
                      clearError('fullname');
                    }}
                    placeholder={isEn ? 'Full name' : 'Nguyễn Văn A'}
                    className={inputBase}
                  />
                  <FormFieldError message={fieldErrors.fullname} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="svc-landing-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-800 mb-1.5">
                      Email
                    </label>
                    <input
                      id="svc-landing-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        clearError('email');
                      }}
                      placeholder="email@congty.vn"
                      className={inputBase}
                    />
                    <FormFieldError message={fieldErrors.email} />
                  </div>
                  <div>
                    <label htmlFor="svc-landing-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-800 mb-1.5">
                      {isEn ? 'Phone' : 'Số điện thoại'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="svc-landing-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        clearError('phone');
                      }}
                      placeholder={isEn ? 'Phone number' : 'Số liên hệ của bạn'}
                      className={inputBase}
                    />
                    <FormFieldError message={fieldErrors.phone} />
                  </div>
                </div>

                <div>
                  <label htmlFor="svc-landing-company" className="block text-xs font-semibold uppercase tracking-wider text-slate-800 mb-1.5">
                    {isEn ? 'Company' : 'Công ty'}
                  </label>
                  <input
                    id="svc-landing-company"
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder={isEn ? 'Organization name' : 'Tên doanh nghiệp'}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label htmlFor="svc-landing-notes" className="block text-xs font-semibold uppercase tracking-wider text-slate-800 mb-1.5">
                    {isEn ? 'Your requirements' : 'Nhu cầu của bạn'}
                  </label>
                  <textarea
                    id="svc-landing-notes"
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder={
                      isEn
                        ? 'Goals, scope, or timeline...'
                        : 'Mục tiêu, phạm vi hoặc yêu cầu cần tư vấn...'
                    }
                    className={`${inputBase} resize-y`}
                  />
                </div>

                <FormConsentCheckbox
                  id="svc-landing-consent"
                  checked={formData.consent}
                  onChange={(checked) => {
                    setFormData({ ...formData, consent: checked });
                    clearError('consent');
                  }}
                  error={fieldErrors.consent}
                  locale={isEn ? 'en' : 'vi'}
                  compact
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-[8px] text-white disabled:opacity-60 transition-colors cursor-pointer ${p.accentBg} ${p.accentBgHover} ${typeButton} !normal-case`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{isEn ? 'Sending...' : 'Đang gửi yêu cầu...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isEn ? 'Submit Consultation Request' : 'Gửi yêu cầu tư vấn'}</span>
                      <Send size={15} />
                    </>
                  )}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
