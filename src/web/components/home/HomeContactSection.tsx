/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Mail, ShieldCheck } from 'lucide-react';
import { submitCustomerInteraction } from '../../services/customerInteractionSubmission';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '../../../shared/customerInteractionContract';
import { sanitizeHtmlContent, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { Reveal } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';

function formatContactHeadingHtml(rawTitle?: string): string {
  if (!rawTitle) {
    return 'Sẵn sàng kiến tạo <br /> <span class="text-orange-600">Tương lai số</span>';
  }
  if (/<[a-z][\s\S]*>/i.test(rawTitle)) {
    return sanitizeHtmlContent(rawTitle);
  }
  for (const kw of ['Tương lai số', 'the Digital Future', 'Digital Future']) {
    if (rawTitle.includes(kw)) {
      const [before] = rawTitle.split(kw);
      return `${sanitizeInlineTextHtml(before ?? '')}<br /> <span class="text-orange-600">${kw}</span>`;
    }
  }
  return sanitizeInlineTextHtml(rawTitle);
}
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import { validateConsent, validateFullName, validatePhone } from '@/shared/lib/form-validation';

interface HomeContactSectionProps {
  contactCta?: {
    title?: string;
    description?: string;
    phone?: string;
    email?: string;
    submitLabel?: string;
    formId?: string;
  };
}

export const HomeContactSection: React.FC<HomeContactSectionProps> = ({ contactCta }) => {
  const { locale } = useI18n();
  const { settings } = usePublicSettings();
  const isEn = locale === 'en';
  const resolvedPhone =
    contactCta?.phone?.trim() || settings?.values?.tel?.trim() || '024 3976 1381';
  const resolvedEmail =
    contactCta?.email?.trim() ||
    settings?.values?.public_email?.trim() ||
    settings?.values?.admin_email?.trim() ||
    'info@cic.com.vn';
  const resolvedFormId = contactCta?.formId?.trim() || SYSTEM_FORM_IDS.homeContact;
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [interestService, setInterestService] = useState(
    isEn ? 'Licensed Engineering Software' : 'Phần mềm kỹ thuật bản quyền'
  );
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const lang = isEn ? 'en' : 'vi';
    const nextErrors: Record<string, string> = {};
    const nameErr = validateFullName(fullName, lang);
    if (nameErr) nextErrors.fullName = nameErr;
    const phoneErr = validatePhone(phoneNumber, lang, true);
    if (phoneErr) nextErrors.phoneNumber = phoneErr;
    const consentErr = validateConsent(consent, lang);
    if (consentErr) nextErrors.consent = consentErr;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const trimmedName = fullName.trim();
    const trimmedPhone = phoneNumber.trim();

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await submitCustomerInteraction({
        formId: resolvedFormId,
        formName: isEn ? 'Homepage Consultation' : 'Tư vấn trang chủ',
        values: {
          fullName: trimmedName,
          phoneNumber: trimmedPhone,
          interestService,
          message: message.trim(),
          consent: true,
        },
        source: enrichSubmissionSource({
          pageType: 'home',
          pageId: 'home',
          pageUrl: typeof window !== 'undefined' ? window.location.pathname : '/',
          pageTitle: typeof document !== 'undefined' ? document.title : 'Trang chủ',
          placementKey: 'home.contact_section',
          ctaId: SYSTEM_CTA_IDS.homeContact,
          ctaName: isEn ? 'Submit Inquiry Now' : 'Gửi thông tin ngay',
        }),
      });

      setFormSubmitted(true);
      setFullName('');
      setPhoneNumber('');
      setMessage('');
      setConsent(false);
      setFieldErrors({});
      navigateToThankYou(isEn ? 'en' : 'vi');
    } catch (err: any) {
      console.error('Error submitting consultation:', err);
      setErrorMessage(err?.message || (isEn ? 'An error occurred while sending your request. Please try again.' : 'Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section data-page-builder-section-key="home.contact_cta" id="contact" className="py-10 sm:py-12 border-t border-slate-200/60 bg-slate-100/40 overflow-hidden relative z-10">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-orange-600 opacity-5 blur-[150px] rounded-full translate-x-1/2 -translate-y-1/2"></div>
      </div>
      
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <Reveal variant="left" distance="md">
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className="text-3xl md:text-5xl font-black text-slate-950 mb-5 leading-[1.1] tracking-tighter"
              dangerouslySetInnerHTML={{ __html: formatContactHeadingHtml(contactCta?.title) }}
            />
            <p
              data-page-builder-config-path={JSON.stringify(['description'])}
              className="text-slate-600 text-base mb-10 max-w-xl font-medium leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeInlineTextHtml(
                  contactCta?.description ||
                    (isEn
                      ? 'Our team of engineering specialists is ready to listen and deliver tailored technology solutions for your enterprise.'
                      : 'Đội ngũ chuyên gia của chúng tôi luôn sẵn sàng lắng nghe và cung cấp những giải pháp công nghệ tối ưu nhất cho doanh nghiệp của bạn.')
                ),
              }}
            />
            
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-[8px] bg-white border border-slate-200/80 flex items-center justify-center text-slate-950 flex-shrink-0 shadow-xs">
                  <Phone size={24} />
                </div>
                <div>
                  <div className="text-slate-500 font-black uppercase text-[10px] tracking-widest mb-1">{isEn ? 'Consultation Hotline' : 'Hotline tư vấn'}</div>
                  <div className="text-xl text-slate-950 font-black">{resolvedPhone}</div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-[8px] bg-white border border-slate-200/80 flex items-center justify-center text-slate-950 flex-shrink-0 shadow-xs">
                  <Mail size={24} />
                </div>
                <div>
                  <div className="text-slate-500 font-black uppercase text-[10px] tracking-widest mb-1">{isEn ? 'Contact Email' : 'Email liên hệ'}</div>
                  <div className="text-xl text-slate-950 font-black">{resolvedEmail}</div>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal
            variant="right"
            distance="md"
            delay={0.18}
            className="bg-white rounded-[10px] p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] border border-slate-200/80 relative"
          >
            <h3 className="text-2xl font-black text-slate-950 mb-8">{isEn ? 'Request a Consultation' : 'Gửi yêu cầu tư vấn'}</h3>
            
            <AnimatePresence>
              {formSubmitted ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-8 text-center z-10"
                >
                  <div className="w-16 h-16 bg-orange-100 text-orange-600 flex items-center justify-center rounded-full mb-6">
                    <ShieldCheck size={32} />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-2 uppercase">{isEn ? 'Submitted Successfully!' : 'Gửi thông tin thành công!'}</h4>
                  <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
                    {isEn
                      ? 'Thank you for your inquiry. Our engineering experts will contact you within 24 business hours.'
                      : 'Cảm ơn bạn đã gửi yêu cầu. Đội ngũ chuyên gia của CIC sẽ liên hệ lại với bạn trong vòng 24 giờ làm việc.'}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <form noValidate className="space-y-6" onSubmit={handleContactSubmit}>
              {errorMessage && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-lg">
                  {errorMessage}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <label htmlFor="home-contact-name" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">
                    {isEn ? 'Full Name' : 'Họ tên'} <span className="text-orange-600">*</span>
                  </label>
                  <input 
                    id="home-contact-name"
                    type="text" 
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    aria-required="true"
                    aria-invalid={!!fieldErrors.fullName}
                    aria-describedby={fieldErrors.fullName ? 'home-contact-name-error' : undefined}
                    className={`w-full bg-slate-50 border rounded-lg px-6 py-4 text-sm focus:outline-none focus:ring-2 transition-all font-bold ${
                      fieldErrors.fullName
                        ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                        : 'border-slate-200 focus:ring-orange-500 focus:border-orange-500'
                    }`} 
                    placeholder={isEn ? 'Enter your full name' : 'Nhập họ và tên'} 
                  />
                  <FormFieldError id="home-contact-name-error" message={fieldErrors.fullName} className="ml-1" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="home-contact-phone" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">
                    {isEn ? 'Phone Number' : 'Số điện thoại'} <span className="text-orange-600">*</span>
                  </label>
                  <input 
                    id="home-contact-phone"
                    type="tel" 
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      clearFieldError('phoneNumber');
                    }}
                    aria-required="true"
                    aria-invalid={!!fieldErrors.phoneNumber}
                    aria-describedby={fieldErrors.phoneNumber ? 'home-contact-phone-error' : undefined}
                    className={`w-full bg-slate-50 border rounded-lg px-6 py-4 text-sm focus:outline-none focus:ring-2 transition-all font-bold ${
                      fieldErrors.phoneNumber
                        ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                        : 'border-slate-200 focus:ring-orange-500 focus:border-orange-500'
                    }`} 
                    placeholder={isEn ? 'Enter your phone number' : 'Nhập số điện thoại'} 
                  />
                  <FormFieldError id="home-contact-phone-error" message={fieldErrors.phoneNumber} className="ml-1" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">{isEn ? 'Service of Interest' : 'Dịch vụ quan tâm'}</label>
                <select 
                  value={interestService}
                  onChange={(e) => setInterestService(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-lg px-6 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all font-bold cursor-pointer"
                >
                  <option>{isEn ? 'Licensed Engineering Software' : 'Phần mềm kỹ thuật bản quyền'}</option>
                  <option>{isEn ? 'Equipment & IoT' : 'Thiết bị & IoT'}</option>
                  <option>BIM/Digital Twins</option>
                  <option>{isEn ? 'Digital Transformation & Net Zero' : 'Chuyển đổi số & Net Zero'}</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">{isEn ? 'Message' : 'Nội dung'}</label>
                <textarea 
                  rows={4} 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-lg px-6 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all font-bold resize-none" 
                  placeholder={isEn ? 'Describe your requirements...' : 'Mô tả nhu cầu của bạn...'}
                />
              </div>
              <FormConsentCheckbox
                id="home-contact-consent"
                checked={consent}
                onChange={(checked) => {
                  setConsent(checked);
                  clearFieldError('consent');
                }}
                error={fieldErrors.consent}
                locale={isEn ? 'en' : 'vi'}
              />
              <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full py-4 bg-orange-600 text-white rounded-[8px] font-black uppercase tracking-widest text-xs btn-modern-interaction shadow-xl shadow-orange-600/20 cursor-pointer ${
                  isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {isSubmitting ? (isEn ? 'Submitting...' : 'Đang gửi...') : contactCta?.submitLabel || (isEn ? 'Submit Request' : 'Gửi thông tin ngay')}
              </button>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
