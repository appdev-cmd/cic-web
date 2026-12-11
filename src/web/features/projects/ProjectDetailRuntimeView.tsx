'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Calendar,
  CheckCircle2,
  Quote,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import type { ProjectDetailViewModel } from '@/features/projects/types';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { ConsultationModal } from '@/web/components/ConsultationModal';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { useI18n } from '@/shared/i18n';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface ProjectDetailRuntimeViewProps {
  project: ProjectDetailViewModel;
  onBack?: () => void;
  onNavigateHome?: () => void;
  onNavigateToProduct?: (id: number | string) => void;
  onNavigateToService?: (id: string) => void;
  onOpenConsultation?: () => void;
}

export function ProjectDetailRuntimeView({
  project,
  onBack,
  onNavigateHome,
  onNavigateToProduct,
  onNavigateToService,
  onOpenConsultation,
}: ProjectDetailRuntimeViewProps) {
  const { t, locale } = useI18n();
  const { settings } = usePublicSettings();
  const isEn = locale === 'en';
  const [isConsultationOpen, setIsConsultationOpen] = useState(false);
  const hotline = settings?.values?.tel?.trim() || undefined;

  const homeHref = locale === 'en' ? '/en' : '/';
  const projectsHref = locale === 'en' ? '/en/projects' : '/projects';

  const handleOpenConsultation = () => {
    if (onOpenConsultation) {
      onOpenConsultation();
    } else {
      setIsConsultationOpen(true);
    }
  };

  return (
    <div className="pt-8 pb-20 relative z-10 bg-slate-50/50 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-6">
        <div className="space-y-8">
          {/* Top Back Navigation / Breadcrumbs */}
          <Reveal
            trigger="mount"
            variant="fade"
            duration={MOTION_DURATION.fast}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4"
          >
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-orange-600 transition-colors py-1 group cursor-pointer"
              >
                <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                {t.projects.backToList}
              </button>
            ) : (
              <Link
                href={projectsHref}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-orange-600 transition-colors py-1 group cursor-pointer"
              >
                <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                {t.projects.backToList}
              </Link>
            )}

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              {onNavigateHome ? (
                <span onClick={onNavigateHome} className="hover:text-orange-600 cursor-pointer">
                  {isEn ? 'Home' : 'Trang chủ'}
                </span>
              ) : (
                <Link href={homeHref} className="hover:text-orange-600 cursor-pointer">
                  {isEn ? 'Home' : 'Trang chủ'}
                </Link>
              )}
              <ChevronRight size={12} />
              {onBack ? (
                <span onClick={onBack} className="hover:text-orange-600 cursor-pointer">
                  {isEn ? 'Projects' : 'Dự án'}
                </span>
              ) : (
                <Link href={projectsHref} className="hover:text-orange-600 cursor-pointer">
                  {isEn ? 'Projects' : 'Dự án'}
                </Link>
              )}
              <ChevronRight size={12} />
              <span className="text-slate-700 truncate max-w-[200px] font-semibold">
                {project.title}
              </span>
            </div>
          </Reveal>

          {/* Main Grid Layout: Wide Article + Sticky Factsheet Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-stretch">
            {/* LEFT COLUMN: Main Article Body */}
            <Reveal
              trigger="mount"
              variant="up"
              distance="sm"
              delay={0.06}
              className="space-y-5 bg-white border border-slate-200/80 p-6 sm:p-8 rounded-[12px] shadow-xs min-w-0"
            >
              {/* Title & Tagline Header */}
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 uppercase tracking-tight leading-snug">
                  {project.title}
                </h1>
                {project.tagline && (
                  <p className="text-xs sm:text-sm text-slate-600 font-medium italic leading-relaxed border-l-2 border-orange-500 pl-3">
                    "{project.tagline}"
                  </p>
                )}
              </div>

              {/* Main Article Content */}
              {project.content ? (
                <RichTextContent
                  className="ck-content article-rich-content"
                  html={sanitizeHtmlContent(project.content)}
                  workspace={isEn ? 'en' : 'vi'}
                />
              ) : (
                project.summary && (
                  <div className="space-y-4">
                    <h2 className="text-base sm:text-lg font-bold text-slate-950 uppercase tracking-tight pb-2 border-b border-slate-100">
                      {isEn ? 'Project Overview' : 'Tổng quan dự án'}
                    </h2>
                    <p className="text-sm text-slate-700 leading-relaxed font-normal text-justify">
                      {project.summary}
                    </p>
                  </div>
                )
              )}
            </Reveal>

            {/* RIGHT COLUMN: Project Factsheet & Metadata Sidebar */}
            <aside className="min-w-0">
              <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-[12px] shadow-xs lg:sticky lg:top-24">
                <Reveal trigger="mount" variant="fade" delay={0.14} className="space-y-5">
                  <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    {isEn ? 'Project Information' : 'Thông tin dự án'}
                  </h3>
                </div>

                <dl className="space-y-4 text-xs">
                  {project.customerName && (
                    <div className="flex flex-col space-y-1">
                      <dt className="text-slate-400 font-medium">{isEn ? 'Client / Investor:' : 'Chủ đầu tư / Khách hàng:'}</dt>
                      <dd className="font-bold text-slate-900">{project.customerName}</dd>
                    </div>
                  )}

                  {project.location && (
                    <div className="flex flex-col space-y-1">
                      <dt className="text-slate-400 font-medium">{isEn ? 'Location:' : 'Địa điểm thực hiện:'}</dt>
                      <dd className="font-bold text-slate-900 flex items-center gap-1.5">
                        <MapPin size={13} className="text-orange-600" />
                        {project.location}
                      </dd>
                    </div>
                  )}

                  {project.timeDisplay && (
                    <div className="flex flex-col space-y-1">
                      <dt className="text-slate-400 font-medium">{isEn ? 'Timeline:' : 'Thời gian triển khai:'}</dt>
                      <dd className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar size={13} className="text-orange-600" />
                        {project.timeDisplay}
                      </dd>
                    </div>
                  )}

                  {project.solution && (
                    <div className="flex flex-col space-y-1">
                      <dt className="text-slate-400 font-medium">{isEn ? 'Sector & Solution:' : 'Lĩnh vực & Giải pháp:'}</dt>
                      <dd className="font-bold text-slate-900">{project.solution}</dd>
                    </div>
                  )}
                </dl>

                {/* Technologies List */}
                {project.technologies && project.technologies.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      {isEn ? 'Applied Technologies & Solutions' : 'Công nghệ / Giải pháp ứng dụng'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {project.technologies.map((tech, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-semibold rounded-md flex items-center gap-1"
                        >
                          <CheckCircle2 size={11} className="text-orange-600 shrink-0" />
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Solutions / Products */}
                {project.relatedLinks && project.relatedLinks.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                      {isEn ? 'Related Products & Services' : 'Sản phẩm & Dịch vụ liên quan'}
                    </span>
                    <div className="space-y-2">
                      {project.relatedLinks.map((link) => {
                        const href = buildPublicDetailHref(
                          locale,
                          link.view,
                          link.slug || String(link.id)
                        );
                        return (
                          <Link
                            key={`${link.view}-${link.id}`}
                            href={href}
                            onClick={(event) => {
                              if (link.view === 'products' && onNavigateToProduct) {
                                event.preventDefault();
                                onNavigateToProduct(link.id);
                              } else if (link.view === 'services' && onNavigateToService) {
                                event.preventDefault();
                                onNavigateToService(String(link.id));
                              }
                            }}
                            className="p-3 bg-slate-50 hover:bg-orange-50/60 border border-slate-200 hover:border-orange-300 rounded-[8px] transition-all flex items-center justify-between group cursor-pointer"
                          >
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold uppercase text-orange-600 block">
                                {isEn ? (link.view === 'products' ? 'Product' : 'Service') : (link.view === 'products' ? 'Sản Phẩm' : 'Dịch Vụ')}
                              </span>
                              <p className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                                {link.label}
                              </p>
                            </div>
                            <ArrowRight
                              size={14}
                              className="text-slate-400 group-hover:text-orange-600 transition-transform group-hover:translate-x-1"
                            />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Consultation Button */}
                <button
                  type="button"
                  onClick={handleOpenConsultation}
                  className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs uppercase tracking-wider rounded-[8px] shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare size={15} /> {isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay'}
                </button>
                </Reveal>
              </div>
            </aside>
          </div>

          {/* Related Projects Section */}
          {project.relatedProjects && project.relatedProjects.length > 0 && (
            <section className="space-y-6 pt-6 border-t border-slate-200/80">
              <Reveal variant="up" distance="sm" className="flex justify-between items-end">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-600 block">
                    {isEn ? 'Other Projects' : 'Dự án khác'}
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-950 mt-1">
                    {isEn ? 'Featured Projects' : 'Dự án tiêu biểu'}
                  </h3>
                </div>
              </Reveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {project.relatedProjects.map((proj, idx) => (
                  <RevealItem
                    key={proj.id}
                    index={idx}
                    columns={3}
                    step={0.1}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className="flex"
                  >
                    <Link
                      href={locale === 'en' ? `/en/projects/${proj.slug}` : `/projects/${proj.slug}`}
                      className="w-full bg-white border border-slate-200 hover:border-orange-500 group cursor-pointer flex flex-col hover:shadow-md transition-all duration-300 rounded-[10px] overflow-hidden"
                    >
                      <div className="aspect-video overflow-hidden relative bg-slate-100">
                        {proj.image ? (
                          <img
                            src={proj.image}
                            alt={proj.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                        ) : null}
                      </div>
                      <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          {proj.solution && (
                            <span className="text-xs font-bold uppercase tracking-wider text-orange-600 block">
                              {proj.solution}
                            </span>
                          )}
                          <h4 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-orange-600 transition-colors">
                            {proj.title}
                          </h4>
                        </div>
                        <span className="text-[13px] font-bold text-orange-600 flex items-center gap-1 pt-2">
                          {isEn ? 'View details' : 'Xem chi tiết'}{' '}
                          <ArrowRight
                            size={14}
                            className="transition-transform group-hover:translate-x-1 text-orange-600"
                          />
                        </span>
                      </div>
                    </Link>
                  </RevealItem>
                ))}
              </div>
            </section>
          )}

          {/* CTA Section */}
          <Reveal
            as="section"
            variant="up"
            distance="sm"
            duration={MOTION_DURATION.base}
            className="py-12 px-6 sm:px-10 rounded-[12px] bg-gradient-to-br from-orange-600 via-amber-600 to-orange-700 text-white text-center relative overflow-hidden shadow-md space-y-5"
          >
            <div className="relative z-10 max-w-2xl mx-auto space-y-3">
              <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
                {isEn ? 'Ready to digitalize your project journey?' : 'Sẵn sàng khởi đầu hành trình số hóa dự án của bạn?'}
              </h2>
              <p className="text-white/90 text-xs sm:text-sm font-normal leading-relaxed">
                {isEn
                  ? 'Let CIC Technology experts support your engineering optimization, BIM adoption, and infrastructure digital transformation today.'
                  : 'Hãy để đội ngũ chuyên gia CIC Technology hỗ trợ bạn tối ưu hóa thiết kế, ứng dụng mô hình BIM và chuyển đổi số quy trình quản lý hạ tầng ngay hôm nay.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleOpenConsultation}
                  className="bg-white text-orange-600 hover:bg-slate-100 px-6 py-3 rounded-[8px] font-bold text-xs uppercase tracking-wider shadow-md transition-all hover:scale-105 cursor-pointer"
                >
                  {isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay'}
                </button>
                {onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    className="border border-white/60 hover:border-white text-white px-6 py-3 rounded-[8px] font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition-all cursor-pointer inline-flex items-center justify-center"
                  >
                    {isEn ? 'Explore All Projects' : 'Khám phá tất cả dự án'}
                  </button>
                ) : (
                  <Link
                    href={projectsHref}
                    className="border border-white/60 hover:border-white text-white px-6 py-3 rounded-[8px] font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition-all cursor-pointer inline-flex items-center justify-center"
                  >
                    {isEn ? 'Explore All Projects' : 'Khám phá tất cả dự án'}
                  </Link>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <ConsultationModal
        isOpen={isConsultationOpen}
        onClose={() => setIsConsultationOpen(false)}
        hotline={hotline}
        sourceContext={{
          formId: SYSTEM_FORM_IDS.homeConsultation,
          ctaId: SYSTEM_CTA_IDS.projectConsultation,
          ctaName: isEn ? 'Request Project Consultation' : 'Yêu cầu tư vấn ngay',
          placementKey: 'projects.detail.consultation',
          pageType: 'project_detail',
          pageId: String(project.id),
        }}
      />
    </div>
  );
}
