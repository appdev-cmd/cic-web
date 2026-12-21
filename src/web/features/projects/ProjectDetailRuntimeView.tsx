'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MOTION_DURATION, Reveal } from '@shared/motion';
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Calendar,
  CheckCircle2,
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
import { ProjectPageBuilderView } from './layouts/ProjectPageBuilderView';
import { ProjectRelatedAndCta } from './layouts/ProjectRelatedAndCta';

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

  if (project.layoutMode && project.layoutMode !== 'classic' && project.layoutConfig) {
    return (
      <ProjectPageBuilderView
        project={project}
        config={project.layoutConfig}
        onBack={onBack}
        onNavigateHome={onNavigateHome}
        onNavigateToProduct={onNavigateToProduct}
        onNavigateToService={onNavigateToService}
        onOpenConsultation={onOpenConsultation}
      />
    );
  }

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

          {/* Related Projects & CTA Section */}
          <ProjectRelatedAndCta
            relatedProjects={project.relatedProjects}
            showRelated
            showCta
            locale={isEn ? 'en' : 'vi'}
            projectsHref={projectsHref}
            onBack={onBack}
            onOpenConsultation={handleOpenConsultation}
          />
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
