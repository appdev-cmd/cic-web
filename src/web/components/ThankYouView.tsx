'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Download, Home, Layers } from 'lucide-react';
import type { FormLocale } from '@/shared/lib/form-validation';
import { trackFormConversion, type FormConversionDetail } from '@/shared/lib/analytics';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import {
  ThankYouDownloadPanel,
  type ThankYouDownloadContext,
} from '@/web/components/thank-you/ThankYouDownloadPanel';

interface ThankYouViewProps {
  locale: FormLocale;
  referenceCode?: string;
  customMessage?: string;
  isPreview?: boolean;
  conversion?: FormConversionDetail;
  downloadContext?: ThankYouDownloadContext | null;
}

export const ThankYouView: React.FC<ThankYouViewProps> = ({
  locale,
  referenceCode,
  customMessage,
  isPreview = false,
  conversion,
  downloadContext,
}) => {
  const { settings } = usePublicSettings();
  const isEn = locale === 'en';
  const homeHref = isEn ? '/en' : '/';
  const productsHref = isEn ? '/en/products' : '/products';
  const hotline = settings?.values?.tel?.trim() || '024 3976 1381';
  const hotlineHref = `tel:${hotline.replace(/\D/g, '') || '02439761381'}`;
  const hasDownloadDocs = Boolean(downloadContext && downloadContext.documents.length > 0);
  const backToProductHref = downloadContext?.productSlug
    ? buildPublicDetailHref(locale, 'products', downloadContext.productSlug)
    : productsHref;

  useEffect(() => {
    if (isPreview || !conversion?.requestId) return;
    trackFormConversion(conversion);
  }, [isPreview, conversion]);

  return (
    <section
      data-cic-no-track={isPreview ? 'true' : undefined}
      className="min-h-[68vh] bg-slate-50/60 py-14 sm:py-20 px-4 flex items-center"
    >
      <div className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 shadow-xs text-center space-y-5">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            hasDownloadDocs ? 'bg-orange-50 text-orange-600' : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          {hasDownloadDocs ? <Download className="h-7 w-7" /> : <CheckCircle2 className="h-8 w-8" />}
        </div>

        <div className="space-y-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {hasDownloadDocs
              ? isEn
                ? 'Your Download Is Ready'
                : 'Đăng ký tải tài liệu & bộ cài thành công'
              : isEn
              ? 'Thank you for contacting CIC'
              : 'Cảm ơn bạn đã gửi thông tin'}
          </h1>
          <p className="mx-auto max-w-lg text-sm sm:text-base leading-relaxed text-slate-600">
            {hasDownloadDocs && downloadContext
              ? customMessage?.trim() ||
                (isEn
                  ? `Thank you for your interest in ${downloadContext.productName}. You can download the package directly below.`
                  : `Cảm ơn bạn đã đăng ký tải bộ cài và tài liệu cho ${downloadContext.productName}. Tệp của bạn đã sẵn sàng bên dưới.`)
              : customMessage?.trim() ||
                (isEn
                  ? 'We have received your request. Our engineering and consultation team will get back to you within 24 business hours.'
                  : 'CIC đã tiếp nhận thông tin của bạn. Đội ngũ tư vấn giải pháp sẽ liên hệ hỗ trợ bạn trong vòng 24 giờ làm việc.')}
          </p>
        </div>

        {hasDownloadDocs && downloadContext && (
          <ThankYouDownloadPanel
            locale={locale}
            context={downloadContext}
            isPreview={isPreview}
          />
        )}

        <div className="border-y border-slate-100 py-3.5 text-sm text-slate-600 space-y-1">
          {referenceCode?.trim() && (
            <p>
              {isEn ? 'Reference code: ' : 'Mã tiếp nhận: '}
              <span className="tabular-nums font-bold text-slate-900">{referenceCode.trim()}</span>
            </p>
          )}
          <p>
            {isEn ? 'Support hotline: ' : 'Hotline hỗ trợ nhanh: '}
            <a
              href={hotlineHref}
              className="font-bold text-orange-600 hover:text-orange-700"
            >
              {hotline}
            </a>
          </p>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
          {hasDownloadDocs ? (
            <>
              <Link
                href={backToProductHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isEn ? 'Back to Product' : 'Quay lại sản phẩm'}</span>
              </Link>
              <Link
                href={productsHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
              >
                <Layers className="h-4 w-4" />
                <span>{isEn ? 'Explore Products' : 'Xem sản phẩm khác'}</span>
              </Link>
              <Link
                href={homeHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
              >
                <Home className="h-4 w-4" />
                <span>{isEn ? 'Back to Home' : 'Về trang chủ'}</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href={homeHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 transition-colors"
              >
                <Home className="h-4 w-4" />
                <span>{isEn ? 'Back to Home' : 'Về trang chủ'}</span>
              </Link>
              <Link
                href={productsHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600 transition-colors"
              >
                <Layers className="h-4 w-4" />
                <span>{isEn ? 'Explore Products' : 'Xem sản phẩm'}</span>
              </Link>
            </>
          )}
        </div>

        {isPreview && (
          <p className="text-xs text-amber-700 bg-amber-50/70 border border-amber-200/80 rounded-lg px-3.5 py-2">
            {isEn
              ? 'CMS preview mode — ad conversion tracking (GA4 / Google Ads / Meta Pixel) is disabled.'
              : 'Chế độ xem trước CMS — không ghi nhận chuyển đổi quảng cáo (GA4 / Google Ads / Meta Pixel).'}
          </p>
        )}
      </div>
    </section>
  );
};
