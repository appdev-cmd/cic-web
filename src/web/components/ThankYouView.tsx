'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Home, Layers, Phone } from 'lucide-react';
import type { FormLocale } from '@/shared/lib/form-validation';

interface ThankYouViewProps {
  locale: FormLocale;
  referenceCode?: string;
  customMessage?: string;
}

export const ThankYouView: React.FC<ThankYouViewProps> = ({
  locale,
  referenceCode,
  customMessage,
}) => {
  const isEn = locale === 'en';
  const homeHref = isEn ? '/en' : '/';
  const productsHref = isEn ? '/en/products' : '/products';
  const servicesHref = isEn ? '/en/services' : '/services';

  return (
    <section className="min-h-[72vh] bg-slate-50/70 py-14 sm:py-20 px-4 flex items-center">
      <div className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 shadow-sm text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <div className="space-y-3">
          <span className="inline-block rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-700">
            {isEn ? 'Submission Confirmed' : 'Xác nhận đã tiếp nhận thông tin'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isEn ? 'Thank you for contacting CIC!' : 'Cảm ơn bạn đã gửi thông tin tới CIC!'}
          </h1>
          <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
            {customMessage?.trim() ||
              (isEn
                ? 'Your inquiry has been recorded. Our engineering and solution specialists will contact you within 24 business hours.'
                : 'Yêu cầu của bạn đã được hệ thống ghi nhận. Đội ngũ chuyên gia và tư vấn giải pháp của CIC sẽ liên hệ hỗ trợ bạn trong vòng 24 giờ làm việc.')}
          </p>
        </div>

        {referenceCode?.trim() && (
          <div className="mx-auto inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700">
            <span>{isEn ? 'Reference code:' : 'Mã tiếp nhận:'}</span>
            <span className="font-mono font-bold text-orange-600">{referenceCode.trim()}</span>
          </div>
        )}

        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs sm:text-sm text-slate-600 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Phone className="h-4 w-4 text-orange-600" />
            <span>{isEn ? 'Urgent support hotline:' : 'Hotline hỗ trợ nhanh:'}</span>
          </span>
          <a
            href="tel:02439761381"
            className="font-bold text-orange-600 hover:text-orange-700 underline decoration-orange-300 underline-offset-2"
          >
            024 3976 1381
          </a>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href={homeHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-orange-700 transition-colors shadow-sm"
          >
            <Home className="h-4 w-4" />
            <span>{isEn ? 'Back to Home' : 'Về trang chủ'}</span>
          </Link>
          <Link
            href={productsHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
          >
            <Layers className="h-4 w-4" />
            <span>{isEn ? 'Explore Products' : 'Xem sản phẩm'}</span>
          </Link>
          <Link
            href={servicesHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
          >
            <span>{isEn ? 'Consulting Services' : 'Dịch vụ tư vấn'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};
