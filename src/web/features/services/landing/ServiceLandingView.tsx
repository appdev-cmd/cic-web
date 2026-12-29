'use client';

import { Fragment, useMemo, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import {
  type ServiceLandingBlock,
  type ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { SERVICE_BLOCK_META } from '@/features/services/domain/serviceLandingDefaults';
import { typeH2, typeH4, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, MotionProvider, Reveal, RevealItem } from '@shared/motion';
import type { Product } from '@shared/types';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import type { ServiceDetail } from '../types';
import { FeatureGalleryBlock } from './blocks/FeatureGalleryBlock';
import { MetricsTableBlock } from './blocks/MetricsTableBlock';
import { OverviewHighlightsBlock } from './blocks/OverviewHighlightsBlock';
import { ProjectsShowcaseBlock } from './blocks/ProjectsShowcaseBlock';
import { RelatedProductsBlock } from './blocks/RelatedProductsBlock';
import { ServiceLandingContactBlock } from './blocks/ServiceLandingContactBlock';
import { ServiceLandingHero } from './blocks/ServiceLandingHero';
import { ServiceLightboxModal } from './blocks/ServiceLightboxModal';
import { SolutionsGroupBlock } from './blocks/SolutionsGroupBlock';
import { StudioInsertDivider, StudioSectionFrame } from './blocks/StudioSectionFrame';
import { TimelineStepsBlock } from './blocks/TimelineStepsBlock';
import { SERVICE_THEME_PALETTES } from './themeTokens';

export interface ServiceLandingStudioBridge {
  selectedId: 'hero' | string | null;
  onSelect: (id: 'hero' | string) => void;
  onMoveBlock: (index: number, delta: -1 | 1) => void;
  onToggleVisible: (index: number) => void;
  onDuplicateBlock: (index: number) => void;
  onDeleteBlock: (index: number) => void;
  onRequestInsertAt: (insertIndex: number) => void;
}

interface ServiceLandingViewProps {
  service: ServiceDetail;
  allServices: ServiceDetail[];
  relatedProducts: Product[];
  locale: 'vi' | 'en';
  hotline: string;
  email: string;
  studio?: ServiceLandingStudioBridge;
  onNavigateHome?: () => void;
  onNavigateToList?: () => void;
  onSelectService?: (id: string) => void;
}

export function ServiceLandingView({
  service,
  allServices,
  relatedProducts,
  locale,
  hotline,
  email,
  studio,
  onNavigateHome,
  onNavigateToList,
  onSelectService,
}: ServiceLandingViewProps) {
  const isEn = locale === 'en';
  const config = service.landingConfig;
  const accent: ServiceThemeAccent = service.themeAccent ?? 'orange';
  const p = SERVICE_THEME_PALETTES[accent];
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  const allBlocks = useMemo(() => config?.blocks ?? [], [config]);

  const displayedBlocks = useMemo(
    () => (studio ? allBlocks : allBlocks.filter((b) => b.visible !== false)),
    [allBlocks, studio],
  );

  const navItems = useMemo(
    () =>
      allBlocks
        .filter((b) => b.visible !== false && Boolean(b.navLabel?.trim()))
        .map((b) => ({ id: b.id || 'lien-he', label: b.navLabel!.trim() })),
    [allBlocks],
  );

  const otherServices = useMemo(
    () => allServices.filter((s) => s.id !== service.id).slice(0, 4),
    [allServices, service.id],
  );

  if (!config) return null;

  const renderBlock = (block: ServiceLandingBlock) => {
    switch (block.type) {
      case 'overview_highlights':
        return <OverviewHighlightsBlock key={block.id} block={block} accent={accent} />;
      case 'solutions_group':
        return (
          <SolutionsGroupBlock
            key={block.id}
            block={block}
            accent={accent}
            onOpenLightbox={setLightboxImage}
          />
        );
      case 'feature_gallery':
        return (
          <FeatureGalleryBlock
            key={block.id}
            block={block}
            accent={accent}
            onOpenLightbox={setLightboxImage}
          />
        );
      case 'timeline_steps':
        return <TimelineStepsBlock key={block.id} block={block} accent={accent} />;
      case 'metrics_table':
        return <MetricsTableBlock key={block.id} block={block} accent={accent} />;
      case 'projects_showcase':
        return (
          <ProjectsShowcaseBlock
            key={block.id}
            block={block}
            accent={accent}
            onOpenLightbox={setLightboxImage}
          />
        );
      case 'related_products':
        return (
          <RelatedProductsBlock
            key={block.id}
            block={block}
            accent={accent}
            products={relatedProducts}
            isEn={isEn}
          />
        );
      case 'contact_cta':
        return (
          <ServiceLandingContactBlock
            key={block.id}
            block={block}
            accent={accent}
            serviceId={service.id}
            serviceTitle={service.title}
            defaultHotline={hotline}
            defaultEmail={email}
            isEn={isEn}
          />
        );
    }
  };

  const heroNode = (
    <ServiceLandingHero
      hero={config.hero}
      serviceTitle={service.title}
      accent={accent}
      isEn={isEn}
      onNavigateHome={onNavigateHome}
      onNavigateToList={onNavigateToList}
    />
  );

  const rootStyle = studio
    ? ({ '--public-header-height': '0px' } as CSSProperties)
    : undefined;

  return (
    <MotionProvider enabled={!studio}>
      <div className="min-h-screen bg-white" style={rootStyle}>
      {studio ? (
        <StudioSectionFrame
          id="hero"
          label="Hero"
          isHero
          selected={studio.selectedId === 'hero'}
          onSelect={() => studio.onSelect('hero')}
        >
          {heroNode}
        </StudioSectionFrame>
      ) : (
        heroNode
      )}

      {config.showStickyNav !== false && navItems.length > 0 && (
        <div className="sticky top-[var(--public-header-height)] z-30 bg-white border-b border-slate-200 shadow-xs">
          <nav
            aria-label={isEn ? 'Page sections' : 'Mục lục trang'}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 sm:gap-8 overflow-x-auto"
          >
            {config.wayfindingCode?.trim() && (
              <span className="text-[11.5px] font-bold text-slate-900 pr-4 border-r border-slate-300 whitespace-nowrap shrink-0">
                {config.wayfindingCode.trim()}
              </span>
            )}
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  if (studio) {
                    e.preventDefault();
                    return;
                  }
                  const target = document.getElementById(item.id);
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.history.replaceState(null, '', `#${item.id}`);
                  }
                }}
                className={`py-4 text-sm font-semibold text-slate-600 whitespace-nowrap transition-colors ${p.accentTextHover}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}

      {studio ? (
        <>
          {displayedBlocks.map((block, idx) => (
            <Fragment key={block.id}>
              <StudioInsertDivider onInsert={() => studio.onRequestInsertAt(idx)} />
              <StudioSectionFrame
                id={block.id}
                label={SERVICE_BLOCK_META[block.type].labelVi}
                selected={studio.selectedId === block.id}
                isHidden={block.visible === false}
                canMoveUp={idx > 0}
                canMoveDown={idx < displayedBlocks.length - 1}
                onSelect={() => studio.onSelect(block.id)}
                onMoveUp={() => studio.onMoveBlock(idx, -1)}
                onMoveDown={() => studio.onMoveBlock(idx, 1)}
                onToggleVisible={() => studio.onToggleVisible(idx)}
                onDuplicate={() => studio.onDuplicateBlock(idx)}
                onDelete={() => studio.onDeleteBlock(idx)}
              >
                {renderBlock(block)}
              </StudioSectionFrame>
            </Fragment>
          ))}
          <StudioInsertDivider
            alwaysVisible
            label={displayedBlocks.length === 0 ? 'Thêm Block đầu tiên' : 'Thêm Block mới vào cuối trang'}
            onInsert={() => studio.onRequestInsertAt(displayedBlocks.length)}
          />
        </>
      ) : (
        displayedBlocks.map(renderBlock)
      )}

      {config.showRelatedServices !== false && otherServices.length > 0 && (
        <section className="py-14 md:py-16 bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal variant="up" distance="sm" className="mb-9">
              <span className={`block ${typeLabel} mb-2.5 ${p.eyebrow}`}>
                {isEn ? 'SERVICE ECOSYSTEM' : 'HỆ SINH THÁI DỊCH VỤ'}
              </span>
              <h2 className={`${typeH2} !normal-case text-slate-900`}>
                {isEn
                  ? 'Connected expertise. Expanded value.'
                  : 'Kết nối chuyên môn. Mở rộng giá trị.'}
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {otherServices.map((item, idx) => {
                const href = buildPublicDetailHref(locale, 'services', item.slug || item.id);
                return (
                  <RevealItem
                    key={item.id}
                    index={idx}
                    columns={4}
                    step={0.08}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className="flex"
                  >
                    <a
                      href={href}
                      onClick={(e) => {
                        if (!onSelectService || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        onSelectService(item.id);
                      }}
                      className="group w-full border-t-2 border-slate-200 hover:border-t-orange-600 pt-5 flex flex-col items-start transition-colors"
                    >
                      <Layers size={24} className={p.accentText} />
                      <strong className={`${typeH4} text-slate-900 mt-4 mb-3 group-hover:text-orange-600 transition-colors`}>
                        {item.title}
                      </strong>
                      <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-slate-800">
                        <span>{isEn ? 'View service' : 'Xem dịch vụ'}</span>
                        <ArrowUpRight size={13} />
                      </span>
                    </a>
                  </RevealItem>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <ServiceLightboxModal
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
        isEn={isEn}
      />
      </div>
    </MotionProvider>
  );
}
