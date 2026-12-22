'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import { getConsultationNeeds } from '@/shared/consultationNeeds';
import {
  SYSTEM_CTA_IDS,
  SYSTEM_FORM_IDS,
} from '@/shared/customerInteractionContract';
import {
  FormConsentCheckbox,
  FormFieldError,
} from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { submitCustomerInteraction } from '@/web/services/customerInteractionSubmission';
import {
  buildConsultationHref,
  buildPublicDetailHref,
} from '@/web/utils/publicLinks';
import { parsePhoneNumbers } from '@/web/utils/contactLinks';
import {
  ConsultationContextCard,
  type ConsultationArticleContext,
} from './consultation/ConsultationContextCard';

interface ConsultationPageViewProps {
  locale: 'vi' | 'en';
  hotline?: string;
  email?: string;
  workingHours?: string;
  article?: ConsultationArticleContext | null;
}

export function ConsultationPageView({
  locale,
  hotline = '024 3976 1381',
  email = 'info@cic.com.vn',
  workingHours,
  article = null,
}: ConsultationPageViewProps) {
  const isEn = locale === 'en';
  const consultationNeedsList = useMemo(
    () => getConsultationNeeds(locale),
    [locale]
  );
  const hotlineNumbers = useMemo(() => parsePhoneNumbers(hotline), [hotline]);

  const decodedArticleTitle = article ? decodeHtmlEntities(article.title) : '';
  const backHref = article
    ? buildPublicDetailHref(locale, 'news', article.slug || article.id)
    : isEn
      ? '/en/news'
      : '/news';

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    consultationNeed: consultationNeedsList[0] as string,
    message: decodedArticleTitle
      ? isEn
        ? `I would like a consultation related to: "${decodedArticleTitle}".`
        : `Tôi muốn được tư vấn giải pháp liên quan tới nội dung: "${decodedArticleTitle}".`
      : '',
    consent: false,
  });
  const [honeypot, setHoneypot] = useState('');
  const formMountedAt = useRef(Date.now());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};
    const nameErr = validateFullName(formData.name, locale);
    if (nameErr) nextErrors.name = nameErr;
    const phoneErr = validatePhone(formData.phone, locale, true);
    if (phoneErr) nextErrors.phone = phoneErr;
    const emailErr = validateEmail(formData.email, locale, true);
    if (emailErr) nextErrors.email = emailErr;
    const consentErr = validateConsent(formData.consent, locale);
    if (consentErr) nextErrors.consent = consentErr;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;

    if (honeypot.trim().length > 0 || Date.now() - formMountedAt.current < 800) {
      navigateToThankYou(locale);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const formName = article
        ? isEn
          ? `News Consultation: ${decodedArticleTitle}`
          : `Đăng ký tư vấn từ tin tức: ${decodedArticleTitle}`
        : isEn
          ? 'Solution Consultation Request'
          : 'Đăng ký tư vấn giải pháp';

      const subject = article
        ? isEn
          ? `Consultation regarding: ${decodedArticleTitle}`
          : `Tư vấn giải pháp từ bài viết: ${decodedArticleTitle}`
        : formData.consultationNeed ||
          (isEn ? 'Solution Consultation Request' : 'Đăng ký tư vấn giải pháp');

      await submitCustomerInteraction({
        formId: SYSTEM_FORM_IDS.homeConsultation,
        formName,
        values: {
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          company: formData.company,
          consultationNeed: formData.consultationNeed,
          subject,
          message: formData.message,
          consent: formData.consent,
          ...(article
            ? {
                articleId: article.id,
                articleSlug: article.slug,
                articleTitle: decodedArticleTitle,
              }
            : {}),
          _hp: honeypot,
        },
        source: enrichSubmissionSource({
          pageType: article ? 'news_consultation' : 'consultation',
          pageId: article ? article.id : 'consultation',
          pageUrl:
            typeof window !== 'undefined'
              ? window.location.pathname
              : article
                ? `${isEn ? '/en' : ''}/news/${article.slug}/consultation`
                : buildConsultationHref(locale),
          pageTitle:
            typeof document !== 'undefined'
              ? document.title
              : isEn
                ? 'Consultation'
                : 'Đăng ký tư vấn',
          placementKey: article
            ? 'news.detail.consultation_page'
            : 'consultation.page',
          ctaId: SYSTEM_CTA_IDS.contact,
          ctaName: isEn ? 'Request Consultation' : 'Đăng ký tư vấn',
        }),
      });

      setFormData({
        name: '',
        phone: '',
        email: '',
        company: '',
        consultationNeed: consultationNeedsList[0] as string,
        message: '',
        consent: false,
      });
      navigateToThankYou(locale);
    } catch {
      setSubmitError(
        isEn
          ? 'An error occurred while sending your request. Please try again later.'
          : 'Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau ít phút.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-8 pb-16 min-h-screen bg-[#F5F6F8] text-slate-900 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header / Back Navigation */}
        <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-orange-600 transition-colors"
            >
              <ArrowLeft size={15} />
              <span>
                {article
                  ? isEn
                    ? 'Back to article'
                    : 'Quay lại bài viết'
                  : isEn
                    ? 'Back to news'
                    : 'Quay lại trang tin tức'}
              </span>
            </Link>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600 block">
                {isEn ? 'CIC Advisory Service' : 'Tư vấn chuyên gia CIC'}
              </span>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight text-slate-950 mt-1">
                {isEn
                  ? 'Request a Solution Consultation'
                  : 'Đăng Ký Tư Vấn Giải Pháp'}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                {isEn
                  ? 'Leave your contact details and requirements. Our specialists will get back to you with tailored technical guidance and implementation options.'
                  : 'Để lại thông tin liên hệ và nhu cầu triển khai. Đội ngũ chuyên gia CIC sẽ chủ động liên hệ tư vấn giải pháp, lộ trình và báo giá phù hợp nhất.'}
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: Context Card (when coming from News) + Support Info */}
          <div className="lg:col-span-5 space-y-5">
            {article && (
              <ConsultationContextCard article={article} locale={locale} />
            )}

            <div className="bg-white border border-slate-200 rounded-[12px] p-6 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-950 flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-orange-600 shrink-0" />
                  <span>
                    {isEn ? 'Direct Support Channels' : 'Kênh hỗ trợ trực tiếp'}
                  </span>
                </h2>
              </div>

              <div className="space-y-3.5 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Phone size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Hotline
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {hotlineNumbers.length > 0 ? (
                        hotlineNumbers.map((item, idx) => (
                          <React.Fragment key={`${item.telHref}-${idx}`}>
                            {idx > 0 && (
                              <span className="text-slate-300" aria-hidden="true">
                                /
                              </span>
                            )}
                            <a
                              href={item.telHref}
                              className="font-bold text-slate-900 hover:text-orange-600 transition-colors"
                            >
                              {item.display}
                            </a>
                          </React.Fragment>
                        ))
                      ) : (
                        <span className="font-bold text-slate-900">{hotline}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Mail size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Email
                    </span>
                    <a
                      href={`mailto:${email}`}
                      className="font-bold text-slate-900 hover:text-orange-600 transition-colors break-all"
                    >
                      {email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Clock size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isEn ? 'Working Hours' : 'Thời gian làm việc'}
                    </span>
                    <span className="font-medium text-slate-700 text-xs sm:text-sm">
                      {workingHours ||
                        (isEn
                          ? 'Mon – Fri: 08:00 – 17:30 (GMT+7)'
                          : 'Thứ 2 – Thứ 6: 08:00 – 17:30')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5">
                <ShieldCheck
                  size={18}
                  className="text-orange-600 shrink-0 mt-0.5"
                />
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn
                    ? 'Your information is strictly confidential in accordance with ISO/IEC 27001 and personal data protection regulations.'
                    : 'Thông tin của anh/chị được bảo mật tuyệt đối theo tiêu chuẩn ISO/IEC 27001 và Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.'}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: Consultation Form */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-[12px] shadow-sm p-6 sm:p-8 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                  <User size={18} className="text-orange-600" />
                  <span>
                    {isEn ? 'Consultation Request Form' : 'Thông tin đăng ký tư vấn'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {isEn
                    ? 'Fields marked with (*) are required.'
                    : 'Vui lòng điền các thông tin có dấu (*) để CIC liên hệ nhanh nhất.'}
                </p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 bg-red-50 border border-red-200 rounded-[8px] text-xs font-semibold text-red-700 flex items-center gap-2"
                >
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <form noValidate onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full name */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="consult-page-name"
                      className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
                    >
                      <User size={13} className="text-orange-600" />
                      <span>{isEn ? 'Full Name' : 'Họ và tên'}</span>
                      <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="consult-page-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        clearFieldError('name');
                      }}
                      placeholder={
                        isEn ? 'Enter your full name' : 'Nhập họ và tên'
                      }
                      aria-required="true"
                      aria-invalid={!!errors.name}
                      aria-describedby={
                        errors.name ? 'consult-page-name-error' : undefined
                      }
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                        errors.name
                          ? 'border-red-500 focus:ring-red-500/20'
                          : 'border-slate-200 focus:border-orange-600 focus:ring-orange-600/20'
                      }`}
                    />
                    <FormFieldError
                      id="consult-page-name-error"
                      message={errors.name}
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="consult-page-phone"
                      className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
                    >
                      <Phone size={13} className="text-orange-600" />
                      <span>{isEn ? 'Phone Number' : 'Số điện thoại'}</span>
                      <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="consult-page-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        clearFieldError('phone');
                      }}
                      placeholder={
                        isEn ? 'Enter your phone number' : 'Nhập số điện thoại'
                      }
                      aria-required="true"
                      aria-invalid={!!errors.phone}
                      aria-describedby={
                        errors.phone ? 'consult-page-phone-error' : undefined
                      }
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                        errors.phone
                          ? 'border-red-500 focus:ring-red-500/20'
                          : 'border-slate-200 focus:border-orange-600 focus:ring-orange-600/20'
                      }`}
                    />
                    <FormFieldError
                      id="consult-page-phone-error"
                      message={errors.phone}
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="consult-page-email"
                      className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
                    >
                      <Mail size={13} className="text-orange-600" />
                      <span>{isEn ? 'Email Address' : 'Địa chỉ Email'}</span>
                      <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="consult-page-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        clearFieldError('email');
                      }}
                      placeholder={
                        isEn ? 'Enter contact email' : 'Nhập email liên hệ'
                      }
                      aria-required="true"
                      aria-invalid={!!errors.email}
                      aria-describedby={
                        errors.email ? 'consult-page-email-error' : undefined
                      }
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                        errors.email
                          ? 'border-red-500 focus:ring-red-500/20'
                          : 'border-slate-200 focus:border-orange-600 focus:ring-orange-600/20'
                      }`}
                    />
                    <FormFieldError
                      id="consult-page-email-error"
                      message={errors.email}
                    />
                  </div>

                  {/* Company */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="consult-page-company"
                      className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
                    >
                      <Building2 size={13} className="text-orange-600" />
                      <span>
                        {isEn ? 'Company / Organization' : 'Cơ quan / Doanh nghiệp'}
                      </span>
                    </label>
                    <input
                      id="consult-page-company"
                      type="text"
                      value={formData.company}
                      onChange={(e) =>
                        setFormData({ ...formData, company: e.target.value })
                      }
                      placeholder={
                        isEn ? 'Optional' : 'Nhập tên đơn vị (không bắt buộc)'
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Consultation Need */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="consult-page-need"
                    className="text-xs font-bold uppercase tracking-wider text-slate-700 block"
                  >
                    {isEn ? 'Area of Interest' : 'Nhu cầu tư vấn'}
                  </label>
                  <select
                    id="consult-page-need"
                    value={formData.consultationNeed}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        consultationNeed: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20 focus:bg-white transition-all cursor-pointer"
                  >
                    {consultationNeedsList.map((need) => (
                      <option key={need} value={need}>
                        {need}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="consult-page-message"
                    className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
                  >
                    <MessageSquare size={13} className="text-orange-600" />
                    <span>
                      {isEn ? 'Requirements / Questions' : 'Nội dung yêu cầu'}
                    </span>
                  </label>
                  <textarea
                    id="consult-page-message"
                    rows={4}
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    placeholder={
                      isEn
                        ? 'Describe your project, goals, or timeline...'
                        : 'Mô tả bài toán, quy mô triển khai hoặc câu hỏi của anh/chị...'
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 rounded-[8px] focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20 focus:bg-white transition-all resize-y"
                  />
                </div>

                {/* Honeypot */}
                <div
                  className="sr-only"
                  aria-hidden="true"
                  style={{ display: 'none', position: 'absolute', left: '-9999px' }}
                >
                  <label htmlFor="consult_page_hp">Do not fill this field</label>
                  <input
                    id="consult_page_hp"
                    type="text"
                    name="_hp"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Consent */}
                <FormConsentCheckbox
                  id="consult-page-consent"
                  checked={formData.consent}
                  onChange={(checked) => {
                    setFormData({ ...formData, consent: checked });
                    clearFieldError('consent');
                  }}
                  error={errors.consent}
                  locale={locale}
                />

                {/* Submit Row */}
                <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    href={backHref}
                    className="inline-flex items-center justify-center px-5 py-3 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-[8px] transition-colors"
                  >
                    {isEn ? 'Cancel' : 'Quay lại'}
                  </Link>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-7 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-[8px] shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" />
                        <span>
                          {isEn ? 'Submitting...' : 'Đang gửi yêu cầu...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {isEn ? 'Submit Consultation Request' : 'Gửi yêu cầu tư vấn'}
                        </span>
                        <Send size={15} className="shrink-0" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
