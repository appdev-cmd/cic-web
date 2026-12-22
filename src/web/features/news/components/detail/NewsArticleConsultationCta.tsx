'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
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
      className="bg-[#F8FAFC] border border-slate-200/80 rounded-[12px] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1.5 max-w-xl">
          <h3 className="text-base sm:text-[17px] font-bold text-slate-900 leading-snug tracking-tight">
            {isEn
              ? 'Need to evaluate this solution for your project?'
              : 'Cần đánh giá giải pháp này cho dự án của bạn?'}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isEn
              ? 'Our engineering team provides hands-on demos, deployment roadmaps, and licensing quotes tailored to your organization.'
              : 'Đội ngũ kỹ sư CIC hỗ trợ demo thực tế, xây dựng lộ trình triển khai và báo giá bản quyền theo quy mô doanh nghiệp.'}
          </p>
        </div>

        <Link
          href={consultationHref}
          className="group shrink-0 inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white px-5 py-2.5 text-sm font-semibold rounded-[8px] transition-colors whitespace-nowrap"
        >
          <span>{isEn ? 'Request consultation' : 'Yêu cầu tư vấn'}</span>
          <ArrowRight className="w-4 h-4 stroke-[1.75] transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </Reveal>
  );
}
