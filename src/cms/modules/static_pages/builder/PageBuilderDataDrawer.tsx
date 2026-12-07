import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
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
}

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
      const ref = entry.section.references?.find((r) => r.entityType === entry.entityType);
      list.push({
        id: entry.tabId,
        label: entry.tabLabel,
        badge: ref?.entityIds.length ?? 0,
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
  }, [
    awardsSection,
    ecosystemSection,
    heroSection,
    offeringsSection,
    page.draft.sections,
    partnersSection,
    referenceEntries,
  ]);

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
    if (sec?.sectionKey === 'about.offerings' && availableTabs.some((t) => t.id === 'offerings'))
      return 'offerings';
    return availableTabs[0]?.id ?? 'layout';
  };

  const [activeTab, setActiveTab] = useState<DataDrawerTab>(resolveSmartInitialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(resolveSmartInitialTab());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, selectedSectionId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedSection =
    page.draft.sections.find((s) => s.id === selectedSectionId) ?? page.draft.sections[0];
  const activeRefEntry = referenceEntries.find((e) => e.tabId === activeTab);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý Slide Banner, Nguồn dữ liệu DB và Bố cục trang"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Clean Horizontal Tab Pills */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50/90 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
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

        {/* Modal Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {activeTab === 'slides' && heroSection && (
            <HeroSlidesDrawerTab
              heroSection={heroSection}
              activeHeroSlide={activeHeroSlide}
              mediaImages={mediaImages}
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
              onUpdateSectionConfig={onUpdateSectionConfig}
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
