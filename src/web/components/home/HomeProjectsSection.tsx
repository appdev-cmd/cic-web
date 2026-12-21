'use client';

import React, { useState, CSSProperties } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ArrowUpRight } from 'lucide-react';
import { SectionHeader } from '@shared/components/Typography';
import { MOTION_DURATION, Reveal } from '@shared/motion';
import type { HomeProjectModel } from '@shared/page-content/models';
import { useI18n } from '@/shared/i18n';
import { sanitizeHref } from '@/shared/lib/sanitize';
import { buildLocalizedStaticHref, buildPublicDetailHref } from '@/web/utils/publicLinks';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

export interface HomeProjectsSectionProps {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  projects: HomeProjectModel[];
  setCurrentView: (view: any) => void;
  setActiveLink: (link: any) => void;
  setActiveProjectId: (id: any) => void;
  editMode?: boolean;
}

export const HomeProjectsSection: React.FC<HomeProjectsSectionProps> = ({
  title,
  subtitle,
  ctaLabel,
  ctaUrl,
  projects,
  setCurrentView,
  setActiveLink,
  setActiveProjectId,
  editMode,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [hoveredProjectIndex, setHoveredProjectIndex] = useState<number | null>(null);

  const isBuilder = !!editMode;

  return (
    <section data-page-builder-section-key="home.projects" id={SECTION_ANCHOR_IDS.homeProjects} className="py-10 sm:py-12 bg-white/40 relative overflow-hidden border-t border-slate-100 z-10">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <Reveal variant="up" distance="sm" disabled={isBuilder}>
          <SectionHeader 
            title={title || (isEn ? 'Featured Projects' : 'Dự án tiêu biểu')} 
            sub={subtitle || (isEn ? 'Building a comprehensive digital engineering technology ecosystem' : 'Kiến tạo hệ sinh thái giải pháp công nghệ kỹ thuật số toàn diện')} 
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
          />
        </Reveal>

        {/* 3 Cards Container: Static Grid in PageBuilder, Expanding Accordion on Live Site */}
        <Reveal variant="up" distance="md" delay={0.12} duration={MOTION_DURATION.slow} disabled={isBuilder}>
        <div 
          data-page-collection="project"
          onMouseLeave={() => {
            if (!isBuilder) setHoveredProjectIndex(null);
          }}
          className={
            isBuilder
              ? "grid grid-cols-1 md:grid-cols-3 gap-6 w-full"
              : "flex flex-col md:flex-row items-start justify-start gap-4 lg:gap-4 w-full"
          }
        >
          {projects.length > 0 ? (
            (() => {
              const displayProjects = projects.slice(0, 3);
              const totalVisible = displayProjects.length;

              return displayProjects.map((proj, i) => {
                const isHovered = !isBuilder && hoveredProjectIndex === i;

                // Base 1/3 column width matching "Tất cả" grid layout
                const baseWidth = '0 0 calc((100% - 2 * 1.5rem) / 3)';
                let flexStyle = baseWidth;

                if (!isBuilder && totalVisible === 3) {
                  if (hoveredProjectIndex !== null) {
                    flexStyle = isHovered ? '1.8 1 0%' : '1 1 0%';
                  } else {
                    flexStyle = '1 1 0%';
                  }
                }

                const targetId = String(proj.slug || proj.id);
                const projectHref = buildPublicDetailHref(locale, 'projects', targetId);

                const handleProjectClick = () => {
                  if (setActiveProjectId && targetId) {
                    setActiveProjectId(targetId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                  }
                  setCurrentView('projects');
                  setActiveLink(isEn ? 'Projects' : 'Dự án');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                };

                return (
                  <article
                    key={proj.entityId ?? proj.id}
                    onMouseEnter={() => {
                      if (!isBuilder) setHoveredProjectIndex(i);
                    }}
                    onFocus={() => {
                      if (!isBuilder) setHoveredProjectIndex(i);
                    }}
                    onClick={() => {
                      if (isBuilder) {
                        handleProjectClick();
                        return;
                      }
                      if (hoveredProjectIndex === i) {
                        handleProjectClick();
                      } else {
                        setHoveredProjectIndex(i);
                      }
                    }}
                    style={
                      !isBuilder
                        ? ({
                            ['--card-flex' as string]: flexStyle,
                            transition: 'flex 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                          } as CSSProperties)
                        : undefined
                    }
                    className={
                      !isBuilder
                        ? `group relative flex flex-col cursor-pointer w-full md:flex-[var(--card-flex)] ${
                            isHovered ? 'z-20' : 'z-10'
                          }`
                        : "group relative flex flex-col cursor-pointer w-full"
                    }
                  >
                    {/* 16:9 Aspect Ratio Image Box */}
                    <div className={`relative w-full aspect-video md:aspect-[16/9] overflow-hidden rounded-xl border transition-all duration-300 bg-slate-950 ${
                      isHovered 
                        ? 'shadow-xl border-orange-500/60 ring-2 ring-orange-500/20 -translate-y-1' 
                        : 'shadow-sm border-slate-200 group-hover:border-slate-300'
                    }`}>
                      {proj.img?.trim() ? (
                        <img 
                          src={proj.img.trim()} 
                          alt={proj.name} 
                          className={`w-full h-full object-cover transition-all duration-300 rounded-lg ${
                            isHovered ? 'scale-105 brightness-100' : 'scale-100 brightness-95 group-hover:scale-105'
                          }`}
                          referrerPolicy="no-referrer"
                        />
                      ) : null}

                      {/* Top Right Number Badge */}
                      <div className="absolute top-3.5 right-3.5 z-20">
                        <span className={`inline-flex items-center justify-center min-w-[36px] h-8 px-2.5 rounded-lg font-black text-xs tracking-wider shadow-sm transition-all duration-300 ${
                          isHovered 
                            ? 'bg-orange-600 text-white border border-orange-400/50 scale-105' 
                            : 'bg-slate-950/60 text-white/90 backdrop-blur-md border border-white/20'
                        }`}>
                          {String(i + 1).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Text Content INSIDE Card Overlay (Shown ONLY on live site when hovered) */}
                      <AnimatePresence>
                        {isHovered && (
                          <>
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/10 z-10"
                            />

                            <motion.div 
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 4 }}
                              transition={{ duration: 0.25, ease: 'easeOut' }}
                              className="absolute inset-x-4 bottom-4 md:inset-x-5 md:bottom-5 z-20 text-white"
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="px-2.5 py-0.5 bg-orange-600/90 text-white text-[10px] font-black uppercase tracking-widest rounded-[8px] backdrop-blur-sm">
                                  {proj.category || (proj.type === 'software' ? (isEn ? 'Software' : 'Phần mềm') : proj.type === 'equipment' ? (isEn ? 'Equipment' : 'Thiết bị') : (isEn ? 'Consulting' : 'Tư vấn'))}
                                </span>
                                <span className="text-slate-300 text-xs font-semibold">• {proj.location}</span>
                              </div>

                              <h3 className="text-base sm:text-lg md:text-xl font-black text-white leading-snug mb-1.5 tracking-tight drop-shadow-sm line-clamp-2">
                                {proj.name}
                              </h3>

                              {proj.client && (
                                <p className="text-slate-300 text-xs font-medium mb-2.5 line-clamp-1">
                                  <span className="text-orange-400 font-bold">{isEn ? 'Client:' : 'Khách hàng:'}</span> {proj.client}
                                </p>
                              )}

                              <div className="flex items-center justify-between gap-3 mt-1">
                                <div className="flex flex-wrap gap-1.5">
                                  {proj.tags?.slice(0, 2).map((tag: string) => (
                                    <span key={tag} className="px-2 py-0.5 bg-white/10 text-white text-[10px] font-bold rounded-[8px] border border-white/20 backdrop-blur-sm">
                                      {tag}
                                    </span>
                                  ))}
                                </div>

                                <Link
                                  href={projectHref}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isBuilder) e.preventDefault();
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1 bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider rounded-[8px] shadow-md transition-all shrink-0"
                                >
                                  {isEn ? 'Details' : 'Chi tiết'} <ArrowUpRight size={15} />
                                </Link>
                              </div>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Text Content BELOW Card */}
                    <div className={`mt-3 px-1 transition-all duration-300 ${
                      isHovered ? 'opacity-0 invisible pointer-events-none' : 'opacity-100 visible'
                    }`}>
                      <div className="text-orange-600 text-[11px] font-extrabold uppercase tracking-wider mb-1 truncate">
                        {proj.category || (proj.type === 'software' ? (isEn ? 'Software' : 'Phần mềm') : proj.type === 'equipment' ? (isEn ? 'Equipment' : 'Thiết bị') : (isEn ? 'Consulting' : 'Tư vấn'))}
                      </div>
                      <h3 className="text-slate-900 font-black text-base leading-snug line-clamp-2 group-hover:text-orange-600 transition-colors">
                        <Link
                          href={projectHref}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isBuilder) e.preventDefault();
                          }}
                          className="focus:outline-none"
                        >
                          {proj.name}
                        </Link>
                      </h3>
                      <p className="text-slate-500 text-xs font-medium line-clamp-1 mt-1">
                        {proj.client || proj.location}
                      </p>
                    </div>
                  </article>
                );
              });
            })()
          ) : (
            <div className="w-full flex flex-col items-center justify-center py-16 text-slate-500 font-medium bg-slate-50 rounded-[10px] border border-slate-200">
              {isEn ? 'No projects found matching your search.' : 'Không tìm thấy dự án nào phù hợp với từ khóa tìm kiếm.'}
            </div>
          )}
        </div>
        </Reveal>

        <div className="text-center mt-5 md:mt-6">
          <Link
            href={
              (ctaUrl ? sanitizeHref(ctaUrl, '') : '') ||
              buildLocalizedStaticHref(locale, '/projects', '/en/projects')
            }
            data-page-builder-config-path={JSON.stringify(['ctaLabel'])}
            data-page-builder-cta-key={JSON.stringify(['ctaUrl'])}
            onClick={(e) => {
              if (isBuilder) e.preventDefault();
            }}
            className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-black uppercase tracking-widest text-xs transition-all group btn-modern-interaction shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{ctaLabel || (isEn ? 'View All Projects' : 'Xem tất cả dự án')}</span> <ChevronRight className="inline-block group-hover:translate-x-1.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
};
