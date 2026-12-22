import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Calendar, Clock, MapPin, Phone, Mail, User, Building, Briefcase, Users, Send } from 'lucide-react';
import type { EventItem, EventRegistration } from '@shared/types';
import { getStatusBadgeStyle, getStatusLabel } from '../eventUtils';
import { EventTicketSuccess } from './EventTicketSuccess';
import { registerEventAction } from '@/features/events/server/actions';
import { useI18n } from '@/shared/i18n';
import { trackFormConversion } from '@/shared/lib/analytics';
import { SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import {
  validateConsent,
  validateEmail,
  validateFullName,
  validatePhone,
  validateRequiredText,
} from '@/shared/lib/form-validation';

interface EventRegistrationViewProps {
  event: EventItem;
  fromDetail?: boolean;
  onCancel: () => void;
}

export const EventRegistrationView: React.FC<EventRegistrationViewProps> = ({
  event,
  fromDetail = false,
  onCancel,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  const [formData, setFormData] = useState({
    fullName: '',
    company: '',
    position: '',
    email: '',
    phone: '',
    attendeesCount: 1,
    note: '',
    consent: false,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationResult, setRegistrationResult] = useState<EventRegistration | null>(null);

  const clearFieldError = (field: string) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const lang = isEn ? 'en' : 'vi';
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(formData.fullName, lang);
    if (nameErr) errors.fullName = nameErr;
    const companyErr = validateRequiredText(formData.company, 'tên đơn vị/công ty', 'your company/organization', lang);
    if (companyErr) errors.company = companyErr;
    const posErr = validateRequiredText(formData.position, 'chức vụ của bạn', 'your job title/position', lang);
    if (posErr) errors.position = posErr;

    const emailErr = validateEmail(formData.email, lang, true);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhone(formData.phone, lang, true);
    if (phoneErr) errors.phone = phoneErr;

    if (formData.attendeesCount < 1) errors.attendeesCount = isEn ? 'Minimum attendees count is 1' : 'Số lượng tối thiểu là 1';
    const consentErr = validateConsent(formData.consent, lang);
    if (consentErr) errors.consent = consentErr;

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const result = await registerEventAction({
        eventId: event.id,
        eventTitle: event.title,
        eventTime: (event as any).time ? `${event.date} • ${(event as any).time}` : event.date,
        eventLocation: event.location,
        fullName: formData.fullName,
        company: formData.company,
        position: formData.position,
        email: formData.email,
        phone: formData.phone,
        attendeesCount: formData.attendeesCount,
        note: formData.note,
        consent: formData.consent,
        locale: isEn ? 'en' : 'vi',
        pageUrl: typeof window !== 'undefined' ? window.location.pathname : undefined,
      });

      setRegistrationResult(result);

      // Conversion tracking ONLY fires on verified server success
      trackFormConversion({
        formId: SYSTEM_FORM_IDS.eventRegistration,
        formName: isEn ? `Event Registration: ${event.title}` : `Đăng ký sự kiện: ${event.title}`,
        requestId: result.requestId || `event:${result.eventId}`,
        leadType: 'event',
      });
      setFormData({
        fullName: '',
        company: '',
        position: '',
        email: '',
        phone: '',
        attendeesCount: 1,
        note: '',
        consent: false,
      });
    } catch (err: any) {
      console.error('Lỗi khi đăng ký sự kiện:', err);
      setSubmitError(
        err?.message ||
          (isEn
            ? 'An error occurred during registration. Please try again later.'
            : 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại sau.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <motion.div
      key="registration-page"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3 }}
      className="space-y-8 max-w-4xl mx-auto"
    >
      {/* Navigation Header / Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700 hover:text-orange-600 transition-colors w-fit"
        >
          <ArrowLeft size={16} /> {isEn ? (fromDetail ? 'Back to event details' : 'Back to events list') : `Quay lại ${fromDetail ? 'chi tiết sự kiện' : 'danh sách sự kiện'}`}
        </button>

        <div className="text-left sm:text-right">
          <span className="text-[10px] font-black uppercase tracking-widest text-orange-600 block">
            {isEn ? 'Event Registration' : 'Đăng ký tham dự'}
          </span>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">
            {isEn ? 'Reserve Your Seat' : 'Form Đăng Ký Giữ Chỗ'}
          </h1>
        </div>
      </div>

      {/* Event summary banner inside form page */}
      <div className="bg-white border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
        <div className="flex gap-4 items-center">
          <div className="w-14 h-14 bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
            <Calendar className="text-orange-600" size={28} />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
              {isEn ? 'Selected Event:' : 'Sự kiện đã chọn:'}
            </span>
            <h2 className="font-black text-slate-950 text-base leading-snug">{event.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1">
                <Clock size={12} className="text-orange-600" /> {event.date}
              </span>
              <span className="flex items-center gap-1">
                <MapPin size={12} className="text-orange-600" /> {event.location.split(',')[0]}
              </span>
            </div>
          </div>
        </div>
        <span
          className={`px-3 py-1 text-xs font-black uppercase tracking-wider shrink-0 ${getStatusBadgeStyle(
            event.status
          )}`}
        >
          {getStatusLabel(event.status, locale)}
        </span>
      </div>

      {/* Form Body or Confirmation State */}
      <div className="bg-white border border-slate-200 p-6 sm:p-8 shadow-sm rounded-[10px]">
        {!registrationResult ? (
          <form noValidate onSubmit={handleRegisterSubmit} className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <User size={16} className="text-orange-600" /> {isEn ? 'Personal & Company Information' : 'Thông tin cá nhân & Đơn vị công tác'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {isEn
                  ? 'Please provide accurate information for the organizers to issue your electronic ticket and materials.'
                  : 'Vui lòng điền thông tin chính xác để Ban tổ chức cấp mã vé tham dự và gửi tài liệu sự kiện.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name input */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <User size={14} className="text-orange-600" /> {isEn ? 'Full Name' : 'Họ và tên'} <span className="text-orange-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder={isEn ? 'Enter your full name' : 'Nhập họ và tên'}
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    clearFieldError('fullName');
                  }}
                  aria-required="true"
                  aria-invalid={!!formErrors.fullName}
                  className={`w-full p-3 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 rounded-[8px] ${
                    formErrors.fullName
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-slate-200 focus:ring-orange-600 focus:border-orange-600'
                  }`}
                />
                <FormFieldError message={formErrors.fullName} />
              </div>

              {/* Phone input */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Phone size={14} className="text-orange-600" /> {isEn ? 'Phone Number' : 'Số điện thoại'} <span className="text-orange-600">*</span>
                </label>
                <input
                  type="tel"
                  placeholder={isEn ? 'Enter your phone number' : 'Nhập số điện thoại'}
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    clearFieldError('phone');
                  }}
                  aria-required="true"
                  aria-invalid={!!formErrors.phone}
                  className={`w-full p-3 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 rounded-[8px] ${
                    formErrors.phone
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-slate-200 focus:ring-orange-600 focus:border-orange-600'
                  }`}
                />
                <FormFieldError message={formErrors.phone} />
              </div>

              {/* Email input */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Mail size={14} className="text-orange-600" /> {isEn ? 'Email Address' : 'Địa chỉ Email'} <span className="text-orange-600">*</span>
                </label>
                <input
                  type="email"
                  placeholder={isEn ? 'Enter your email' : 'Nhập email liên hệ'}
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    clearFieldError('email');
                  }}
                  aria-required="true"
                  aria-invalid={!!formErrors.email}
                  className={`w-full p-3 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 rounded-[8px] ${
                    formErrors.email
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-slate-200 focus:ring-orange-600 focus:border-orange-600'
                  }`}
                />
                <FormFieldError message={formErrors.email} />
              </div>

              {/* Company input */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Building size={14} className="text-orange-600" /> {isEn ? 'Company / Organization' : 'Tên cơ quan / Doanh nghiệp'} <span className="text-orange-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder={isEn ? 'Enter company name' : 'Nhập tên doanh nghiệp của bạn'}
                  value={formData.company}
                  onChange={(e) => {
                    setFormData({ ...formData, company: e.target.value });
                    clearFieldError('company');
                  }}
                  aria-required="true"
                  aria-invalid={!!formErrors.company}
                  className={`w-full p-3 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 rounded-[8px] ${
                    formErrors.company
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-slate-200 focus:ring-orange-600 focus:border-orange-600'
                  }`}
                />
                <FormFieldError message={formErrors.company} />
              </div>

              {/* Position input */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Briefcase size={14} className="text-orange-600" /> {isEn ? 'Job Title / Position' : 'Vị trí công tác / Chức vụ'} <span className="text-orange-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder={isEn ? 'e.g. Structural Engineer, Director...' : 'VD: Kỹ sư kết cấu, Giám đốc...'}
                  value={formData.position}
                  onChange={(e) => {
                    setFormData({ ...formData, position: e.target.value });
                    clearFieldError('position');
                  }}
                  aria-required="true"
                  aria-invalid={!!formErrors.position}
                  className={`w-full p-3 bg-slate-50 border text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 rounded-[8px] ${
                    formErrors.position
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-slate-200 focus:ring-orange-600 focus:border-orange-600'
                  }`}
                />
                <FormFieldError message={formErrors.position} />
              </div>

              {/* Number of attendees */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Users size={14} className="text-orange-600" /> {isEn ? 'Number of Attendees' : 'Số lượng người tham dự'}
                </label>
                <select
                  value={formData.attendeesCount}
                  onChange={(e) =>
                    setFormData({ ...formData, attendeesCount: parseInt(e.target.value) || 1 })
                  }
                  className="w-full p-3 bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-600 focus:border-orange-600 rounded-[8px]"
                >
                  {[1, 2, 3, 4, 5, 10].map((num) => (
                    <option key={num} value={num}>
                      {num} {isEn ? (num === 1 ? 'attendee' : 'attendees') : 'người'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Note text field */}
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                {isEn ? 'Notes / Questions for Organizers' : 'Ghi chú / Câu hỏi gửi tới Ban tổ chức'}
              </label>
              <textarea
                placeholder={isEn ? 'Describe your requirements or questions...' : 'Mô tả nhu cầu của bạn...'}
                rows={3}
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className="w-full p-3 bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-600 focus:border-orange-600 rounded-[8px]"
              />
            </div>

            {/* Consent checkbox */}
            <div className="pt-2">
              <FormConsentCheckbox
                id="event-reg-consent"
                checked={formData.consent}
                onChange={(checked) => {
                  setFormData({ ...formData, consent: checked });
                  clearFieldError('consent');
                }}
                error={formErrors.consent}
                locale={isEn ? 'en' : 'vi'}
              />
            </div>

            {/* Error Message */}
            {submitError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-[8px] text-xs font-semibold text-red-600">
                {submitError}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-auto px-6 py-3 border border-slate-200 hover:border-slate-900 text-slate-700 text-xs font-black uppercase tracking-widest transition-all text-center rounded-[8px]"
              >
                {isEn ? 'Cancel' : 'Hủy bỏ'}
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white px-8 py-3.5 text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg rounded-[8px]"
              >
                {isSubmitting ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {isEn ? 'Processing registration...' : 'Đang xử lý đăng ký...'}
                  </>
                ) : (
                  <>
                    {isEn ? 'Confirm Registration' : 'Xác nhận đăng ký giữ chỗ'} <Send size={14} />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <EventTicketSuccess
            event={event}
            registrationResult={registrationResult}
            onBack={onCancel}
          />
        )}
      </div>
    </motion.div>
  );
};
