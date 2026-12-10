'use client';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, FormEvent } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { CIC_EASE, MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle2, 
  Phone, 
  Mail, 
  ChevronRight, 
  Briefcase, 
  Send, 
  Building2, 
  Check,
  Search,
  X,
  ChevronLeft,
  SlidersHorizontal,
  ExternalLink,
  ShieldCheck,
  Award,
  Sparkles,
  MessageSquare,
  Filter
} from 'lucide-react';
import { getServicesData } from '../features/services/servicesData';
import type { ServiceDetail } from '../features/services/types';
import { getProductsData } from '../features/products/productsData';
import { Product } from '@shared/types';
import { submitCustomerInteractionAction } from '@/features/contact/server/actions';
import { useI18n } from '@/shared/i18n';
import { Loader2 } from 'lucide-react';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/shared/lib/form-validation';

interface ServicesViewProps {
  key?: string | number;
  initialServiceId?: string | null;
  onNavigateHome?: () => void;
  onOpenConsultation?: () => void;
  previewService?: ServiceDetail;
  services?: ServiceDetail[];
  products?: Product[];
  onNavigateToService?: (id: string) => void;
  onNavigateToList?: () => void;
}

import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { cleanServiceHtml as cleanCmsHtml } from '../features/services/cleanServiceHtml';

const getServiceExcerpt = (service: ServiceDetail): string => {
  if (service.shortDesc && service.shortDesc.trim().length > 15) {
    return service.shortDesc.trim();
  }
  if (service.htmlContent) {
    const cleanText = service.htmlContent
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanText.length > 20) {
      return cleanText.slice(0, 160) + '...';
    }
  }
  return service.tagline || service.title;
};

export const ServicesView = ({ initialServiceId = null, onNavigateHome, previewService, services, products, onNavigateToService, onNavigateToList }: ServicesViewProps) => {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const servicesData = useMemo(() => {
    const source = services ?? getServicesData().services;
    return previewService ? [previewService, ...source.filter((item) => item.id !== previewService.id)] : source;
  }, [previewService, services]);
  const staticProducts = useMemo(getProductsData, []);
  const productsData = products ?? staticProducts.products;
  const [activeServiceId, setActiveServiceId] = useState<string | null>(initialServiceId);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    fullname: '',
    phone: '',
    email: '',
    service: 'Tư vấn BIM',
    notes: '',
    consent: false,
  });

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // 4 equal size white blocks per page as requested

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const activeService = servicesData.find(s => s.id === activeServiceId);

  // Hide broken inline images cleanly instead of swapping in an unrelated default image
  useEffect(() => {
    if (activeService) {
      const timer = setTimeout(() => {
        const images = document.querySelectorAll('.service-cms-content img');
        images.forEach((img) => {
          const htmlImg = img as HTMLImageElement;
          htmlImg.onerror = () => {
            htmlImg.onerror = null;
            htmlImg.style.display = 'none';
          };
        });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [activeService, productsData]);

  const filteredServices = servicesData.filter(service => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      service.title.toLowerCase().includes(query) ||
      service.shortDesc.toLowerCase().includes(query) ||
      (service.tagline || '').toLowerCase().includes(query) ||
      (service.category || '').toLowerCase().includes(query)
    );
  });

  const totalItems = filteredServices.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedServices = filteredServices.slice(startIndex, startIndex + itemsPerPage);

  // Watch for external initial ID updates
  useEffect(() => {
    setActiveServiceId(initialServiceId);
  }, [initialServiceId]);

  // Related products modal state
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);

  const currentRelatedProducts = useMemo(() => {
    if (!activeService) return [];
    if (activeService.relatedProductIds && activeService.relatedProductIds.length > 0) {
      return productsData.filter(p => activeService.relatedProductIds!.includes(p.id));
    }
    return products ? [] : productsData.slice(0, 4);
  }, [activeService, productsData, products]);

  const relatedServices = useMemo(() => {
    if (!activeService) return [];
    const sameCategory = servicesData.filter(s => s.id !== activeService.id && s.category === activeService.category);
    const otherServices = servicesData.filter(s => s.id !== activeService.id && s.category !== activeService.category);
    return [...sameCategory, ...otherServices].slice(0, 3);
  }, [activeService, servicesData]);

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const lang = locale === 'en' ? 'en' : 'vi';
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

    const trimmedName = formData.fullname.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedEmail = formData.email.trim();

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const pageTitle = activeService ? activeService.title : 'Danh mục dịch vụ';
      const pageId = activeService ? activeService.id : 'catalog';
      const pageUrl = typeof window !== 'undefined' ? window.location.href : '/services';
      const formName = activeService ? `Tư vấn Dịch vụ: ${activeService.title}` : 'Đăng ký Tư vấn & Demo Dịch vụ';

      await submitCustomerInteractionAction({
        formId: 'services_consultation',
        formName,
        values: {
          fullname: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail,
          service: formData.service || (activeService ? activeService.title : 'Tư vấn chung'),
          notes: formData.notes,
          consent: true,
        },
        source: enrichSubmissionSource({
          pageType: activeService ? 'service_detail' : 'services_catalog',
          pageId,
          pageUrl,
          pageTitle,
          ctaId: 'services_form_submit',
          ctaName: 'Gửi Yêu Cầu Tư Vấn',
        }),
      });

      setFormSubmitted(true);
      setFormData({
        fullname: '',
        phone: '',
        email: '',
        service: activeService?.title || 'Tư vấn BIM',
        notes: '',
        consent: false,
      });
      setFieldErrors({});
      navigateToThankYou(lang);
    } catch (err: any) {
      console.error('[ServicesView] Submit error:', err);
      setSubmitError(err?.message || 'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleServiceSelect = (id: string) => {
    setActiveServiceId(id);
    onNavigateToService?.(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderConsultationCard = (variant: 'catalog' | 'detail') => {
    const idPrefix = variant === 'catalog' ? 'service-cat' : 'service-detail';
    const baseInputClass =
      'w-full bg-slate-50/50 border rounded-lg px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-colors';
    const normalInputClass = `${baseInputClass} border-slate-200 hover:border-slate-300 focus:border-orange-500 focus:ring-orange-500/15`;
    const errorInputClass = `${baseInputClass} border-red-500 focus:border-red-500 focus:ring-red-500/15`;

    return (
      <div
        id={variant === 'detail' ? 'consultation-form' : undefined}
        className={`bg-white text-slate-900 rounded-xl border border-slate-200/80 p-4${
          variant === 'detail' ? ' scroll-mt-28' : ''
        }`}
      >
        <div className="pb-2.5 mb-3 border-b border-slate-100">
          <h3 className="text-[15px] font-bold text-slate-800 tracking-tight leading-snug">
            {variant === 'catalog'
              ? isEn
                ? 'Request Consultation & Demo'
                : 'Đăng ký tư vấn & Demo'
              : isEn
              ? 'Consult Suitable Solution'
              : 'Tư vấn giải pháp phù hợp'}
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
              <label htmlFor={`${idPrefix}-fullname`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isEn ? 'Full name' : 'Họ và tên'} <span className="text-red-500">*</span>
              </label>
              <input
                id={`${idPrefix}-fullname`}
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
              <label htmlFor={`${idPrefix}-phone`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isEn ? 'Phone number' : 'Số điện thoại'} <span className="text-red-500">*</span>
              </label>
              <input
                id={`${idPrefix}-phone`}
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
              <label htmlFor={`${idPrefix}-email`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isEn ? 'Email' : 'Email'}
              </label>
              <input
                id={`${idPrefix}-email`}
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

            {variant === 'catalog' && (
              <div>
                <label htmlFor={`${idPrefix}-service`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isEn ? 'Service of interest' : 'Dịch vụ quan tâm'}
                </label>
                <select
                  id={`${idPrefix}-service`}
                  value={formData.service}
                  onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                  className={`${normalInputClass} cursor-pointer`}
                >
                  {servicesData.map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor={`${idPrefix}-notes`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                {variant === 'catalog'
                  ? isEn
                    ? 'Request details'
                    : 'Nội dung yêu cầu'
                  : isEn
                  ? 'Request details'
                  : 'Ghi chú nhu cầu'}
              </label>
              <textarea
                id={`${idPrefix}-notes`}
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder={isEn ? 'Describe your requirements...' : 'Mô tả nhu cầu của bạn...'}
                className={`${normalInputClass} resize-none min-h-[52px]`}
              />
            </div>

            <FormConsentCheckbox
              id={`${idPrefix}-consent`}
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
                  <span>
                    {variant === 'catalog'
                      ? isEn
                        ? 'Submit Consultation Request'
                        : 'Gửi yêu cầu tư vấn'
                      : isEn
                      ? 'Request Consultation'
                      : 'Đăng ký tư vấn'}
                  </span>
                  <Send size={13} />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <a
            href="tel:02439761381"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-orange-600 transition-colors"
          >
            <Phone size={12} className="text-orange-600 shrink-0" />
            <span>024 3976 1381</span>
          </a>
          <a
            href="mailto:info@cic.com.vn"
            className="inline-flex items-center gap-1.5 font-medium text-slate-500 hover:text-orange-600 transition-colors"
          >
            <Mail size={12} className="text-orange-600 shrink-0" />
            <span>info@cic.com.vn</span>
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pt-8 pb-20 relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        <AnimatePresence mode="wait">
          {!activeService ? (
            /* ============================================================== */
            /* 1. CATALOG PAGE (TRANG DANH MỤC DỊCH VỤ & GIẢI PHÁP)           */
            /* ============================================================== */
            <motion.div
              key="catalog"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
              className="space-y-12"
            >
              {/* Header section */}
              <Reveal trigger="mount" variant="left" distance="sm" className="border-l-4 border-orange-600 pl-6 space-y-2">
                <h1 className="text-3xl md:text-4xl font-bold text-[#444] dark:text-white uppercase tracking-tight">
                  {isEn ? 'TECHNOLOGY SOLUTIONS & SERVICES' : 'GIẢI PHÁP & DỊCH VỤ CÔNG NGHỆ'}
                </h1>
                <p className="max-w-4xl text-sm leading-relaxed text-slate-600">
                  {isEn
                    ? 'Drive digital transformation with strategic consulting and cutting-edge engineering from CIC. Connecting traditional infrastructure with future-ready innovation across 5,000+ national projects.'
                    : 'Thúc đẩy chuyển đổi số với tư vấn chiến lược và kỹ thuật công nghệ tiên tiến từ CIC. Chúng tôi kết nối giữa hạ tầng truyền thống và đổi mới sáng tạo sẵn sàng cho tương lai, đồng hành cùng hơn 5.000+ dự án cấp quốc gia.'}
                </p>
              </Reveal>

              {/* MAIN LAYOUT WITH SIDEBAR (TƯƠNG TỰ FORMAT TRANG SẢN PHẨM) */}
              <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_312px] lg:gap-7 space-y-8 lg:space-y-0">
                
                {/* COLUMN LEFT: SERVICES LIST (CÁC BLOCK TRẮNG ĐỒNG NHẤT SIZE) */}
                <div className="space-y-8 min-w-0">
                  
                  {/* Search Bar & Counter */}
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <div className="relative flex items-center w-full sm:max-w-md">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                        <Search className="text-slate-400" size={16} />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={isEn ? "Search services, solutions..." : "Tìm kiếm dịch vụ, giải pháp..."}
                        className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-colors rounded-[10px]"
                      />
                      {searchQuery && (
                        <button 
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label={isEn ? "Clear search content" : "Xóa nội dung tìm kiếm"}
                          className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 shrink-0">
                      <SlidersHorizontal size={14} className="text-orange-600" />
                      <span>
                        {isEn
                          ? `Showing ${filteredServices.length} of ${servicesData.length} services`
                          : `Hiển thị ${filteredServices.length} trên ${servicesData.length} dịch vụ`}
                      </span>
                    </div>
                  </div>

                  {/* GRID 4 BLOCK TRẮNG ĐỒNG NHẤT SIZE */}
                  {paginatedServices.length === 0 ? (
                    <div className="text-center py-16 bg-white border border-slate-200/90 rounded-[14px] p-8 space-y-4">
                      <p className="text-slate-400 font-bold text-sm">
                        {isEn
                          ? (searchQuery ? `No services found matching "${searchQuery}".` : 'No services found.')
                          : (searchQuery ? `Không tìm thấy dịch vụ nào phù hợp với từ khóa "${searchQuery}".` : 'Không tìm thấy dịch vụ nào.')}
                      </p>
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="px-5 py-2 bg-slate-950 text-white text-xs font-bold uppercase tracking-wider hover:bg-orange-600 transition-all rounded-[8px] cursor-pointer"
                        >
                          {isEn ? 'Clear search' : 'Xóa tìm kiếm'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                      {paginatedServices.map((service, idx) => {
                        const cleanTitle = service.title
                          .replace("Dịch Vụ ", "")
                          .replace("Toàn Diện của CIC – Bứt Phá Chuyển Đổi Số Ngành Xây Dựng", "");

                        const serviceHref = buildPublicDetailHref(locale, 'services', service.slug || service.id);
                        return (
                          <RevealItem
                            as="article"
                            key={service.id}
                            index={idx}
                            columns={2}
                            step={0.1}
                            maxDelay={0.28}
                            variant="up"
                            distance="md"
                            duration={MOTION_DURATION.card}
                            className="bg-transparent border-0 p-0 transition-all duration-300 shadow-none flex flex-col justify-between h-full group cursor-pointer relative"
                          >
                            <div>
                              {/* Uniform Image Banner */}
                              <div className="h-48 sm:h-52 w-full overflow-hidden rounded-[12px] relative mb-4 shrink-0 bg-slate-100">
                                {service.image?.trim() ? (
                                  <img 
                                    src={service.image.trim()} 
                                    alt={service.title} 
                                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" 
                                    referrerPolicy="no-referrer"
                                  />
                                ) : null}
                              </div>

                              {/* Title & Excerpt */}
                              <div className="space-y-2 mb-4">
                                <h2 className="text-base sm:text-lg font-semibold text-[#333] group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                                  <Link href={serviceHref} className="focus:outline-none after:absolute after:inset-0">
                                    {cleanTitle}
                                  </Link>
                                </h2>
                                <p className="text-sm text-slate-600 leading-relaxed font-normal line-clamp-3">
                                  {getServiceExcerpt(service)}
                                </p>
                              </div>
                            </div>

                            {/* Card Footer Action Button */}
                            <div className="pt-3 pr-2 border-t border-slate-200 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-orange-600 group-hover:text-orange-700 transition-colors">
                              <span>{isEn ? 'View Service Details' : 'Xem Chi Tiết Dịch Vụ'}</span>
                              <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-1.5" />
                            </div>
                          </RevealItem>
                        );
                      })}
                    </div>
                  )}

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-12 sm:mt-14">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        const isCurrent = page === currentPage;
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-10 h-10 border flex items-center justify-center text-xs font-bold transition-all rounded-[8px] cursor-pointer ${
                              isCurrent
                                ? 'bg-orange-600 border-orange-600 text-white shadow-sm'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-orange-600 hover:text-orange-600'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      })}

                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="w-10 h-10 border border-slate-200 flex items-center justify-center transition-colors hover:border-orange-600 disabled:opacity-40 disabled:hover:border-slate-200 disabled:cursor-not-allowed bg-white text-slate-700 rounded-[8px] cursor-pointer"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}

                </div>

                {/* COLUMN RIGHT: STICKY SIDEBAR (FORM ĐĂNG KÝ TƯ VẤN & DEMO) */}
                <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start space-y-4">
                  <Reveal trigger="mount" variant="up" distance="sm" delay={0.14}>
                    {renderConsultationCard('catalog')}
                  </Reveal>
                </aside>

              </div>
            </motion.div>
          ) : (
            /* ============================================================== */
            /* 2. DETAIL PAGE (TRANG CHI TIẾT DỊCH VỤ)                        */
            /* ============================================================== */
            <motion.div
              key="detail"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
              className="space-y-8"
            >
              {/* Back Button & Breadcrumbs */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/90 pb-5">
                <button
                  onClick={() => { setActiveServiceId(null); onNavigateToList?.(); }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-800 hover:text-orange-600 hover:border-orange-500 text-xs font-bold uppercase tracking-wider transition-all rounded-[8px] cursor-pointer shadow-xs"
                >
                  <ArrowLeft size={14} /> {isEn ? 'Back to Services Catalog' : 'Trở về danh mục dịch vụ'}
                </button>

                <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                  <span className="hover:text-orange-600 cursor-pointer" onClick={() => onNavigateHome?.()}>
                    {isEn ? 'Home' : 'Trang chủ'}
                  </span>
                  <ChevronRight size={12} />
                  <span className="hover:text-orange-600 cursor-pointer" onClick={() => { setActiveServiceId(null); onNavigateToList?.(); }}>
                    {isEn ? 'Services' : 'Dịch vụ'}
                  </span>
                  <ChevronRight size={12} />
                  <span className="text-slate-800 truncate max-w-[200px]">{activeService?.title}</span>
                </div>
              </div>

              {/* Detail Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_312px] gap-7">
                
                {/* Column Left: Main Content */}
                <Reveal
                  trigger="mount"
                  variant="up"
                  distance="sm"
                  delay={0.06}
                  className="space-y-6 bg-white border border-slate-200/90 p-6 sm:p-8 rounded-[16px] shadow-xs min-w-0"
                >
                  
                  {/* Header Title & Tagline */}
                  <div className="space-y-3 border-b border-slate-100 pb-5">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-snug">
                      {activeService?.title}
                    </h1>
                    {activeService?.tagline && (
                      <p className="text-xs sm:text-sm text-slate-600 font-medium italic leading-relaxed border-l-3 border-orange-500 pl-3 py-0.5 bg-slate-50 rounded-r-md">
                        "{activeService.tagline}"
                      </p>
                    )}
                  </div>

                  {/* Cleaned CMS HTML Content */}
                  {activeService?.htmlContent && (
                    <RichTextContent
                      className="service-cms-content pt-2"
                      html={cleanCmsHtml(activeService.htmlContent)}
                      workspace={isEn ? 'en' : 'vi'}
                    />
                  )}

                </Reveal>

                {/* Column Right: Form & Related Products */}
                <div className="min-w-0 lg:sticky lg:top-24 lg:self-start space-y-4">
                  <Reveal trigger="mount" variant="fade" delay={0.14} className="space-y-4">
                    {renderConsultationCard('detail')}

                    {/* Related Products Widget */}
                    {currentRelatedProducts.length > 0 && (
                      <div className="bg-white border border-slate-200/90 p-5 rounded-[14px] space-y-3.5 shadow-xs">
                        <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                          {isEn ? 'RELATED SOFTWARE SOLUTIONS' : 'SẢN PHẨM PHẦN MỀM LIÊN QUAN'}
                        </h4>

                        <div className="divide-y divide-slate-100">
                          {currentRelatedProducts.map((prod) => (
                            <div 
                              key={prod.id} 
                              onClick={() => setSelectedProductModal(prod)}
                              className="py-2.5 flex gap-3 items-center group cursor-pointer hover:bg-slate-50 transition-colors p-1.5 rounded-[8px]"
                            >
                              <div className="w-12 h-12 shrink-0 bg-slate-100 border border-slate-200 overflow-hidden relative rounded-[6px]">
                                {prod.img?.trim() ? (
                                  <img 
                                    src={prod.img.trim()} 
                                    alt={prod.name} 
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : null}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h5 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                                  {prod.name}
                                </h5>
                                <span className="text-xs text-slate-500 block uppercase font-medium">{prod.brand}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </Reveal>

                </div>

              </div>

              {/* Related Services Section (Dịch vụ liên quan) */}
              {relatedServices.length > 0 && (
                <div className="pt-14 border-t border-slate-200 mt-14 space-y-8">
                  <Reveal variant="up" distance="sm">
                    <h3 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                      {isEn ? 'Related Services' : 'Dịch Vụ Liên Quan'}
                    </h3>
                    <p className="text-sm text-slate-500 font-medium mt-0.5">
                      {isEn
                        ? 'Other prominent engineering and digital transformation packages by CIC'
                        : 'Các gói giải pháp và tư vấn chuyển đổi số kỹ thuật nổi bật khác của CIC'}
                    </p>
                  </Reveal>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                    {relatedServices.map((relService, idx) => {
                      const cleanRelTitle = relService.title
                        .replace("Dịch Vụ ", "")
                        .replace("Toàn Diện của CIC – Bứt Phá Chuyển Đổi Số Ngành Xây Dựng", "");

                      return (
                        <RevealItem
                          key={relService.id}
                          index={idx}
                          columns={3}
                          step={0.1}
                          variant="up"
                          distance="sm"
                          duration={MOTION_DURATION.card}
                          onClick={() => handleServiceSelect(relService.id)}
                          className="bg-white border border-slate-200/90 hover:border-orange-500 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-[14px] group flex flex-col justify-between cursor-pointer relative overflow-hidden"
                        >
                          <div>
                            {/* Uniform Image Banner */}
                            <div className="h-44 w-full overflow-hidden rounded-[10px] relative mb-4 shrink-0 bg-slate-100">
                              {relService.image?.trim() ? (
                                <img 
                                  src={relService.image.trim()} 
                                  alt={relService.title} 
                                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" 
                                  referrerPolicy="no-referrer"
                                />
                              ) : null}
                            </div>

                            {/* Title & Excerpt */}
                            <div className="space-y-2 mb-4">
                              <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                                {cleanRelTitle}
                              </h4>
                              <p className="text-sm text-slate-600 leading-relaxed font-normal line-clamp-3">
                                {getServiceExcerpt(relService)}
                              </p>
                            </div>
                          </div>

                          {/* Card Footer Action Button */}
                          <div className="pt-3 pr-1.5 border-t border-slate-100 flex items-center justify-between text-[13px] font-bold uppercase tracking-wider text-orange-600 group-hover:text-orange-700 transition-colors">
                            <span>{isEn ? 'View Service Details' : 'Xem Chi Tiết Dịch Vụ'}</span>
                            <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-1" />
                          </div>
                        </RevealItem>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Product Detail Modal */}
      {selectedProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 space-y-4 relative shadow-2xl">
            <button 
              onClick={() => setSelectedProductModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="h-40 w-full overflow-hidden rounded-[10px] bg-slate-100 relative">
              {selectedProductModal.img?.trim() ? (
                <img src={selectedProductModal.img.trim()} alt={selectedProductModal.name} className="w-full h-full object-cover" />
              ) : null}
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">{selectedProductModal.brand}</span>
              <h3 className="text-lg font-bold text-slate-950">{selectedProductModal.name}</h3>
              <p className="text-[13px] text-slate-600 leading-relaxed line-clamp-3">{selectedProductModal.description}</p>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => {
                  setSelectedProductModal(null);
                  setFormData(prev => ({
                    ...prev,
                    service: selectedProductModal.name,
                    notes: isEn ? `Interested in product: ${selectedProductModal.name}` : `Quan tâm sản phẩm: ${selectedProductModal.name}`
                  }));
                }}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-[8px] transition-all"
              >
                {isEn ? 'Request product quotation' : 'Yêu cầu báo giá sản phẩm'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
