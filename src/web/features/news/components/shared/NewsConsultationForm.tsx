'use client';

import React, { useState } from 'react';
import { Check, Mail, Send, User } from 'lucide-react';
import { submitContactAction } from '@/features/contact/server/actions';
import { useI18n } from '@/shared/i18n';
import { navigateToThankYou } from '@/shared/lib/analytics';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import { validateConsent, validateEmail, validateFullName } from '@/shared/lib/form-validation';

interface NewsConsultationFormProps {
  articleTitle?: string;
  onSuccess?: () => void;
}

export function NewsConsultationForm({ articleTitle, onSuccess }: NewsConsultationFormProps) {
  const { locale } = useI18n();
  const lang = locale === 'en' ? 'en' : 'vi';
  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const nextErrors: Record<string, string> = {};
    const nameErr = validateFullName(fullname, lang);
    if (nameErr) nextErrors.fullname = nameErr;
    const emailErr = validateEmail(email, lang, true);
    if (emailErr) nextErrors.email = emailErr;
    const consentErr = validateConsent(consent, lang);
    if (consentErr) nextErrors.consent = consentErr;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const trimmedName = fullname.trim();
    const trimmedEmail = email.trim();

    setIsSubmitting(true);
    setError(null);
    try {
      const formName = articleTitle
        ? lang === 'en'
          ? `Consultation: ${articleTitle}`
          : `Tư vấn: ${articleTitle}`
        : lang === 'en'
        ? 'News Consultation Request'
        : 'Đăng ký tư vấn tin tức';
      await submitContactAction({
        fullname: trimmedName,
        email: trimmedEmail,
        message: message.trim(),
        subject: articleTitle ? `Tư vấn từ bài viết: ${articleTitle}` : 'Đăng ký tư vấn tin tức',
        formId: 'news_consultation',
        formName,
        locale: lang,
      });
      setConsent(false);
      onSuccess?.();
      navigateToThankYou(lang);
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : 'Có lỗi xảy ra khi gửi thông tin. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200/80 p-6 rounded-[12px] space-y-4">
      <div className="border-b border-slate-200/80 pb-3">
        <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900">
          Đăng ký nhận tư vấn chuyên sâu
        </h4>
        <p className="text-xs text-slate-500 mt-1">
          Chuyên gia giải pháp CIC sẵn sàng giải đáp mọi thắc mắc của bạn về sản phẩm và công nghệ này.
        </p>
      </div>

      {isSubmitted ? (
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-[8px] text-center space-y-2">
          <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <Check size={16} />
          </div>
          <p className="text-xs font-bold text-emerald-900">
            Cảm ơn bạn đã gửi yêu cầu!
          </p>
          <p className="text-[11px] text-emerald-700">
            Đội ngũ tư vấn sẽ liên hệ lại qua email hoặc số điện thoại trong vòng 24 giờ làm việc.
          </p>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-3">
          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">{error}</p>
          )}

          <div>
            <label htmlFor="news-shared-fullname" className="block text-xs font-bold text-slate-700 mb-1">
              Họ và tên *
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="news-shared-fullname"
                type="text"
                value={fullname}
                onChange={(e) => {
                  setFullname(e.target.value);
                  clearFieldError('fullname');
                }}
                aria-required="true"
                aria-invalid={!!fieldErrors.fullname}
                placeholder="Nguyễn Văn A"
                className={`w-full pl-9 pr-3 py-2.5 text-sm bg-white border rounded-[6px] focus:outline-none ${
                  fieldErrors.fullname ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-500'
                }`}
              />
            </div>
            <FormFieldError message={fieldErrors.fullname} />
          </div>

          <div>
            <label htmlFor="news-shared-email" className="block text-xs font-bold text-slate-700 mb-1">
              Email liên hệ *
            </label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="news-shared-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                aria-required="true"
                aria-invalid={!!fieldErrors.email}
                placeholder="email@congty.com"
                className={`w-full pl-9 pr-3 py-2.5 text-sm bg-white border rounded-[6px] focus:outline-none ${
                  fieldErrors.email ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-orange-500'
                }`}
              />
            </div>
            <FormFieldError message={fieldErrors.email} />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nội dung yêu cầu
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Bạn quan tâm đến giải pháp nào hoặc cần tư vấn lộ trình triển khai ra sao?"
              className="w-full p-2.5 text-sm bg-white border border-slate-200 rounded-[6px] focus:outline-none focus:border-orange-500 resize-none"
            />
          </div>

          <FormConsentCheckbox
            id="news-shared-consent"
            checked={consent}
            onChange={(checked) => {
              setConsent(checked);
              clearFieldError('consent');
            }}
            error={fieldErrors.consent}
            locale="vi"
            compact
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#FC5115] hover:bg-[#e0440e] text-white text-sm font-bold uppercase tracking-wider py-3 rounded-[6px] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Đang gửi thông tin...</span>
            ) : (
              <>
                <span>Gửi yêu cầu tư vấn</span>
                <Send size={13} />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
