'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ProjectListItemViewModel } from '@/features/projects/types';
import type { ProjectCtaBannerConfig } from '@/features/projects/domain/projectLayoutContract';

interface ProjectRelatedAndCtaProps {
  relatedProjects: readonly ProjectListItemViewModel[];
  showRelated?: boolean;
  showCta?: boolean;
  ctaBanner?: ProjectCtaBannerConfig;
  locale: 'vi' | 'en';
  projectsHref: string;
  onBack?: () => void;
  onOpenConsultation: () => void;
}

export function ProjectRelatedAndCta({
  relatedProjects,
  showRelated = true,
  showCta = true,
  ctaBanner,
  locale,
  projectsHref,
  onBack,
  onOpenConsultation,
}: ProjectRelatedAndCtaProps) {
  const isEn = locale === 'en';
  const hasRelated = showRelated && relatedProjects.length > 0;
  if (!hasRelated && !showCta) return null;

  const ctaTitle =
    ctaBanner?.title?.trim() ||
    (isEn
      ? 'Ready to digitalize your project journey?'
      : 'Sẵn sàng khởi đầu hành trình số hóa dự án của bạn?');
  const ctaDesc =
    ctaBanner?.description?.trim() ||
    (isEn
      ? 'CIC experts support BIM adoption, design optimization, and infrastructure digitalization.'
      : 'Đội ngũ CIC hỗ trợ ứng dụng BIM, tối ưu thiết kế và số hóa quy trình quản lý hạ tầng.');
  const primaryLabel =
    ctaBanner?.primaryLabel?.trim() || (isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay');
  const secondaryLabel =
    ctaBanner?.secondaryLabel?.trim() || (isEn ? 'Explore All Projects' : 'Khám phá tất cả dự án');

  return (
    <section className="py-12 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {hasRelated ? (
          <>
            <div className="text-xs font-extrabold uppercase tracking-wider text-orange-600 mb-1">
              {isEn ? 'OTHER PROJECTS' : 'DỰ ÁN KHÁC'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 border-l-4 border-orange-600 pl-4 mb-8">
              {isEn ? 'Featured Projects' : 'Dự án tiêu biểu'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProjects.map((proj) => (
                <Link
                  key={proj.id}
                  href={isEn ? `/en/projects/${proj.slug}` : `/projects/${proj.slug}`}
                  className="flex flex-col overflow-hidden border border-slate-200 rounded-xl bg-white hover:shadow-lg hover:border-orange-400 transition-all group"
                >
                  <div className="aspect-video overflow-hidden bg-slate-100">
                    {proj.image ? (
                      <img
                        loading="lazy"
                        src={proj.image}
                        alt={proj.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-col flex-1 p-5">
                    {proj.solution ? (
                      <small className="text-xs font-bold text-orange-600">{proj.solution}</small>
                    ) : null}
                    <h3 className="font-bold text-slate-950 text-base mt-1.5 mb-4 line-clamp-2 group-hover:text-orange-600 transition-colors">
                      {proj.title}
                    </h3>
                    <span className="mt-auto text-xs font-bold text-orange-600 inline-flex items-center gap-1">
                      {isEn ? 'View details' : 'Xem chi tiết'}
                      <ArrowRight
                        size={13}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        ) : null}

        {showCta ? (
          <div
            className={`${
              hasRelated ? 'mt-8' : ''
            } rounded-2xl p-8 text-center text-white bg-gradient-to-r from-[#bf3900] to-[#ae3400] shadow-md`}
          >
            <h3 className="text-xl sm:text-2xl font-extrabold mb-2">{ctaTitle}</h3>
            <p className="text-sm sm:text-base text-orange-100 mb-5 max-w-2xl mx-auto">{ctaDesc}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onOpenConsultation}
                className="bg-white text-[#a23200] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
              >
                {primaryLabel}
              </button>
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="border border-white text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {secondaryLabel}
                </button>
              ) : (
                <Link
                  href={projectsHref}
                  className="border border-white text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg hover:bg-white/10 transition-colors"
                >
                  {secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
