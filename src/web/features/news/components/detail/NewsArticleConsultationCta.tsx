'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, MessageSquareText } from 'lucide-react';
import { Reveal } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import type { PublicNewsItem } from '../../types';
import { buildNewsConsultationHref } from '@/web/utils/publicLinks';

interface NewsArticleConsultationCtaProps {
  article: PublicNewsItem;
}

export function NewsArticleConsultationCta({
  article,
}: NewsArticleConsultationCtaProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const consultationHref = buildNewsConsultationHref(
    locale,
    article.slug || article.id
  );

  return (
    <Reveal
      as="section"
      variant="up"
      distance="sm"
      className="bg-white border border-slate-200/90 border-l-4 border-l-orange-600 rounded-[12px] p-5 sm:p-6 shadow-sm bg-gradient-to-r from-orange-50/70 via-white to-white"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-700">
            <MessageSquareText size={14} className="text-orange-600 shrink-0" />
            <span>
              {isEn ? 'CIC Expert Consultation' : 'Tư vấn chuyên gia CIC'}
            </span>
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-950 leading-snug">
            {isEn
              ? 'Need tailored advice on this topic?'
              : 'Bạn cần tư vấn chuyên sâu về giải pháp trong bài viết này?'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isEn
              ? 'Connect directly with our engineering consultants to explore practical deployment options for your organization.'
              : 'Kết nối trực tiếp cùng đội ngũ kỹ sư CIC để được tư vấn lộ trình triển khai, bản quyền và báo giá phù hợp.'}
          </p>
        </div>

        <Link
          href={consultationHref}
          className="group shrink-0 inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white px-5 sm:px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-[8px] shadow-sm hover:shadow-md transition-all whitespace-nowrap"
        >
          <span>{isEn ? 'Request Consultation' : 'Đăng ký tư vấn ngay'}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </Reveal>
  );
}
