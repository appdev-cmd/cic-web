'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import type { ContactPageConfigView } from '@/features/contact/domain/contactPageConfig';
import { SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import { validateConsent, validateEmail, validatePhone } from '@/shared/lib/form-validation';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { submitCustomerInteraction } from '@/web/services/customerInteractionSubmission';

export interface ContactRequestFormSourceContext {
  pageType: string;
  pageId: string;
  pageTitle?: string;
  placementKey: string;
  ctaId?: string;
  ctaName?: string;
}

interface ContactRequestFormCardProps {
  isEn: boolean;
  pageConfig: ContactPageConfigView;
  selectedTopicKey?: string;
  onSelectTopic?: (topicKey: string) => void;
  activeBranchName?: string;
  phoneInputRef?: React.RefObject<HTMLInputElement | null>;
  formCardRef?: React.RefObject<HTMLDivElement | null>;
  fieldIdPrefix?: string;
  formId?: string;
  formName?: string;
  submitLabelOverride?: string;
  sectionKey?: string;
  sourceContext?: ContactRequestFormSourceContext;
  className?: string;
}

export function ContactRequestFormCard({
  isEn,
  pageConfig,
  selectedTopicKey: controlledTopicKey,
  onSelectTopic: controlledOnSelectTopic,
  activeBranchName,
  phoneInputRef,
  formCardRef,
  fieldIdPrefix = 'contact',
  formId = SYSTEM_FORM_IDS.contactRequest,
  formName,
  submitLabelOverride,
  sectionKey = 'contact.form',
  sourceContext,
  className = '',
}: ContactRequestFormCardProps) {
  const [internalTopicKey, setInternalTopicKey] = useState(
    pageConfig.defaultTopicKey || pageConfig.topics[0]?.key || 'solution',
  );
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const formMountedAt = useRef(Date.now());

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const selectedTopicKey = controlledTopicKey ?? internalTopicKey;
  const handleSelectTopic = (topicKey: string) => {
    if (controlledOnSelectTopic) {
      controlledOnSelectTopic(topicKey);
    } else {
      setInternalTopicKey(topicKey);
    }
  };

  const locale: 'vi' | 'en' = isEn ? 'en' : 'vi';
  const activeTopic =
    pageConfig.topics.find((t) => t.key === selectedTopicKey) ??
    pageConfig.topics.find((t) => t.key === pageConfig.defaultTopicKey) ??
    pageConfig.topics[0];

  const resolvedSubmitLabel = submitLabelOverride?.trim() || pageConfig.submitLabel;
  const idPhone = `${fieldIdPrefix}-phone`;
  const idEmail = `${fieldIdPrefix}-email`;
  const idNote = `${fieldIdPrefix}-note`;
  const idFullName = `${fieldIdPrefix}-fullName`;
  const idCompany = `${fieldIdPrefix}-company`;
  const idConsent = `${fieldIdPrefix}-consent`;
  const idHp = `${fieldIdPrefix}_website_hp`;

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const next: Record<string, string> = {};
    const phoneErr = validatePhone(phone, locale, true);
    if (phoneErr) next.phone = phoneErr;
    const emailErr = validateEmail(email, locale, true);
    if (emailErr) next.email = emailErr;
    const consentErr = validateConsent(consent, locale);
    if (consentErr) next.consent = consentErr;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    if (honeypot.trim().length > 0 || Date.now() - formMountedAt.current < 800) {
      navigateToThankYou(locale);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const topicLabel = activeTopic?.label || (isEn ? 'Contact Inquiry' : 'Yêu cầu liên hệ');
      await submitCustomerInteraction({
        formId,
        formName: formName || (isEn ? 'Contact Inquiry' : 'Gửi yêu cầu liên hệ'),
        values: {
          phone: phone.trim(),
          email: email.trim(),
          fullName: fullName.trim() || undefined,
          company: company.trim() || undefined,
          subject: topicLabel,
          topic: topicLabel,
          branch: activeBranchName || undefined,
          note: note.trim(),
          consent,
          _hp: honeypot,
        },
        source: enrichSubmissionSource({
          pageType: sourceContext?.pageType ?? 'contact',
          pageId: sourceContext?.pageId ?? 'contact',
          pageUrl:
            typeof window !== 'undefined'
              ? window.location.pathname
              : isEn
                ? '/en/contact'
                : '/contact',
          pageTitle: sourceContext?.pageTitle ?? (isEn ? 'Contact' : 'Liên hệ'),
          placementKey: sourceContext?.placementKey ?? 'contact.form',
          ctaId: sourceContext?.ctaId,
          ctaName: sourceContext?.ctaName ?? resolvedSubmitLabel,
        }),
      });

      setPhone('');
      setEmail('');
      setNote('');
      setFullName('');
      setCompany('');
      setConsent(false);
      navigateToThankYou(locale);
    } catch {
      setSubmitError(
        isEn
          ? 'Unable to send your request right now. Please try again shortly.'
          : 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau ít phút.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      ref={formCardRef}
      data-page-builder-section-key={sectionKey}
      className={`bg-white border border-slate-200 rounded-[10px] p-6 sm:p-7 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)] scroll-mt-24 ${className}`.trim()}
    >
      <div className="border-b border-slate-100 pb-4 mb-5">
        <h2 className="flex items-center gap-2.5 text-lg font-black uppercase tracking-tight text-slate-950">
          <span className="w-[5px] h-[18px] rounded-[2px] bg-orange-600 shrink-0" aria-hidden="true" />
          <span>{pageConfig.formTitle}</span>
        </h2>
        <p className="mt-1 pl-[15px] text-[13.5px] text-slate-500 leading-relaxed">
          {pageConfig.formSubtitle}
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor={idPhone}
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              {isEn ? 'Phone number' : 'Số điện thoại'} <span className="text-orange-600">*</span>
            </label>
            <input
              ref={phoneInputRef}
              id={idPhone}
              type="tel"
              autoComplete="tel"
              placeholder={isEn ? 'Enter phone number' : 'Nhập số điện thoại'}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError('phone');
              }}
              aria-required="true"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? `${idPhone}-error` : undefined}
              className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-[8px] text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                errors.phone
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-slate-200 focus:border-orange-600 focus:ring-orange-600/15'
              }`}
            />
            <FormFieldError id={`${idPhone}-error`} message={errors.phone} />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={idEmail}
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Email <span className="text-orange-600">*</span>
            </label>
            <input
              id={idEmail}
              type="email"
              autoComplete="email"
              placeholder={isEn ? 'name@company.com' : 'email@congty.vn'}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError('email');
              }}
              aria-required="true"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? `${idEmail}-error` : undefined}
              className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-[8px] text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:ring-2 transition-all ${
                errors.email
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-slate-200 focus:border-orange-600 focus:ring-orange-600/15'
              }`}
            />
            <FormFieldError id={`${idEmail}-error`} message={errors.email} />
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            {pageConfig.topicLabel}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={pageConfig.topicLabel}>
            {pageConfig.topics.map((topic) => {
              const isActive = activeTopic?.key === topic.key;
              return (
                <button
                  key={topic.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectTopic(topic.key)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-600 border-orange-600 text-white font-bold shadow-xs shadow-orange-600/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 font-medium hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor={idNote} className="sr-only">
            {isEn ? 'Requirements note' : 'Mô tả nhu cầu'}
          </label>
          <textarea
            id={idNote}
            rows={3}
            placeholder={pageConfig.notePlaceholder}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-[8px] text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15 resize-y transition-all"
          />
        </div>

        <details className="group border-y border-slate-100 py-3">
          <summary className="flex items-center justify-between text-[13px] font-semibold text-slate-700 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-orange-600 font-bold text-base leading-none transition-transform group-open:rotate-45">
                +
              </span>
              <span>{pageConfig.extraDetailsLabel}</span>
            </span>
            <span className="text-xs font-normal text-slate-400">{pageConfig.extraDetailsHint}</span>
          </summary>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor={idFullName}
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                {isEn ? 'Full name' : 'Họ và tên'}
              </label>
              <input
                id={idFullName}
                type="text"
                autoComplete="name"
                placeholder={isEn ? 'John Nguyen' : 'Nguyễn Văn A'}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-[8px] text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={idCompany}
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                {isEn ? 'Company / Organization' : 'Công ty / Đơn vị'}
              </label>
              <input
                id={idCompany}
                type="text"
                autoComplete="organization"
                placeholder={isEn ? 'Company name' : 'Tên doanh nghiệp / tổ chức'}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-[8px] text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15 transition-all"
              />
            </div>
          </div>
        </details>

        <div className="sr-only" aria-hidden="true" style={{ display: 'none' }}>
          <label htmlFor={idHp}>Do not fill this field</label>
          <input
            id={idHp}
            type="text"
            name="_hp"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <FormConsentCheckbox
          id={idConsent}
          checked={consent}
          onChange={(checked) => {
            setConsent(checked);
            clearError('consent');
          }}
          error={errors.consent}
          locale={locale}
        />

        {submitError && (
          <div
            role="alert"
            className="p-3 bg-red-50 border border-red-200 rounded-[8px] text-xs font-semibold text-red-700 flex items-center gap-2"
          >
            <AlertCircle size={15} className="shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 px-5 rounded-[8px] text-sm font-bold tracking-wide flex items-center justify-center gap-2 shadow-md shadow-orange-600/15 transition-all hover:-translate-y-0.5 disabled:bg-slate-300 disabled:text-slate-500 disabled:hover:translate-y-0 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin shrink-0" />
              <span>{isEn ? 'Sending...' : 'Đang gửi yêu cầu...'}</span>
            </>
          ) : (
            <>
              <span>{resolvedSubmitLabel}</span>
              <ArrowRight size={16} className="shrink-0" />
            </>
          )}
        </button>

        {pageConfig.securityFootnote && (
          <div
            data-page-builder-section-key="contact.security"
            className="pt-3.5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500 text-center"
          >
            <ShieldCheck size={14} className="text-orange-600 shrink-0" />
            <span>{pageConfig.securityFootnote}</span>
          </div>
        )}
      </form>
    </div>
  );
}
