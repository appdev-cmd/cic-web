'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import type { ProjectDetailViewModel } from '@/features/projects/types';
import type { ProjectSidebarConfig } from '@/features/projects/domain/projectLayoutContract';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface ProjectSidebarCardProps {
  project: ProjectDetailViewModel;
  sidebar: ProjectSidebarConfig;
  locale: 'vi' | 'en';
  variant?: 'soft' | 'card';
  sticky?: boolean;
  onOpenConsultation: () => void;
  onNavigateToProduct?: (id: number | string) => void;
  onNavigateToService?: (id: string) => void;
}

export function ProjectSidebarCard({
  project,
  sidebar,
  locale,
  variant = 'card',
  sticky = true,
  onOpenConsultation,
  onNavigateToProduct,
  onNavigateToService,
}: ProjectSidebarCardProps) {
  const isEn = locale === 'en';
  const title = sidebar.title?.trim() || (isEn ? 'Project Information' : 'Thông tin dự án');
  const tagsHeading =
    sidebar.tagsHeading?.trim() ||
    (sidebar.tagsStyle === 'pills'
      ? isEn
        ? 'Applied Standards & Regulations'
        : 'Tiêu chuẩn & Pháp lý áp dụng'
      : isEn
        ? 'Applied Technologies & Solutions'
        : 'Công nghệ / Giải pháp ứng dụng');
  const ctaLabel =
    sidebar.ctaLabel?.trim() || (isEn ? 'Request Consultation' : 'Yêu cầu tư vấn ngay');

  const surfaceClass =
    variant === 'soft'
      ? 'bg-slate-50 border border-slate-200/80 p-6 sm:p-7 rounded-xl'
      : 'bg-white border border-slate-200/80 p-6 sm:p-7 rounded-2xl shadow-xs';

  return (
    <aside className={`${surfaceClass} ${sticky ? 'lg:sticky lg:top-24' : ''}`}>
      <h3 className="text-base font-extrabold uppercase tracking-wider text-slate-950 pb-4 mb-5 border-b border-slate-200/80">
        {title}
      </h3>

      <dl className="space-y-4 text-sm mb-6">
        {project.customerName ? (
          <div>
            <dt className="text-xs text-slate-500">
              {isEn ? 'Client / Investor' : 'Chủ đầu tư / Khách hàng'}
            </dt>
            <dd className="font-bold text-slate-950 mt-0.5">{project.customerName}</dd>
          </div>
        ) : null}

        {project.location ? (
          <div>
            <dt className="text-xs text-slate-500">
              {isEn ? 'Location' : 'Địa điểm thực hiện'}
            </dt>
            <dd className="font-bold text-slate-950 mt-0.5">{project.location}</dd>
          </div>
        ) : null}

        {project.timeDisplay && project.timeDisplay !== '—' ? (
          <div>
            <dt className="text-xs text-slate-500">
              {isEn ? 'Timeline' : 'Thời gian thực hiện'}
            </dt>
            <dd className="font-bold text-slate-950 mt-0.5">{project.timeDisplay}</dd>
          </div>
        ) : null}

        {project.solution ? (
          <div>
            <dt className="text-xs text-slate-500">
              {isEn ? 'Sector & Solution' : 'Lĩnh vực & Giải pháp'}
            </dt>
            <dd className="font-bold text-slate-950 mt-0.5">{project.solution}</dd>
          </div>
        ) : null}
      </dl>

      {project.technologies && project.technologies.length > 0 ? (
        <div className="pt-4 border-t border-slate-200 mb-6">
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-slate-950 mb-3">
            {tagsHeading}
          </h4>
          {sidebar.tagsStyle === 'pills' ? (
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((tech, idx) => (
                <span
                  key={`${tech}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700"
                >
                  <Check size={13} className="text-orange-600 shrink-0" />
                  {tech}
                </span>
              ))}
            </div>
          ) : (
            <ul className="space-y-2 text-sm text-slate-700 font-medium">
              {project.technologies.map((tech, idx) => (
                <li key={`${tech}-${idx}`} className="flex items-start gap-2">
                  <span className="text-orange-600 leading-5">•</span>
                  <span>{tech}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {sidebar.showRelatedLinks !== false &&
      project.relatedLinks &&
      project.relatedLinks.length > 0 ? (
        <div className="pt-4 border-t border-slate-200 mb-6 space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {isEn ? 'Related Products & Services' : 'Sản phẩm & Dịch vụ liên quan'}
          </h4>
          <div className="space-y-2">
            {project.relatedLinks.map((link) => {
              const href = buildPublicDetailHref(
                locale,
                link.view,
                link.slug || String(link.id),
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
                  className="p-3 bg-slate-50 hover:bg-orange-50/60 border border-slate-200 hover:border-orange-300 rounded-lg transition-colors flex items-center justify-between group"
                >
                  <div className="min-w-0 pr-2">
                    <span className="text-[11px] font-bold uppercase text-orange-600 block">
                      {isEn
                        ? link.view === 'products'
                          ? 'Product'
                          : 'Service'
                        : link.view === 'products'
                          ? 'Sản phẩm'
                          : 'Dịch vụ'}
                    </span>
                    <p className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                      {link.label}
                    </p>
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-slate-400 shrink-0 group-hover:text-orange-600 transition-transform group-hover:translate-x-1"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      {sidebar.showConsultationButton !== false ? (
        <button
          type="button"
          onClick={onOpenConsultation}
          className="block text-center w-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold uppercase tracking-wider py-3.5 px-4 rounded-xl transition-colors shadow-sm cursor-pointer"
        >
          {ctaLabel}
        </button>
      ) : null}
    </aside>
  );
}
