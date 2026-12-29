import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Database,
  Handshake,
  Layers,
  LayoutList,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { CmsMediaPickerItem } from '../../../data/MediaPickerDataSource';
import type {
  PageBuilderConfigValue,
  PageBuilderEntityOption,
  PageBuilderEntityType,
  PageBuilderPage,
  PageBuilderSection,
} from '../pageBuilderTypes';
import { entityTypeLabels, sectionDefinitions } from '../pageBuilderRegistry';
import { HeroSlidesDrawerTab } from './drawer/HeroSlidesDrawerTab';
import { EntitySourceDrawerTab } from './drawer/EntitySourceDrawerTab';
import {
  AwardsDrawerTab,
  EcosystemDrawerTab,
  PartnersDrawerTab,
} from './drawer/VisualCollectionDrawerTabs';
import {
  SectionLayoutDrawerTab,
  SelectedSectionDrawerTab,
} from './drawer/SectionStructureDrawerTabs';
import { OfferingsDrawerTab } from './drawer/OfferingsDrawerTab';
import { getReferenceDrawerBadgeCount } from './drawer/drawerUtils';

export type DataDrawerTab =
  | 'slides'
  | 'source:project'
  | 'source:event'
  | 'source:news'
  | 'sources'
  | 'awards'
  | 'partners'
  | 'ecosystem'
  | 'offerings'
  | 'layout'
  | 'section';

interface PageBuilderDataDrawerProps {
  open: boolean;
  initialTab?: DataDrawerTab;
  page: PageBuilderPage;
  selectedSectionId: string;
  activeHeroSlide: number;
  issues: Record<string, string[]>;
  entityOptions: PageBuilderEntityOption[];
  mediaImages: CmsMediaPickerItem[];
  onClose: () => void;
  onSelectSection: (sectionId: string) => void;
  onActiveHeroSlideChange: (index: number) => void;
  onUpdateSectionConfig: (
    sectionId: string,
    path: Array<string | number>,
    value: PageBuilderConfigValue
  ) => void;
  onPickImage: (sectionId: string, path: Array<string | number>, currentId: string) => void;
  onUpdateReference: (sectionId: string, entityType: PageBuilderEntityType, ids: string[]) => void;
  onUpdateReferenceSource: (
    sectionId: string,
    entityType: PageBuilderEntityType,
    source: NonNullable<PageBuilderSection['references']>[number]['source']
  ) => void;
  onUpdateSectionStructure: (sectionId: string, action: 'toggle' | 'up' | 'down') => void;
  onReorderSection?: (fromSectionId: string, toSectionId: string) => void;
}

const DRAG_EDGE_THRESHOLD_PX = 76;
const DRAG_MAX_SCROLL_STEP_PX = 16;

export const PageBuilderDataDrawer: React.FC<PageBuilderDataDrawerProps> = ({
  open,
  initialTab,
  page,
  selectedSectionId,
  activeHeroSlide,
  issues,
  entityOptions,
  mediaImages,
  onClose,
  onSelectSection,
  onActiveHeroSlideChange,
  onUpdateSectionConfig,
  onPickImage,
  onUpdateReference,
  onUpdateReferenceSource,
  onUpdateSectionStructure,
  onReorderSection,
}) => {
  const heroSection = page.draft.sections.find(
    (s) => s.sectionKey === 'home.hero' && Array.isArray(s.config.slides)
  );
  const awardsSection = page.draft.sections.find(
    (s) => s.sectionKey === 'home.awards' || s.sectionKey === 'about.awards'
  );
  const partnersSection = page.draft.sections.find(
    (s) => s.sectionKey === 'home.partners' || s.sectionKey === 'about.partners'
  );
  const ecosystemSection = page.draft.sections.find((s) => s.sectionKey === 'home.ecosystem');
  const offeringsSection = page.draft.sections.find((s) => s.sectionKey === 'about.offerings');

  const referenceEntries = useMemo(() => {
    const entries: Array<{
      tabId: DataDrawerTab;
      section: PageBuilderSection;
      entityType: PageBuilderEntityType;
      tabLabel: string;
    }> = [];
    for (const sec of page.draft.sections) {
      const def = sectionDefinitions[sec.sectionKey];
      const types = Object.keys(def?.referenceLimit ?? {}) as PageBuilderEntityType[];
      for (const entityType of types) {
        if (!['project', 'event', 'news'].includes(entityType)) continue;
        entries.push({
          tabId: `source:${entityType}` as DataDrawerTab,
          section: sec,
          entityType,
          tabLabel: `Nguồn ${entityTypeLabels[entityType]}`,
        });
      }
    }
    return entries;
  }, [page.draft.sections]);

  const availableTabs = useMemo(() => {
    const list: Array<{
      id: DataDrawerTab;
      label: string;
      badge?: number | string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [];

    if (heroSection && Array.isArray(heroSection.config.slides)) {
      list.push({
        id: 'slides',
        label: 'Slide Banner',
        badge: heroSection.config.slides.length,
        icon: Layers,
      });
    }

    for (const entry of referenceEntries) {
      list.push({
        id: entry.tabId,
        label: entry.tabLabel,
        badge: getReferenceDrawerBadgeCount(entry.section, entry.entityType, entityOptions),
        icon: Database,
      });
    }

    if (ecosystemSection && Array.isArray(ecosystemSection.config.items)) {
      list.push({
        id: 'ecosystem',
        label: 'Hệ sinh thái',
        badge: ecosystemSection.config.items.length,
        icon: Sparkles,
      });
    }

    if (offeringsSection) {
      const count = Array.isArray(offeringsSection.config.items)
        ? offeringsSection.config.items.length
        : 0;
      list.push({
        id: 'offerings',
        label: 'Sản phẩm & Dịch vụ',
        badge: count,
        icon: Briefcase,
      });
    }

    if (awardsSection) {
      const count = Array.isArray(awardsSection.config.items) ? awardsSection.config.items.length : 0;
      list.push({ id: 'awards', label: 'Giải thưởng', badge: count, icon: Award });
    }

    if (partnersSection) {
      const count = Array.isArray(partnersSection.config.items)
        ? partnersSection.config.items.length
        : 0;
      list.push({ id: 'partners', label: 'Logo Đối tác', badge: count, icon: Handshake });
    }

    list.push({
      id: 'layout',
      label: 'Ẩn/Hiện khu vực',
      badge: `${page.draft.sections.filter((s) => s.visible !== false).length}/${page.draft.sections.length}`,
      icon: LayoutList,
    });

    list.push({ id: 'section', label: 'Chi tiết mục chọn', icon: SlidersHorizontal });

    return list;
  }, [awardsSection, ecosystemSection, entityOptions, heroSection, offeringsSection, page.draft.sections, partnersSection, referenceEntries]);

  const resolveSmartInitialTab = (): DataDrawerTab => {
    if (initialTab) {
      if (initialTab === 'sources' && referenceEntries[0]) return referenceEntries[0].tabId;
      if (availableTabs.some((t) => t.id === initialTab)) return initialTab;
    }
    const sec = page.draft.sections.find((s) => s.id === selectedSectionId);
    if (sec?.sectionKey === 'home.hero' && availableTabs.some((t) => t.id === 'slides')) return 'slides';
    if (sec?.sectionKey === 'home.projects' && availableTabs.some((t) => t.id === 'source:project'))
      return 'source:project';
    if (sec?.sectionKey === 'home.events' && availableTabs.some((t) => t.id === 'source:event'))
      return 'source:event';
    if (sec?.sectionKey === 'home.news' && availableTabs.some((t) => t.id === 'source:news'))
      return 'source:news';
    if (sec?.sectionKey?.endsWith('.awards') && availableTabs.some((t) => t.id === 'awards'))
      return 'awards';
    if (sec?.sectionKey?.endsWith('.partners') && availableTabs.some((t) => t.id === 'partners'))
      return 'partners';
    if (sec?.sectionKey === 'home.ecosystem' && availableTabs.some((t) => t.id === 'ecosystem'))
      return 'ecosystem';
    if (sec?.sectionKey === 'home.developed_software' && availableTabs.some((t) => t.id === 'section'))
      return 'section';
    if (sec?.sectionKey === 'about.offerings' && availableTabs.some((t) => t.id === 'offerings'))
      return 'offerings';
    return availableTabs[0]?.id ?? 'layout';
  };

  const [activeTab, setActiveTab] = useState<DataDrawerTab>(resolveSmartInitialTab);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Partial<Record<DataDrawerTab, HTMLButtonElement | null>>>({});
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const autoScrollSpeedRef = useRef<number>(0);

  const stopDragAutoScroll = useCallback(() => {
    autoScrollSpeedRef.current = 0;
    if (autoScrollRafRef.current !== null) {
      window.cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const ensureAutoScrollLoop = useCallback(() => {
    if (autoScrollRafRef.current !== null) return;
    const step = () => {
      const container = bodyScrollRef.current;
      const speed = autoScrollSpeedRef.current;
      if (!container || speed === 0) {
        autoScrollRafRef.current = null;
        return;
      }
      container.scrollTop += speed;
      autoScrollRafRef.current = window.requestAnimationFrame(step);
    };
    autoScrollRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const updateTabScrollIndicators = useCallback(() => {
    const el = tabStripRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveTab(resolveSmartInitialTab());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, selectedSectionId]);

  useEffect(() => {
    if (!open) {
      stopDragAutoScroll();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onGlobalDragFinish = () => stopDragAutoScroll();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('dragend', onGlobalDragFinish);
    window.addEventListener('drop', onGlobalDragFinish);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('dragend', onGlobalDragFinish);
      window.removeEventListener('drop', onGlobalDragFinish);
      stopDragAutoScroll();
    };
  }, [open, onClose, stopDragAutoScroll]);

  useEffect(() => {
    if (!open) return;
    const el = tabStripRef.current;
    if (!el) return;

    updateTabScrollIndicators();
    el.addEventListener('scroll', updateTabScrollIndicators, { passive: true });
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateTabScrollIndicators())
        : null;
    observer?.observe(el);

    return () => {
      el.removeEventListener('scroll', updateTabScrollIndicators);
      observer?.disconnect();
    };
  }, [open, availableTabs.length, updateTabScrollIndicators]);

  useEffect(() => {
    if (!open) return;
    const activeButton = tabButtonRefs.current[activeTab];
    activeButton?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    bodyScrollRef.current?.scrollTo({ top: 0 });
  }, [open, activeTab]);

  if (!open) return null;

  const selectedSection =
    page.draft.sections.find((s) => s.id === selectedSectionId) ?? page.draft.sections[0];
  const activeRefEntry = referenceEntries.find((e) => e.tabId === activeTab);

  const handleTabStripWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = tabStripRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > 0 && Math.abs(e.deltaX) === 0) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  const scrollTabsBy = (delta: number) => {
    tabStripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleBodyDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    const container = bodyScrollRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const distTop = e.clientY - rect.top;
    const distBottom = rect.bottom - e.clientY;

    if (distTop >= 0 && distTop < DRAG_EDGE_THRESHOLD_PX) {
      const ratio = (DRAG_EDGE_THRESHOLD_PX - distTop) / DRAG_EDGE_THRESHOLD_PX;
      autoScrollSpeedRef.current = -Math.max(3, Math.ceil(ratio * DRAG_MAX_SCROLL_STEP_PX));
      ensureAutoScrollLoop();
    } else if (distBottom >= 0 && distBottom < DRAG_EDGE_THRESHOLD_PX) {
      const ratio = (DRAG_EDGE_THRESHOLD_PX - distBottom) / DRAG_EDGE_THRESHOLD_PX;
      autoScrollSpeedRef.current = Math.max(3, Math.ceil(ratio * DRAG_MAX_SCROLL_STEP_PX));
      ensureAutoScrollLoop();
    } else {
      stopDragAutoScroll();
    }
  };

  const handleBodyDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    const related = e.relatedTarget as Node | null;
    if (!related || !bodyScrollRef.current?.contains(related)) {
      stopDragAutoScroll();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý Slide Banner, Nguồn dữ liệu DB và Bố cục trang"
    >
      <div
        className="flex h-[min(86vh,760px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Quản lý Dữ liệu Trang &amp; Chọn nguồn hiển thị — {page.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Thay đổi được cập nhật tức thì trên khung giao diện bên dưới. Nhấn <strong>Lưu nháp</strong> hoặc <strong>Xuất bản</strong> khi hoàn tất.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Clean Horizontal Tab Strip with fixed height & smooth scroll */}
        <div className="relative flex shrink-0 items-center border-b border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/60">
          {canScrollLeft && (
            <div className="flex shrink-0 items-center pl-2 pr-1">
              <button
                type="button"
                onClick={() => scrollTabsBy(-220)}
                aria-label="Cuộn danh sách tab sang trái"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div
            ref={tabStripRef}
            onWheel={handleTabStripWheel}
            className="flex flex-1 items-center gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {availableTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabButtonRefs.current[tab.id] = node;
                  }}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-orange-600 bg-orange-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <div className="flex shrink-0 items-center pl-1 pr-2">
              <button
                type="button"
                onClick={() => scrollTabsBy(220)}
                aria-label="Cuộn danh sách tab sang phải"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Modal Body with stable scrollbar gutter & drag edge auto-scroll */}
        <div
          ref={bodyScrollRef}
          onDragOver={handleBodyDragOver}
          onDrop={stopDragAutoScroll}
          onDragEnd={stopDragAutoScroll}
          onDragLeave={handleBodyDragLeave}
          style={{ scrollbarGutter: 'stable' }}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-5"
        >
          {activeTab === 'slides' && heroSection && (
            <HeroSlidesDrawerTab
              heroSection={heroSection}
              activeHeroSlide={activeHeroSlide}
              mediaImages={mediaImages}
              entityOptions={entityOptions}
              onSelectSection={onSelectSection}
              onActiveHeroSlideChange={onActiveHeroSlideChange}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}

          {activeRefEntry && (
            <EntitySourceDrawerTab
              section={activeRefEntry.section}
              entityType={activeRefEntry.entityType}
              entityOptions={entityOptions}
              onUpdateReference={onUpdateReference}
              onUpdateReferenceSource={onUpdateReferenceSource}
            />
          )}

          {activeTab === 'ecosystem' && ecosystemSection && (
            <EcosystemDrawerTab
              section={ecosystemSection}
              mediaImages={mediaImages}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}

          {activeTab === 'offerings' && offeringsSection && (
            <OfferingsDrawerTab
              section={offeringsSection}
              mediaImages={mediaImages}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}

          {activeTab === 'awards' && awardsSection && (
            <AwardsDrawerTab
              section={awardsSection}
              mediaImages={mediaImages}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}

          {activeTab === 'partners' && partnersSection && (
            <PartnersDrawerTab
              section={partnersSection}
              mediaImages={mediaImages}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}

          {activeTab === 'layout' && (
            <SectionLayoutDrawerTab
              sections={page.draft.sections}
              selectedSectionId={selectedSection?.id}
              issues={issues}
              onSelectSection={onSelectSection}
              onClose={onClose}
              onUpdateSectionStructure={onUpdateSectionStructure}
              onReorderSection={onReorderSection}
            />
          )}

          {activeTab === 'section' && selectedSection && (
            <SelectedSectionDrawerTab
              sections={page.draft.sections}
              selectedSection={selectedSection}
              issues={issues}
              mediaImages={mediaImages}
              entityOptions={entityOptions}
              onSelectSection={onSelectSection}
              onActiveHeroSlideChange={onActiveHeroSlideChange}
              onUpdateSectionConfig={onUpdateSectionConfig}
              onPickImage={onPickImage}
            />
          )}
        </div>
      </div>
    </div>
  );
};
