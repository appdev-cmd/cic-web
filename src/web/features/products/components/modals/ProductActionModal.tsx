'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Download, Loader2 } from 'lucide-react';
import { Product } from '@shared/types';
import { submitCustomerInteractionAction } from '@/features/contact/server/actions';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { useI18n } from '@/shared/i18n';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';

export type ProductModalType = 'contact' | 'buy' | 'download';

interface ProductActionModalProps {
  modalType: ProductModalType | null;
  activeProduct: Product | null;
  onClose: () => void;
  onTabChange: (type: ProductModalType) => void;
}

const getProductType = (product: Product): string => {
  return product.productType ?? '';
};

export function ProductActionModal({
  modalType,
  activeProduct,
  onClose,
  onTabChange,
}: ProductActionModalProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [downloadFormSubmitted, setDownloadFormSubmitted] = useState(false);
  const [downloadProgress] = useState(0);
  const [downloading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    version: 'v2026-pro',
    notes: '',
    consent: false,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  React.useEffect(() => {
    if (!modalType || !activeProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalType, activeProduct, onClose]);

  if (!modalType || !activeProduct) return null;

  const resetStateForTab = (type: ProductModalType) => {
    setFormSubmitted(false);
    setIsSubmitting(false);
    setSubmitError('');
    setDownloadFormSubmitted(false);
    setFormErrors({});
    setFormData({
      name: '',
      phone: '',
      email: '',
      version: 'v2026-pro',
      notes: '',
      consent: false,
    });
    onTabChange(type);
  };

  const validateForm = () => {
    const lang = isEn ? 'en' : 'vi';
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(formData.name, lang);
    if (nameErr) errors.name = nameErr;

    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) errors.phone = phoneErr;

    const emailErr = validateEmail(formData.email, lang, false);
    if (emailErr) errors.email = emailErr;

    if (modalType === 'download' && !formData.version) {
      errors.version = isEn ? 'Please select a version' : 'Vui lòng chọn phiên bản';
    }

    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) errors.consent = consentErr;

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleDownloadFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;
    setSubmitError('');
    setIsSubmitting(true);
    try {
      const formName = isEn ? 'Product download request' : 'Yêu cầu tải sản phẩm';
      await submitCustomerInteractionAction({
        formId: SYSTEM_FORM_IDS.productTrial,
        formName,
        values: {
          ...formData,
          productId: activeProduct.id,
          productName: activeProduct.name,
          requestType: 'download',
          message: formData.notes,
        },
        source: enrichSubmissionSource({
          pageType: 'product',
          pageId: String(activeProduct.id),
          pageUrl: typeof window !== 'undefined' ? window.location.pathname : '',
          pageTitle: activeProduct.name,
          placementKey: 'product.trial_modal',
          ctaId: SYSTEM_CTA_IDS.productTrial,
          ctaName: isEn ? 'Download Trial' : 'Tải bản dùng thử',
        }),
      });
      onClose();
      navigateToThankYou(isEn ? 'en' : 'vi');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : (isEn ? 'Unable to submit download request. Please try again.' : 'Không thể gửi yêu cầu tải. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;
    setSubmitError('');
    setIsSubmitting(true);
    try {
      const formName =
        modalType === 'contact'
          ? (isEn ? 'Product quotation request' : 'Yêu cầu báo giá sản phẩm')
          : modalType === 'buy'
          ? (isEn ? 'Product purchase registration' : 'Đăng ký mua sản phẩm')
          : (isEn ? 'Product download request' : 'Yêu cầu tải sản phẩm');
      const mappedFormId =
        modalType === 'contact'
          ? SYSTEM_FORM_IDS.productQuote
          : modalType === 'buy'
          ? SYSTEM_FORM_IDS.productBuy
          : SYSTEM_FORM_IDS.productTrial;
      const mappedCtaId =
        modalType === 'contact'
          ? SYSTEM_CTA_IDS.productQuote
          : modalType === 'buy'
          ? SYSTEM_CTA_IDS.productBuy
          : SYSTEM_CTA_IDS.productTrial;
      const mappedCtaName =
        modalType === 'contact'
          ? (isEn ? 'Get a Quote' : 'Nhận báo giá')
          : modalType === 'buy'
          ? (isEn ? 'Buy License' : 'Đăng ký mua')
          : (isEn ? 'Download Trial' : 'Tải bản dùng thử');
      const mappedPlacement =
        modalType === 'contact'
          ? 'product.quote_modal'
          : modalType === 'buy'
          ? 'product.buy_modal'
          : 'product.trial_modal';

      await submitCustomerInteractionAction({
        formId: mappedFormId,
        formName,
        values: {
          ...formData,
          productId: activeProduct.id,
          productName: activeProduct.name,
          requestType: modalType,
          message: formData.notes,
        },
        source: enrichSubmissionSource({
          pageType: 'product',
          pageId: String(activeProduct.id),
          pageUrl: typeof window !== 'undefined' ? window.location.pathname : '',
          pageTitle: activeProduct.name,
          placementKey: mappedPlacement,
          ctaId: mappedCtaId,
          ctaName: mappedCtaName,
        }),
      });
      onClose();
      navigateToThankYou(isEn ? 'en' : 'vi');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : (isEn ? 'Unable to submit request. Please try again.' : 'Không thể gửi yêu cầu. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 md:p-8">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[-1]"
        />

        {/* Modal Box */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white border border-slate-200 shadow-[0_30px_70px_rgba(0,0,0,0.25)] rounded-2xl w-full max-w-xl p-6 md:p-8 relative z-10 text-slate-900 overflow-y-auto max-h-[92vh] sm:max-h-[94vh] custom-scrollbar focus:outline-none"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 transition-colors z-30 rounded-lg focus-visible:ring-2 focus-visible:ring-orange-500"
            title={isEn ? 'Close' : 'Đóng'}
            aria-label={isEn ? 'Close' : 'Đóng'}
          >
            <X size={20} />
          </button>

          {/* Modal Tabs */}
          <div className="flex border-b border-slate-200 mb-6 mt-2" role="tablist" aria-label={isEn ? 'Action Options' : 'Tùy chọn thao tác'}>
            <button
              type="button"
              role="tab"
              aria-selected={modalType === 'contact'}
              onClick={() => resetStateForTab('contact')}
              className={`flex-1 pb-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                modalType === 'contact'
                  ? 'border-orange-600 text-orange-600 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {isEn ? 'Consultation Request' : 'Yêu cầu tư vấn'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modalType === 'buy'}
              onClick={() => resetStateForTab('buy')}
              className={`flex-1 pb-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                modalType === 'buy'
                  ? 'border-orange-600 text-orange-600 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {getProductType(activeProduct) === 'Thiết bị'
                ? (isEn ? 'Purchase Equipment' : 'Đăng ký mua')
                : (isEn ? 'Buy License' : 'Mua bản quyền')}
            </button>
            {getProductType(activeProduct) !== 'Thiết bị' && (
              <button
                type="button"
                role="tab"
                aria-selected={modalType === 'download'}
                onClick={() => resetStateForTab('download')}
                className={`flex-1 pb-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  modalType === 'download'
                    ? 'border-orange-600 text-orange-600 font-black'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                {isEn ? 'Download Software' : 'Tải phần mềm'}
              </button>
            )}
          </div>

          {/* Selected Product Banner */}
          <div className="p-3.5 bg-slate-50 border-l-4 border-orange-600 mb-6 rounded-r-[8px] flex items-center justify-between gap-4">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">
                {isEn ? 'Selected Product' : 'Sản phẩm đang chọn'}
              </span>
              <span id="product-modal-title" className="text-sm font-black text-slate-800">{activeProduct.name}</span>
            </div>
          </div>

          {/* Download Modal Body */}
          {modalType === 'download' && (
            <div>
              {!downloadFormSubmitted ? (
                <form noValidate className="space-y-4" onSubmit={handleDownloadFormSubmit}>
                  {/* Row 1: Họ tên */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-dl-name" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      {isEn ? 'Full Name' : 'Họ tên'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="product-dl-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        clearFieldError('name');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.name}
                      placeholder={isEn ? 'Enter your full name' : 'Nhập họ và tên'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.name ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.name} />
                  </div>

                  {/* Row 2: Số điện thoại */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-dl-phone" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      {isEn ? 'Phone Number' : 'Số điện thoại'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="product-dl-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        clearFieldError('phone');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.phone}
                      placeholder={isEn ? 'Enter your phone number' : 'Nhập số điện thoại'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.phone ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.phone} />
                  </div>

                  {/* Row 3: Email */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-dl-email" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{isEn ? 'Email' : 'Email'}</label>
                    <input
                      id="product-dl-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        clearFieldError('email');
                      }}
                      aria-invalid={!!formErrors.email}
                      placeholder={isEn ? 'Enter your email' : 'Nhập email liên hệ'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.email ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.email} />
                  </div>

                  {/* Row 4: Chọn phiên bản * */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-dl-version" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      {isEn ? 'Select Version' : 'Chọn phiên bản'} <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="product-dl-version"
                      value={formData.version}
                      onChange={(e) => {
                        setFormData({ ...formData, version: e.target.value });
                        clearFieldError('version');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.version}
                      className={`w-full bg-slate-50 border ${
                        formErrors.version ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 rounded-[8px] transition-all cursor-pointer`}
                    >
                      <option value="">{isEn ? '-- Select download version --' : '-- Chọn phiên bản tải về --'}</option>
                      <option value="v2026-pro">{activeProduct.name} v2026.1 (Professional Edition)</option>
                      <option value="v2026-std">{activeProduct.name} v2026.1 (Standard Edition)</option>
                      <option value="v2025-ent">{activeProduct.name} v2025.2 (Enterprise Edition)</option>
                      <option value="v2024-lts">{activeProduct.name} v2024.4 (LTS Stable Edition)</option>
                    </select>
                    <FormFieldError message={formErrors.version} />
                  </div>

                  {/* Row 5: Ghi chú */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{isEn ? 'Notes' : 'Ghi chú'}</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder={isEn ? 'Describe your requirements...' : 'Mô tả nhu cầu của bạn...'}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-orange-600 focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all resize-none"
                    />
                  </div>

                  <FormConsentCheckbox
                    id="product-dl-consent"
                    checked={formData.consent}
                    onChange={(checked) => {
                      setFormData({ ...formData, consent: checked });
                      clearFieldError('consent');
                    }}
                    error={formErrors.consent}
                    locale={isEn ? 'en' : 'vi'}
                    compact
                  />

                  {submitError && <p role="alert" className="text-xs font-bold text-red-600">{submitError}</p>}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="w-full py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-orange-600/20 rounded-[8px] flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" />
                        <span>{isEn ? 'Submitting request...' : 'Đang gửi yêu cầu...'}</span>
                      </>
                    ) : (
                      <span>{isEn ? 'Start Software Download' : 'Bắt đầu tải phần mềm'}</span>
                    )}
                  </button>
                </form>
              ) : (
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-orange-600/10 text-orange-600 flex items-center justify-center mx-auto mb-4 rounded-full">
                    <Download size={32} className={downloading ? 'animate-bounce' : ''} />
                  </div>
                  <h3 className="text-lg font-black uppercase text-slate-950 tracking-tight mb-2">
                    {isEn ? `Download software ${activeProduct.name}` : `Tải phần mềm ${activeProduct.name}`}
                  </h3>

                  {downloading ? (
                    <div className="space-y-4">
                      <p className="text-xs text-slate-500 font-medium">
                        {isEn ? 'Preparing trial package, guides and documents...' : 'Đang chuẩn bị bộ cài dùng thử, brochure hướng dẫn và tài liệu đi kèm...'}
                      </p>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden relative">
                        <div
                          style={{ width: `${downloadProgress}%` }}
                          className="h-full bg-orange-600 transition-all duration-150 rounded-full"
                        />
                      </div>
                      <span className="text-xs font-sans font-black text-slate-700">{downloadProgress}%</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm font-bold text-emerald-700">
                        {isEn ? 'Download request recorded. CIC will review and send the installer to your email.' : 'Đã ghi nhận yêu cầu tải. CIC sẽ kiểm tra và gửi bộ cài phù hợp tới bạn.'}
                      </p>
                      <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-slate-950 hover:bg-orange-600 text-white text-xs font-black uppercase tracking-widest transition-colors rounded-[8px]"
                      >
                        {isEn ? 'Close Window' : 'Đóng cửa sổ'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contact & Buy Modals Body */}
          {(modalType === 'contact' || modalType === 'buy') && (
            <div>
              {formSubmitted ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6 space-y-4">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto rounded-full">
                    <Check size={24} />
                  </div>
                  <h4 className="text-lg font-black uppercase text-slate-950 tracking-tight">
                    {isEn ? 'Request Submitted Successfully!' : 'Gửi thông tin thành công!'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed font-bold">
                    {isEn
                      ? 'Thank you for your interest. Our sales and engineering specialists will contact you within 1 business hour.'
                      : 'Cảm ơn bạn đã quan tâm. Đại diện kinh doanh và bộ phận kỹ thuật của chúng tôi sẽ liên hệ lại với bạn trong vòng 1 giờ làm việc.'}
                  </p>
                  <button
                    onClick={onClose}
                    className="mt-2 px-6 py-2.5 bg-slate-950 hover:bg-orange-600 text-white text-xs font-black uppercase tracking-widest transition-colors rounded-[8px]"
                  >
                    {isEn ? 'Close' : 'Đóng'}
                  </button>
                </motion.div>
              ) : (
                <form noValidate className="space-y-4" onSubmit={handleFormSubmit}>
                  {/* Row 1: Họ tên */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-act-name" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      {isEn ? 'Full Name' : 'Họ tên'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="product-act-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        clearFieldError('name');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.name}
                      placeholder={isEn ? 'Enter your full name' : 'Nhập họ và tên'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.name ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.name} />
                  </div>

                  {/* Row 2: Số điện thoại */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-act-phone" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      {isEn ? 'Phone Number' : 'Số điện thoại'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="product-act-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        clearFieldError('phone');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.phone}
                      placeholder={isEn ? 'Enter your phone number' : 'Nhập số điện thoại'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.phone ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.phone} />
                  </div>

                  {/* Row 3: Email */}
                  <div className="space-y-1.5">
                    <label htmlFor="product-act-email" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{isEn ? 'Email' : 'Email'}</label>
                    <input
                      id="product-act-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        clearFieldError('email');
                      }}
                      aria-invalid={!!formErrors.email}
                      placeholder={isEn ? 'Enter your email' : 'Nhập email liên hệ'}
                      className={`w-full bg-slate-50 border ${
                        formErrors.email ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-600'
                      } focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all`}
                    />
                    <FormFieldError message={formErrors.email} />
                  </div>

                  {/* Row 4: Ghi chú */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{isEn ? 'Notes' : 'Ghi chú'}</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder={isEn ? 'Describe your requirements...' : 'Mô tả nhu cầu của bạn...'}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-orange-600 focus:outline-none focus:bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 rounded-[8px] transition-all resize-none"
                    />
                  </div>

                  <FormConsentCheckbox
                    id="product-act-consent"
                    checked={formData.consent}
                    onChange={(checked) => {
                      setFormData({ ...formData, consent: checked });
                      clearFieldError('consent');
                    }}
                    error={formErrors.consent}
                    locale={isEn ? 'en' : 'vi'}
                    compact
                  />

                  {submitError && <p role="alert" className="text-xs font-bold text-red-600">{submitError}</p>}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="w-full py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-orange-600/20 rounded-[8px] flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" />
                        <span>{isEn ? 'Submitting request...' : 'Đang gửi yêu cầu...'}</span>
                      </>
                    ) : (
                      <span>
                        {modalType === 'contact'
                          ? (isEn ? 'Request Quotation' : 'Gửi yêu cầu báo giá')
                          : (isEn ? 'Register Now' : 'Đăng ký ngay')}
                      </span>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
