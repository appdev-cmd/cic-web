'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { ProjectDetailViewModel } from '@/features/projects/types';
import {
  PROJECT_BLOCK_META,
  type ProjectPageConfig,
} from '@/features/projects/domain/projectLayoutContract';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { useI18n } from '@/shared/i18n';
import { ConsultationModal } from '@/web/components/ConsultationModal';
import { ServiceLightboxModal } from '@/web/features/services/landing/blocks/ServiceLightboxModal';
import {
  StudioInsertDivider,
  StudioSectionFrame,
} from '@/web/features/services/landing/blocks/StudioSectionFrame';
import { ProjectBlockRenderer } from './ProjectBlockRenderer';
import { ProjectFactBar } from './ProjectFactBar';
import { ProjectHeroSection } from './ProjectHeroSection';
import { ProjectRelatedAndCta } from './ProjectRelatedAndCta';
import { ProjectSidebarCard } from './ProjectSidebarCard';

export type ProjectStudioTarget = 'hero' | 'facts' | 'sidebar' | 'cta' | string;

export interface ProjectStudioHandlers {
  selectedId: ProjectStudioTarget | null;
  onSelect: (id: ProjectStudioTarget) => void;
  onMoveBlock: (index: number, delta: -1 | 1) => void;
  onToggleBlockVisible: (index: number) => void;
  onDuplicateBlock: (index: number) => void;
  onDeleteBlock: (index: number) => void;
  onInsertBlockAt: (index: number) => void;
}

interface ProjectPageBuilderViewProps {
  project: ProjectDetailViewModel;
  config: ProjectPageConfig;
  localeOverride?: 'vi' | 'en';
  studio?: ProjectStudioHandlers;
  onBack?: () => void;
  onNavigateHome?: () => void;
  onNavigateToProduct?: (id: number | string) => void;
  onNavigateToService?: (id: string) => void;
  onOpenConsultation?: () => void;
}

export function ProjectPageBuilderView({
  project,
  config,
  localeOverride,
  studio,
  onBack,
  onNavigateHome,
  onNavigateToProduct,
  onNavigateToService,
  onOpenConsultation,
}: ProjectPageBuilderViewProps) {
  const { t, locale: contextLocale } = useI18n();
  const locale = localeOverride ?? (contextLocale === 'en' ? 'en' : 'vi');
  const isEn = locale === 'en';
  const { settings } = usePublicSettings();
  const hotline = settings?.values?.tel?.trim() || undefined;
  const [isConsultationOpen, setIsConsultationOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  const homeHref = isEn ? '/en' : '/';
  const projectsHref = isEn ? '/en/projects' : '/projects';
  const isStudio = Boolean(studio);
  const isStickyColumn = config.sidebarMode === 'sticky-column';

  const handleOpenConsultation = () => {
    if (isStudio) {
      studio?.onSelect('sidebar');
      return;
    }
    if (onOpenConsultation) {
      onOpenConsultation();
    } else {
      setIsConsultationOpen(true);
    }
  };

  const renderSidebar = (variant: 'soft' | 'card') => (
    <ProjectSidebarCard
      project={project}
      sidebar={config.sidebar}
      locale={locale}
      variant={variant}
      sticky={!isStudio}
      onOpenConsultation={handleOpenConsultation}
      onNavigateToProduct={onNavigateToProduct}
      onNavigateToService={onNavigateToService}
    />
  );

  const heroNode = (
    <ProjectHeroSection
      hero={config.hero}
      fallbackTitle={project.title}
      fallbackTagline={project.tagline}
      fallbackEyebrow={project.solution}
      fallbackImage={project.image}
      disableAnchorNavigation={isStudio}
    />
  );

  const factsNode = <ProjectFactBar facts={config.facts} />;

  const renderBlockContent = (
    block: ProjectPageConfig['blocks'][number],
    mode: 'section' | 'card',
  ) => {
    const wrappedSidebar =
      isStudio && mode === 'section' && block.type === 'overview' && block.showSidebar !== false
        ? (
          <div
            data-studio-control="true"
            onClick={(e) => {
              e.stopPropagation();
              studio?.onSelect('sidebar');
            }}
            className={`cursor-pointer rounded-xl transition-shadow ${
              studio?.selectedId === 'sidebar'
                ? 'ring-2 ring-orange-600'
                : 'hover:ring-2 hover:ring-orange-400/80'
            }`}
          >
            {renderSidebar('soft')}
          </div>
        )
        : mode === 'section'
          ? renderSidebar('soft')
          : undefined;

    return (
      <ProjectBlockRenderer
        block={block}
        mode={mode}
        isEn={isEn}
        disableMotion={isStudio}
        sidebarNode={wrappedSidebar}
        onOpenLightbox={isStudio ? undefined : (img) => setLightboxImage(img)}
      />
    );
  };

  const visibleBlocks = isStudio
    ? config.blocks
    : config.blocks.filter((b) => b.visible !== false);

  return (
    <div className={isStickyColumn ? 'bg-slate-50/50 text-slate-950' : 'bg-white text-slate-950'}>
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        {onBack && !isStudio ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 hover:text-orange-600 transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} />
            {t.projects.backToList}
          </button>
        ) : (
          <Link
            href={projectsHref}
            onClick={(e) => {
              if (isStudio) e.preventDefault();
            }}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft size={15} />
            {t.projects.backToList}
          </Link>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          {onNavigateHome && !isStudio ? (
            <button type="button" onClick={onNavigateHome} className="hover:text-orange-600 cursor-pointer">
              {isEn ? 'Home' : 'Trang chủ'}
            </button>
          ) : (
            <Link
              href={homeHref}
              onClick={(e) => {
                if (isStudio) e.preventDefault();
              }}
              className="hover:text-orange-600"
            >
              {isEn ? 'Home' : 'Trang chủ'}
            </Link>
          )}
          <ChevronRight size={12} />
          <Link
            href={projectsHref}
            onClick={(e) => {
              if (isStudio) e.preventDefault();
            }}
            className="hover:text-orange-600"
          >
            {isEn ? 'Projects' : 'Dự án'}
          </Link>
          <ChevronRight size={12} />
          <span className="text-slate-800 font-semibold truncate max-w-[240px]">
            {project.title}
          </span>
        </div>
      </div>

      {/* Hero */}
      {studio ? (
        <StudioSectionFrame
          id="hero"
          label="Hero Banner"
          isHero
          selected={studio.selectedId === 'hero'}
          onSelect={() => studio.onSelect('hero')}
        >
          {heroNode}
        </StudioSectionFrame>
      ) : (
        heroNode
      )}

      {/* Floating Connected Fact Bar */}
      {studio ? (
        <StudioSectionFrame
          id="facts"
          label={`Thanh chỉ số (${config.facts.length})`}
          isHero
          selected={studio.selectedId === 'facts'}
          onSelect={() => studio.onSelect('facts')}
        >
          {config.facts.length > 0 ? (
            factsNode
          ) : (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 relative z-10">
              <div className="rounded-xl border border-dashed border-orange-300 bg-white p-4 text-center text-xs font-semibold text-orange-700">
                Nhấp để thêm thanh chỉ số nổi (3 hoặc 4 ô)
              </div>
            </div>
          )}
        </StudioSectionFrame>
      ) : (
        factsNode
      )}

      {/* Body Layout */}
      {isStickyColumn ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-8 items-start">
            <article className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 shadow-xs min-w-0">
              {studio ? (
                <StudioInsertDivider
                  label="Thêm Block đầu tiên"
                  alwaysVisible={visibleBlocks.length === 0}
                  onInsert={() => studio.onInsertBlockAt(0)}
                />
              ) : null}

              {visibleBlocks.map((block, idx) => (
                <React.Fragment key={block.id}>
                  {studio ? (
                    <StudioSectionFrame
                      id={block.id}
                      label={PROJECT_BLOCK_META[block.type].labelVi}
                      selected={studio.selectedId === block.id}
                      isHidden={block.visible === false}
                      canMoveUp={idx > 0}
                      canMoveDown={idx < visibleBlocks.length - 1}
                      onSelect={() => studio.onSelect(block.id)}
                      onMoveUp={() => studio.onMoveBlock(idx, -1)}
                      onMoveDown={() => studio.onMoveBlock(idx, 1)}
                      onToggleVisible={() => studio.onToggleBlockVisible(idx)}
                      onDuplicate={() => studio.onDuplicateBlock(idx)}
                      onDelete={() => studio.onDeleteBlock(idx)}
                    >
                      <div className="rounded-xl px-1">{renderBlockContent(block, 'card')}</div>
                    </StudioSectionFrame>
                  ) : (
                    renderBlockContent(block, 'card')
                  )}

                  {studio ? (
                    <StudioInsertDivider onInsert={() => studio.onInsertBlockAt(idx + 1)} />
                  ) : null}
                </React.Fragment>
              ))}
            </article>

            {studio ? (
              <StudioSectionFrame
                id="sidebar"
                label="Sidebar thông tin"
                isHero
                selected={studio.selectedId === 'sidebar'}
                onSelect={() => studio.onSelect('sidebar')}
              >
                {renderSidebar('card')}
              </StudioSectionFrame>
            ) : (
              renderSidebar('card')
            )}
          </div>
        </div>
      ) : (
        <div className="pt-2">
          {studio ? (
            <StudioInsertDivider
              label="Thêm Block đầu tiên"
              alwaysVisible={visibleBlocks.length === 0}
              onInsert={() => studio.onInsertBlockAt(0)}
            />
          ) : null}

          {visibleBlocks.map((block, idx) => (
            <React.Fragment key={block.id}>
              {studio ? (
                <StudioSectionFrame
                  id={block.id}
                  label={PROJECT_BLOCK_META[block.type].labelVi}
                  selected={studio.selectedId === block.id}
                  isHidden={block.visible === false}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < visibleBlocks.length - 1}
                  onSelect={() => studio.onSelect(block.id)}
                  onMoveUp={() => studio.onMoveBlock(idx, -1)}
                  onMoveDown={() => studio.onMoveBlock(idx, 1)}
                  onToggleVisible={() => studio.onToggleBlockVisible(idx)}
                  onDuplicate={() => studio.onDuplicateBlock(idx)}
                  onDelete={() => studio.onDeleteBlock(idx)}
                >
                  {renderBlockContent(block, 'section')}
                </StudioSectionFrame>
              ) : (
                renderBlockContent(block, 'section')
              )}

              {studio ? (
                <StudioInsertDivider onInsert={() => studio.onInsertBlockAt(idx + 1)} />
              ) : null}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Related Projects & CTA Banner */}
      {studio ? (
        <StudioSectionFrame
          id="cta"
          label="Dự án liên quan & CTA"
          isHero
          selected={studio.selectedId === 'cta'}
          onSelect={() => studio.onSelect('cta')}
        >
          <ProjectRelatedAndCta
            relatedProjects={project.relatedProjects}
            showRelated={config.showRelatedProjects}
            showCta={config.showCtaBanner}
            ctaBanner={config.ctaBanner}
            locale={locale}
            projectsHref={projectsHref}
            onBack={onBack}
            onOpenConsultation={() => studio.onSelect('cta')}
          />
        </StudioSectionFrame>
      ) : (
        <ProjectRelatedAndCta
          relatedProjects={project.relatedProjects}
          showRelated={config.showRelatedProjects}
          showCta={config.showCtaBanner}
          ctaBanner={config.ctaBanner}
          locale={locale}
          projectsHref={projectsHref}
          onBack={onBack}
          onOpenConsultation={handleOpenConsultation}
        />
      )}

      {!isStudio ? (
        <>
          <ServiceLightboxModal
            image={lightboxImage}
            onClose={() => setLightboxImage(null)}
          />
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
        </>
      ) : null}
    </div>
  );
}
