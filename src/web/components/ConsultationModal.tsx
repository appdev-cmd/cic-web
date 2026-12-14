/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Phone, Mail, User, MessageSquare, CheckCircle2, HelpCircle } from 'lucide-react';
import { submitCustomerInteraction } from '../services/customerInteractionSubmission';
import {
  SYSTEM_CTA_IDS,
  SYSTEM_FORM_IDS,
  type ConsultationModalSourceContext,
} from '../../shared/customerInteractionContract';
import { useI18n } from '@/shared/i18n';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';

interface ConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  hotline?: string;
  sourceContext?: ConsultationModalSourceContext;
}

const CONSULTATION_NEEDS_EN = [
  'Product & Solution Pricing Consultation',
  'Download Software & Request Trial',
  'Purchase Software License / Equipment',
  'Digital Transformation & BIM Consultation',
  'Training & Technical Support',
  'Other Inquiry',
] as const;

const CONSULTATION_NEEDS_VI = [
  'Tư vấn báo giá sản phẩm & giải pháp',
  'Tải phần mềm & dùng thử',
  'Đăng ký mua bản quyền / thiết bị',
  'Tư vấn chuyển đổi số & BIM',
  'Đào tạo & Hỗ trợ kỹ thuật',
  'Nhu cầu khác',
] as const;

export const ConsultationModal = ({ isOpen, onClose, hotline = '024 3976 1381', sourceContext }: ConsultationModalProps) => {
  const { t, locale } = useI18n();

  const consultationNeedsList = React.useMemo(
    () => (locale === 'en' ? CONSULTATION_NEEDS_EN : CONSULTATION_NEEDS_VI),
    [locale]
  );

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    consultationNeed: consultationNeedsList[0] as string,
    message: '',
    consent: false,
  });

  React.useEffect(() => {
    setFormData((prev) => {
      const targetList = locale === 'en' ? CONSULTATION_NEEDS_EN : CONSULTATION_NEEDS_VI;
      const otherList = locale === 'en' ? CONSULTATION_NEEDS_VI : CONSULTATION_NEEDS_EN;
      if ((targetList as readonly string[]).includes(prev.consultationNeed)) return prev;
      const idx = (otherList as readonly string[]).indexOf(prev.consultationNeed);
      return {
        ...prev,
        consultationNeed: idx >= 0 && targetList[idx] ? targetList[idx] : targetList[0],
      };
    });
  }, [locale]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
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
    const lang = locale === 'en' ? 'en' : 'vi';
    const newErrors: Record<string, string> = {};
    const nameErr = validateFullName(formData.name, lang);
    if (nameErr) newErrors.name = nameErr;
    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) newErrors.phone = phoneErr;
    const emailErr = validateEmail(formData.email, lang, false);
    if (emailErr) newErrors.email = emailErr;
    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) newErrors.consent = consentErr;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const formName =
        sourceContext?.formName ||
        (locale === 'en' ? 'Consultation Request' : 'Đăng ký tư vấn');
      await submitCustomerInteraction({
        formId: sourceContext?.formId || SYSTEM_FORM_IDS.homeConsultation,
        formName,
        values: formData,
        source: enrichSubmissionSource({
          pageType: sourceContext?.pageType || 'global',
          pageId: sourceContext?.pageId || 'consultation-modal',
          pageUrl: typeof window !== 'undefined' ? window.location.pathname : '/',
          pageTitle: typeof document !== 'undefined' ? document.title : 'CIC',
          placementKey: sourceContext?.placementKey || 'global.consultation_modal',
          ctaId: sourceContext?.ctaId || SYSTEM_CTA_IDS.contact,
          ctaName: sourceContext?.ctaName || (locale === 'en' ? 'Request Consultation' : 'Đăng ký tư vấn'),
        }),
      });
      setFormData({
        name: '',
        phone: '',
        email: '',
        consultationNeed: consultationNeedsList[0],
        message: '',
        consent: false,
      });
      onClose();
      navigateToThankYou(locale === 'en' ? 'en' : 'vi');
    } catch (err) {
      setSubmitError(t.contact.errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="consultation-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative w-full max-w-xl bg-white border border-slate-200 shadow-2xl overflow-hidden z-10 my-8 rounded-[12px]"
          >
            {/* Top decorative line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              title={t.common.close}
              aria-label={t.common.close}
            >
              <X size={20} />
            </button>

            <div className="p-6 md:p-8">
              {isSuccess ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 size={36} />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {t.contact.successTitle}
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    {t.contact.successMessage}
                  </p>
                  <div className="pt-4">
                    <button
                      onClick={() => {
                        setIsSuccess(false);
                        onClose();
                      }}
                      className="px-6 py-2.5 bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-lg hover:bg-orange-700 transition-all shadow-md cursor-pointer"
                    >
                      {t.common.close}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-6 space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-600 text-xs font-black uppercase tracking-wider rounded-[6px]">
                      <HelpCircle size={14} />
                      {t.header.consultationCta}
                    </div>
                    <h2 id="consultation-modal-title" className="text-2xl font-bold text-slate-900 tracking-tight">
                      {t.contact.modalConsultationTitle}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      {t.contact.modalConsultationSubtitle}
                    </p>
                  </div>

                  {submitError && (
                    <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
                      {submitError}
                    </div>
                  )}

                  <form noValidate onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Name */}
                      <div>
                        <label htmlFor="consultation-name" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          {t.contact.nameLabel} <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <User size={16} />
                          </div>
                          <input
                            id="consultation-name"
                            type="text"
                            value={formData.name}
                            onChange={(e) => {
                              setFormData({ ...formData, name: e.target.value });
                              clearFieldError('name');
                            }}
                            placeholder={t.contact.namePlaceholder}
                            aria-required="true"
                            aria-invalid={!!errors.name}
                            aria-describedby={errors.name ? "consultation-name-error" : undefined}
                            className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 ${
                              errors.name ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-orange-500 focus:ring-orange-500'
                            }`}
                          />
                        </div>
                        <FormFieldError id="consultation-name-error" message={errors.name} />
                      </div>

                      {/* Phone */}
                      <div>
                        <label htmlFor="consultation-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          {t.contact.phoneLabel} <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Phone size={16} />
                          </div>
                          <input
                            id="consultation-phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => {
                              setFormData({ ...formData, phone: e.target.value });
                              clearFieldError('phone');
                            }}
                            placeholder={t.contact.phonePlaceholder}
                            aria-required="true"
                            aria-invalid={!!errors.phone}
                            aria-describedby={errors.phone ? "consultation-phone-error" : undefined}
                            className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 ${
                              errors.phone ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-orange-500 focus:ring-orange-500'
                            }`}
                          />
                        </div>
                        <FormFieldError id="consultation-phone-error" message={errors.phone} />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label htmlFor="consultation-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        {t.contact.emailLabel}
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <Mail size={16} />
                        </div>
                        <input
                          id="consultation-email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => {
                            setFormData({ ...formData, email: e.target.value });
                            clearFieldError('email');
                          }}
                          placeholder={t.contact.emailPlaceholder}
                          aria-invalid={!!errors.email}
                          aria-describedby={errors.email ? "consultation-email-error" : undefined}
                          className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 ${
                            errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-orange-500 focus:ring-orange-500'
                          }`}
                        />
                      </div>
                      <FormFieldError id="consultation-email-error" message={errors.email} />
                    </div>

                    {/* Needs */}
                    <div>
                      <label htmlFor="consultation-need" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        {t.contact.serviceInterestLabel}
                      </label>
                      <select
                        id="consultation-need"
                        value={formData.consultationNeed}
                        onChange={(e) => setFormData({ ...formData, consultationNeed: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 bg-white"
                      >
                        {consultationNeedsList.map((need, idx) => (
                          <option key={idx} value={need}>{need}</option>
                        ))}
                      </select>
                    </div>

                    {/* Message */}
                    <div>
                      <label htmlFor="consultation-message" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        {t.contact.messageLabel}
                      </label>
                      <div className="relative">
                        <div className="absolute top-2.5 left-3 pointer-events-none text-slate-400">
                          <MessageSquare size={16} />
                        </div>
                        <textarea
                          id="consultation-message"
                          rows={3}
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          placeholder={t.contact.messagePlaceholder}
                          className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                      <FormConsentCheckbox
                        id="consultation-consent"
                        checked={formData.consent}
                        onChange={(checked) => {
                          setFormData({ ...formData, consent: checked });
                          clearFieldError('consent');
                        }}
                        error={errors.consent}
                        locale={locale === 'en' ? 'en' : 'vi'}
                        compact
                      />

                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Phone size={14} className="text-orange-600" />
                        <span>Hotline: <strong className="text-slate-800">{hotline}</strong></span>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full sm:w-auto px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <span>{t.contact.submittingButton}</span>
                        ) : (
                          <>
                            <Send size={14} />
                            <span>{t.contact.submitButton}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
