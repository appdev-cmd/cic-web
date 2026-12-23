'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  Send, 
  CheckCircle, 
  AlertCircle, 
  ChevronRight, 
  ShieldCheck, 
  ExternalLink, 
  Users, 
  Cpu, 
  HelpCircle,
  Building,
  Briefcase,
  Layers,
  Sparkles,
  Search,
  Database,
  Loader2
} from 'lucide-react';
import { productionRenderPolicy, type ContactPageModel, type PageRenderPolicy } from '@shared/page-content/models';
import { AccentHeading } from '@shared/components/Typography';
import { getPublicContactContentFromConfiguration } from '../../shared/configuration/publicWebsiteConfiguration';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { bindElement as bindElementRuntime, type BoundElementProps } from '@shared/visual-editing/bindElement';
import { elementBindingRegistry, type ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import { createCollectionItemPath, createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import { submitCustomerInteraction } from '../services/customerInteractionSubmission';
import { SYSTEM_FORM_IDS } from '../../shared/customerInteractionContract';
import { useI18n } from '@/shared/i18n';
import { CIC_EASE, MOTION_DURATION, Reveal } from '@shared/motion';
import { enrichSubmissionSource, navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
  validateRequiredText,
} from '@/shared/lib/form-validation';
import { buildBranchGoogleMapsDirectionsUrl } from '@/web/utils/contactLinks';

function bindElement<T extends Element>(registry: ElementBindingRegistry, binding: ReturnType<typeof createElementBinding>): BoundElementProps<T> {
  return bindElementRuntime<T>(binding, registry);
}

interface ContactLead {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  note: string;
  submittedAt: string;
}

interface ContactViewProps {
  onNavigateHome?: () => void;
  content?: ContactPageModel;
  renderPolicy?: PageRenderPolicy;
  bindingRegistry?: ElementBindingRegistry;
}

export const ContactView = ({ onNavigateHome, content: propContent, renderPolicy = productionRenderPolicy, bindingRegistry = elementBindingRegistry }: ContactViewProps) => {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const content = propContent ?? getPublicContactContentFromConfiguration(locale);
  // Navigation & Page State
  const [activeBranch, setActiveBranch] = useState(content.branches.branches[0]?.id ?? '');
  useEffect(() => {
    const timer = window.setTimeout(() => window.dispatchEvent(new CustomEvent('page-builder-dom-updated')), 0);
    return () => window.clearTimeout(timer);
  }, [activeBranch]);

  // Contact Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    note: '',
    consent: false,
  });
  const [honeypot, setHoneypot] = useState('');
  const formMountedAt = useRef(Date.now());

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successLead, setSuccessLead] = useState<ContactLead | null>(null);

  const branches = content.branches.branches;
  const activeBranchModel = branches.find((branch) => branch.id === activeBranch) ?? branches[0];
  const activeBranchPath = activeBranchModel ? createCollectionItemPath('branches', activeBranchModel.id) : 'branches.unresolved';

  const clearFieldError = (field: string) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Validation
  const validateForm = () => {
    const lang = locale === 'en' ? 'en' : 'vi';
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(formData.fullName, lang);
    if (nameErr) errors.fullName = nameErr;
    const emailErr = validateEmail(formData.email, lang, true);
    if (emailErr) errors.email = emailErr;
    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) errors.phone = phoneErr;
    const subjectErr = validateRequiredText(formData.subject, 'tiêu đề yêu cầu', 'inquiry subject', lang);
    if (subjectErr) errors.subject = subjectErr;
    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) errors.consent = consentErr;

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;

    // Silent honeypot / bot detection
    if (honeypot.trim().length > 0 || Date.now() - formMountedAt.current < 1000) {
      setSuccessLead({
        id: 'lead-req-' + Date.now(),
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        note: formData.note,
        submittedAt: new Date().toISOString(),
      });
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        subject: '',
        note: '',
        consent: false,
      });
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const lang = isEn ? 'en' : 'vi';
      await submitCustomerInteraction({
        formId: SYSTEM_FORM_IDS.contactRequest,
        formName: isEn ? 'Contact Inquiry' : 'Gửi yêu cầu liên hệ',
        values: { ...formData, _hp: honeypot },
        source: enrichSubmissionSource({
          pageType: 'contact',
          pageId: 'contact',
          pageUrl: typeof window !== 'undefined' ? window.location.pathname : (isEn ? '/en/contact' : '/contact'),
          pageTitle: isEn ? 'Contact' : 'Liên hệ',
          placementKey: 'contact.form',
        }),
      });

      // Reset Form fields only on success
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        subject: '',
        note: '',
        consent: false,
      });
      navigateToThankYou(lang);
    } catch (err) {
      setSubmitError(t.contact.errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div className="pt-8 pb-20 relative min-h-screen bg-slate-50/70 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-6">

        {/* HERO TITLE AREA */}
        <Reveal
          trigger="mount"
          variant="up"
          distance="sm"
          disabled={!renderPolicy.motionEnabled}
          data-page-builder-section-key="contact.header"
          className="border-b border-slate-200 pb-8 mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter text-slate-950">
              <AccentHeading text={t.contact.pageTitle} />
            </h1>
            <p className="text-slate-500 mt-2 max-w-2xl font-medium">
              {t.contact.pageSubtitle}
            </p>
          </div>
        </Reveal>

        {/* TWO COLUMN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* COLUMN 1: OFFICE LISTS, DEPARTMENTS & INTERACTIVE MAP (7 Cols) */}
          <Reveal
            trigger="mount"
            variant="left"
            distance="md"
            delay={0.08}
            disabled={!renderPolicy.motionEnabled}
            className="lg:col-span-7 space-y-10"
          >
            
            {/* OFFICE BRANCH SELECTOR & INFORMATION */}
            <div id={SECTION_ANCHOR_IDS.contactBranches} {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: 'branches', semantic: 'collection', ownership: 'embedded', editable: false, collectionPath: 'branches' }))} data-page-builder-section-key="contact.branches" className="bg-white border border-slate-200 p-8 shadow-sm space-y-8 rounded-[10px]">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-5 gap-4">
                <h2 className="text-xl font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-orange-600"></span> <span {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: 'title', semantic: 'text', ownership: 'section-config', editable: true }))}>{content.branches.title}</span>
                </h2>

                {/* Tabs branches */}
                <div className="flex bg-slate-100 p-1 rounded-[8px]">
                  {branches.map((tab) => (
                    <button
                      key={tab.id}
                      data-page-builder-preview-control="true"
                      onClick={() => setActiveBranch(tab.id)}
                      className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all rounded-[8px] cursor-pointer ${
                        activeBranch === tab.id
                          ? 'bg-white text-slate-950 shadow-xs border border-slate-200/50'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {tab.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Branch Detailed Information */}
              {activeBranchModel && <AnimatePresence mode="wait">
                <motion.div
                  {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: activeBranchPath, semantic: 'embedded-item', ownership: 'embedded', editable: false, itemId: activeBranchModel.id, collectionPath: 'branches' }))}
                  key={activeBranch}
                  initial={renderPolicy.motionEnabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={renderPolicy.motionEnabled ? { opacity: 0, y: -10 } : undefined}
                  transition={{ duration: renderPolicy.motionEnabled ? MOTION_DURATION.fast : 0, ease: CIC_EASE }}
                  className="space-y-5"
                >
                  <div key="branch-info" className="space-y-3.5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                      <Building className="text-orange-600 shrink-0" size={19} />
                      <span {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: `${activeBranchPath}.name`, semantic: 'text', ownership: 'embedded', editable: true, itemId: activeBranchModel.id, collectionPath: 'branches' }))}>{activeBranchModel.name}</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      
                      <div className="space-y-1 bg-slate-50 border border-slate-100 p-4 rounded-[8px]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          {isEn ? 'Office Address' : 'Địa chỉ văn phòng'}
                        </span>
                        <p {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: `${activeBranchPath}.address`, semantic: 'text', ownership: 'embedded', editable: true, itemId: activeBranchModel.id, collectionPath: 'branches' }))} className="text-slate-800 leading-relaxed text-xs sm:text-[13px] font-medium">{activeBranchModel.address}</p>
                      </div>

                      <div className="space-y-1.5 bg-slate-50 border border-slate-100 p-4 rounded-[8px]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          {isEn ? 'Quick Contact' : 'Liên hệ nhanh'}
                        </span>
                        <div className="space-y-1 text-slate-800 text-xs sm:text-[13px] font-medium">
                          <p className="flex items-center gap-2">
                            <Phone className="text-orange-600 shrink-0" size={14} /> 
                            <span>{isEn ? 'Phone:' : 'SĐT:'} <strong {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: `${activeBranchPath}.phone`, semantic: 'text', ownership: 'embedded', editable: true, itemId: activeBranchModel.id, collectionPath: 'branches' }))} className="font-semibold text-slate-900">{activeBranchModel.phone}</strong></span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Mail className="text-orange-600 shrink-0" size={14} /> 
                            <span>Email: <strong {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: `${activeBranchPath}.email`, semantic: 'text', ownership: 'embedded', editable: true, itemId: activeBranchModel.id, collectionPath: 'branches' }))} className="font-semibold text-slate-900">{activeBranchModel.email}</strong></span>
                          </p>
                          {activeBranchModel.fax && (
                            <p className="text-slate-600 font-medium pl-5.5 text-[11px] sm:text-xs">Fax: {activeBranchModel.fax}</p>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-2 space-y-1 bg-slate-50 border border-slate-100 p-4 rounded-[8px]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          {isEn ? 'Working Hours' : 'Thời gian làm việc'}
                        </span>
                        <p className="text-slate-800 text-xs sm:text-[13px] font-medium flex items-center gap-2">
                          <Clock className="text-orange-600 shrink-0" size={14} /> <span {...bindElement(bindingRegistry, createElementBinding({ sectionKey: 'contact.branches', elementPath: `${activeBranchPath}.workingHours`, semantic: 'text', ownership: 'embedded', editable: true, itemId: activeBranchModel.id, collectionPath: 'branches' }))}>{activeBranchModel.workingHours}</span>
                        </p>
                      </div>

                    </div>
                  </div>

                  {/* MAP CONTAINER */}
                  <div key="branch-map" className="space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {isEn ? 'Google Maps Location' : 'Bản đồ Google Maps'}
                      </span>
                      <a
                        href={buildBranchGoogleMapsDirectionsUrl({
                          mapEmbedUrl: activeBranchModel.mapUrl,
                          mapSearchQuery: activeBranchModel.searchQuery,
                          address: activeBranchModel.address,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline transition-all"
                      >
                        {isEn ? 'Open with Google Maps' : 'Mở bằng ứng dụng Google Maps'} <ExternalLink size={13} />
                      </a>
                    </div>
                    
                    {/* Google Maps Embed iframe */}
                    <div id={SECTION_ANCHOR_IDS.contactMap} className="h-80 bg-slate-200 shadow-inner relative overflow-hidden rounded-[10px] border border-slate-200">
                      <iframe
                        title={activeBranchModel.name}
                        src={activeBranchModel.mapUrl}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen={true}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="w-full h-full rounded-[10px]"
                      ></iframe>
                    </div>
                  </div>

                </motion.div>
              </AnimatePresence>}

            </div>



          </Reveal>

          {/* COLUMN 2: CONTACT FORM & LEAD PROCESSING SYSTEM (5 Cols) */}
          <Reveal
            trigger="mount"
            variant="right"
            distance="md"
            delay={0.16}
            disabled={!renderPolicy.motionEnabled}
            className="lg:col-span-5 space-y-8"
          >
            
            {/* MAIN CONTACT FORM CARD */}
            <div data-page-builder-section-key="contact.form" className="bg-white border border-slate-200 p-8 shadow-lg space-y-6 relative rounded-[10px]">
              
              {/* Form header */}
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-xl font-black text-slate-950 uppercase tracking-tight">
                  {isEn ? 'Send Consultation Request' : 'Gửi phiếu yêu cầu tư vấn'}
                </h3>
              </div>

              {/* Success Result Screen */}
              <AnimatePresence>
                {successLead && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-emerald-50 border border-emerald-500/30 p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2.5 text-emerald-800">
                      <CheckCircle className="text-emerald-500 shrink-0" size={24} />
                      <div>
                        <h4 className="font-black text-sm uppercase tracking-tight">
                          {isEn ? 'Request Submitted Successfully!' : 'GỬI YÊU CẦU THÀNH CÔNG!'}
                        </h4>
                        <p className="text-[10px] font-sans font-bold text-slate-500 mt-0.5">ID Lead: {successLead.id}</p>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-emerald-500/10 pt-4 text-xs font-bold text-slate-700">
                      <p>
                        {isEn ? 'Dear' : 'Kính gửi anh/chị'}{' '}
                        <span className="text-slate-950 font-black">{successLead.fullName}</span>,
                      </p>
                      <p>
                        {isEn
                          ? 'Your consultation request has been recorded successfully.'
                          : 'Yêu cầu tư vấn của anh/chị đã được ghi nhận thành công.'}
                      </p>
                      
                      <div className="bg-white border border-emerald-100 p-3">
                        <span className="block font-black text-slate-900 text-[11px]">
                          {isEn ? `Subject: ${successLead.subject}` : `Tiêu đề: ${successLead.subject}`}
                        </span>
                        <span className="block text-[10px] font-sans text-slate-500 mt-1">
                          {isEn ? (
                            <>
                              A CIC specialist team will follow up directly via email{' '}
                              <span className="font-bold text-slate-800">{successLead.email}</span> or phone{' '}
                              <span className="font-bold text-slate-800">{successLead.phone}</span>.
                            </>
                          ) : (
                            <>
                              Đội ngũ chuyên gia CIC sẽ chủ động phản hồi qua email{' '}
                              <span className="font-bold text-slate-800">{successLead.email}</span> hoặc SĐT{' '}
                              <span className="font-bold text-slate-800">{successLead.phone}</span>.
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setSuccessLead(null)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-widest py-2.5 text-center transition-all cursor-pointer"
                    >
                      {isEn ? 'Submit another request' : 'Gửi thêm yêu cầu mới'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Form Input fields */}
              {!successLead && (
                <form noValidate onSubmit={handleSubmit} className="space-y-4">
                  
                  {/* Họ tên */}
                  <div className="space-y-1.5">
                    <label htmlFor="contact-fullName" className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                      {isEn ? 'Full name' : 'Họ tên'} <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="contact-fullName"
                      type="text"
                      placeholder={isEn ? "Enter full name" : "Nhập họ và tên"}
                      value={formData.fullName}
                      onChange={(e) => {
                        setFormData({ ...formData, fullName: e.target.value });
                        clearFieldError('fullName');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.fullName}
                      aria-describedby={formErrors.fullName ? "contact-fullName-error" : undefined}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white rounded-[8px] transition-all ${
                        formErrors.fullName ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-orange-600/20 focus:border-orange-600'
                      }`}
                    />
                    <FormFieldError id="contact-fullName-error" message={formErrors.fullName} />
                  </div>

                  {/* Địa chỉ email & Số điện thoại */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-email" className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                        {isEn ? 'Email address' : 'Địa chỉ email'} <span className="text-orange-600">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        placeholder={isEn ? "Enter contact email" : "Nhập email liên hệ"}
                        value={formData.email}
                        onChange={(e) => {
                          setFormData({ ...formData, email: e.target.value });
                          clearFieldError('email');
                        }}
                        aria-required="true"
                        aria-invalid={!!formErrors.email}
                        aria-describedby={formErrors.email ? "contact-email-error" : undefined}
                        className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white rounded-[8px] transition-all ${
                          formErrors.email ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-orange-600/20 focus:border-orange-600'
                        }`}
                      />
                      <FormFieldError id="contact-email-error" message={formErrors.email} />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="contact-phone" className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                        {isEn ? 'Phone number' : 'Số điện thoại'} <span className="text-orange-600">*</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        placeholder={isEn ? "Enter phone number" : "Nhập số điện thoại"}
                        value={formData.phone}
                        onChange={(e) => {
                          setFormData({ ...formData, phone: e.target.value });
                          clearFieldError('phone');
                        }}
                        aria-required="true"
                        aria-invalid={!!formErrors.phone}
                        aria-describedby={formErrors.phone ? "contact-phone-error" : undefined}
                        className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white rounded-[8px] transition-all ${
                          formErrors.phone ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-orange-600/20 focus:border-orange-600'
                        }`}
                      />
                      <FormFieldError id="contact-phone-error" message={formErrors.phone} />
                    </div>
                  </div>

                  {/* Tiêu đề */}
                  <div className="space-y-1.5">
                    <label htmlFor="contact-subject" className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                      {isEn ? 'Subject' : 'Tiêu đề'} <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      placeholder={isEn ? "Enter inquiry subject..." : "Nhập tiêu đề yêu cầu tư vấn..."}
                      value={formData.subject}
                      onChange={(e) => {
                        setFormData({ ...formData, subject: e.target.value });
                        clearFieldError('subject');
                      }}
                      aria-required="true"
                      aria-invalid={!!formErrors.subject}
                      aria-describedby={formErrors.subject ? "contact-subject-error" : undefined}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white rounded-[8px] transition-all ${
                        formErrors.subject ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-orange-600/20 focus:border-orange-600'
                      }`}
                    />
                    <FormFieldError id="contact-subject-error" message={formErrors.subject} />
                  </div>

                  {/* Nội dung */}
                  <div className="space-y-1.5">
                    <label htmlFor="contact-note" className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                      {isEn ? 'Message' : 'Nội dung'}
                    </label>
                    <textarea
                      id="contact-note"
                      rows={3}
                      placeholder={isEn ? "Describe your requirements..." : "Mô tả nhu cầu của bạn..."}
                      value={formData.note}
                      onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 focus:bg-white resize-none rounded-[8px] transition-all"
                    ></textarea>
                  </div>

                  {/* Invisible Honeypot field (anti-spam, invisible to users) */}
                  <div className="sr-only" aria-hidden="true" style={{ display: 'none', position: 'absolute', left: '-9999px' }}>
                    <label htmlFor="company_website_hp">Do not fill this field</label>
                    <input
                      id="company_website_hp"
                      type="text"
                      name="_hp"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <FormConsentCheckbox
                    id="contact-consent"
                    checked={formData.consent}
                    onChange={(checked) => {
                      setFormData({ ...formData, consent: checked });
                      clearFieldError('consent');
                    }}
                    error={formErrors.consent}
                    locale={isEn ? 'en' : 'vi'}
                  />

                  {/* Error Alert */}
                  {submitError && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-[8px] text-xs font-bold text-red-600 flex items-center gap-2">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* SUBMIT BUTTON */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2 shadow-md shadow-orange-600/15 disabled:bg-slate-300 disabled:text-slate-400 disabled:cursor-not-allowed rounded-[8px] cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" />
                        <span>{t.contact.submittingButton}</span>
                      </>
                    ) : (
                      <>
                        <span>{isEn ? 'Submit Request Now' : 'Gửi yêu cầu ngay'}</span>
                        <Send size={15} className="shrink-0" />
                      </>
                    )}
                  </button>

                </form>
              )}

            </div>

            {/* SECURITY/CONFIDENCE CARD */}
            <div data-page-builder-section-key="contact.security" className="bg-slate-900 text-slate-300 p-6 border border-white/10 space-y-3 rounded-[10px]">
              <div className="flex items-center gap-2.5 text-white">
                <ShieldCheck className="text-orange-500 shrink-0" size={22} />
                <h4 className="text-sm font-bold uppercase tracking-wider">
                  {isEn ? 'Security Policy & ISO Compliance' : 'Chính sách bảo mật & Tiêu chuẩn ISO'}
                </h4>
              </div>
              <p className="text-xs sm:text-[13px] font-normal leading-relaxed text-slate-300">
                {isEn
                  ? 'CIC is 100% committed to protecting customer data following ISO/IEC 27001 standards and privacy regulations. All data transmitted through our contact portal is protected with 256-bit SSL/TLS encryption.'
                  : 'CIC cam kết bảo mật 100% dữ liệu của khách hàng theo tiêu chuẩn ISO/IEC 27001 và Nghị định số 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân. Mọi luồng thông tin gửi qua cổng liên hệ đều được mã hóa SSL/TLS 256-bit an toàn tuyệt đối.'}
              </p>
            </div>

          </Reveal>

        </div>

      </div>
    </div>
  );
};
