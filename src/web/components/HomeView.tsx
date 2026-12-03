/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import type { HomePageModel, PageRenderPolicy } from '@shared/page-content/models';
import { productionRenderPolicy } from '@shared/page-content/models';
import { elementBindingRegistry, type ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import { getHomeData } from '../features/home/homeData';

import { HomeHeroSection, formatHeroHeading } from './home/HomeHeroSection';
import { HomeIntroSection } from './home/HomeIntroSection';
import { HomeStatsSection } from './home/HomeStatsSection';
import { HomeAwardsSection } from './home/HomeAwardsSection';
import { HomeEcosystemSection, type HomeEcosystemItem } from './HomeEcosystemSection';
import { HomeProjectsSection } from './home/HomeProjectsSection';
import { HomeEventsSection } from './home/HomeEventsSection';
import { HomeNewsSection } from './home/HomeNewsSection';
import { HomePartnersSection } from './home/HomePartnersSection';
import { HomeContactSection } from './home/HomeContactSection';

export { formatHeroHeading };

export interface HomeViewProps {
  content: HomePageModel;
  renderPolicy?: PageRenderPolicy;
  setCurrentView: (view: 'home' | 'products' | 'about' | 'services' | 'projects' | 'news' | 'events' | 'contact' | 'privacy' | 'terms' | 'search') => void;
  setActiveLink: (link: string) => void;
  setActiveServiceId: (id: string | null) => void;
  setActiveProjectId: (id: string | null) => void;
  setPreSelectedNewsCategory: (category: string | null) => void;
  onSelectNews?: (slugOrId: string) => void;
  setAboutSubTab: (tab: 'overview' | 'structure' | 'experience') => void;
  setActiveEventId?: (id: string | null) => void;
  setIsRegisteringEvent?: (isReg: boolean) => void;
  previewSlideIndex?: number;
  editMode?: boolean;
  bindingRegistry?: ElementBindingRegistry;
}

export const HomeView: React.FC<HomeViewProps> = ({
  content,
  renderPolicy = productionRenderPolicy,
  setCurrentView,
  setActiveLink,
  setActiveServiceId,
  setActiveProjectId,
  setPreSelectedNewsCategory,
  onSelectNews,
  setAboutSubTab,
  setActiveEventId,
  setIsRegisteringEvent,
  previewSlideIndex,
  editMode = false,
  bindingRegistry = elementBindingRegistry,
}) => {
  const {
    heroSlides: defaultHeroSlides,
    newsItems: defaultNewsItems,
    partners: defaultPartners,
    marqueeTexts: defaultMarqueeTexts,
    upcomingHomeEvents: defaultUpcomingHomeEvents,
    pastHomeEvents: defaultPastHomeEvents,
    homeAwards: defaultHomeAwards,
  } = useMemo(getHomeData, []);

  const heroSlides = useMemo(() => {
    const rawList = (content.hero?.slides && content.hero.slides.length > 0) ? content.hero.slides : defaultHeroSlides;
    return rawList.map((slide, idx) => {
      const fallbackImg = defaultHeroSlides[idx % defaultHeroSlides.length]?.img || '/banner_hero/doi_tac_cong_nghe_chien_luoc.png';
      const img = typeof slide?.img === 'string' && slide.img.trim() ? slide.img.trim() : fallbackImg;
      return {
        ...slide,
        img,
      };
    });
  }, [content.hero?.slides, defaultHeroSlides]);

  const marqueeTexts = useMemo(() => {
    return (content.hero?.marqueeTexts && content.hero.marqueeTexts.length > 0)
      ? Array.from(content.hero.marqueeTexts)
      : defaultMarqueeTexts;
  }, [content.hero?.marqueeTexts, defaultMarqueeTexts]);

  const heroBadge = content.hero?.badge || 'Leading Innovation since 1990';
  const homeStats = content.stats.items;
  const homeAwards = (content.awards?.items && content.awards.items.length > 0) ? Array.from(content.awards.items) : defaultHomeAwards;
  const projects = Array.from(content.projects.items);
  const upcomingHomeEvents = (content.events?.upcomingEvents && content.events.upcomingEvents.length > 0)
    ? Array.from(content.events.upcomingEvents)
    : defaultUpcomingHomeEvents;
  const pastHomeEvents = (content.events?.pastEvents && content.events.pastEvents.length > 0)
    ? Array.from(content.events.pastEvents)
    : defaultPastHomeEvents;
  const newsItems = (content.news?.items && content.news.items.length > 0) ? Array.from(content.news.items) : defaultNewsItems;
  const partners = (content.partners?.items && content.partners.items.length > 0) ? Array.from(content.partners.items) : defaultPartners;
  const introData = content.intro;
  const contactCta = content.contactCta;

  const homeEcosystemItems: readonly HomeEcosystemItem[] = useMemo(() => {
    if (content.ecosystem?.items && content.ecosystem.items.length > 0) {
      return content.ecosystem.items.map((item, idx) => ({
        id: item.id || `eco-${idx + 1}`,
        title: item.title,
        description: item.desc || (item as any).description || '',
        badge: item.badge || item.tag || 'Công nghệ',
        image: item.image || item.imageId || heroSlides[idx % Math.max(heroSlides.length, 1)]?.img || '/banner_hero/dan_dau_chuyen_doi_so.png',
        view: item.view ?? 'products',
        activeLink: item.activeLink ?? 'Sản phẩm',
        serviceId: item.serviceId ?? null,
      }));
    }
    return [
      {
        id: 'ai-smart-tech',
        title: 'AI & Công nghệ thông minh',
        description: 'Ứng dụng AI, dữ liệu lớn, IoT và tự động hóa vào các bài toán kỹ thuật phức tạp, giúp tối ưu quy trình và hỗ trợ ra quyết định dựa trên dữ liệu thực tế.',
        badge: 'Advanced Technology',
        image: heroSlides[2]?.img ?? heroSlides[1]?.img ?? '/banner_hero/dan_dau_chuyen_doi_so.png',
        view: 'products' as const,
        activeLink: 'Sản phẩm' as const,
      },
      {
        id: 'bim-digital-twins',
        title: 'BIM & Digital Twins',
        description: 'Đào tạo, tạo lập và thẩm tra mô hình BIM, số hóa công trình từ thiết kế đến vận hành.',
        badge: 'BIM & Digital Twins',
        image: projects[0]?.img ?? heroSlides[1]?.img ?? '/banner_hero/He_sinh_thai_giai_phap_so.png',
        view: 'services' as const,
        activeLink: 'Dịch vụ' as const,
        serviceId: 'tu-van-bim',
      },
      {
        id: 'licensed-software',
        title: 'Phần mềm kỹ thuật bản quyền',
        description: 'Hệ sinh thái CAD, BIM, kết cấu, hạ tầng và năng lượng do CIC phát triển và phân phối.',
        badge: 'Phần mềm',
        image: heroSlides[3]?.img ?? heroSlides[1]?.img ?? '/banner_hero/Phan_mem_ban_quyen_chinh_hang.jpg',
        view: 'products' as const,
        activeLink: 'Sản phẩm' as const,
      },
      {
        id: 'technology-equipment',
        title: 'Thiết bị công nghệ',
        description: 'Thiết bị khảo sát, kiểm định, đo đạc, UAV, LiDAR và GPR phục vụ ngành kỹ thuật.',
        badge: 'Thiết bị & IoT',
        image: projects.find((project) => project.type === 'equipment')?.img ?? heroSlides[1]?.img ?? '/banner_hero/He_sinh_thai_giai_phap_so.png',
        view: 'products' as const,
        activeLink: 'Sản phẩm' as const,
      },
      {
        id: 'net-zero',
        title: 'Net Zero và phát triển bền vững',
        description: 'Giải pháp kiểm kê phát thải, LCA, EPD, CBAM và xây dựng lộ trình Net Zero.',
        badge: 'Sustainability',
        image: newsItems.find((item) => item.category === 'specialty')?.img ?? heroSlides[1]?.img ?? '/banner_hero/dan_dau_chuyen_doi_so.png',
        view: 'services' as const,
        activeLink: 'Dịch vụ' as const,
        serviceId: 'tu-van-kiem-ke-khi-nha-kinh',
      },
      {
        id: 'consulting-training',
        title: 'Tư vấn & Đào tạo',
        description: 'Đồng hành chuyển đổi số, triển khai công nghệ AI, Net Zero và BIM chuyên sâu.',
        badge: 'Tư vấn chuyên sâu',
        image: newsItems.find((item) => item.category === 'international')?.img ?? heroSlides[1]?.img ?? '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
        view: 'services' as const,
        activeLink: 'Dịch vụ' as const,
        serviceId: null,
      },
    ];
  }, [content.ecosystem?.items, heroSlides, projects, newsItems]);

  const defaultSectionOrder = [
    'home.hero',
    'home.intro',
    'home.stats',
    'home.awards',
    'home.ecosystem',
    'home.projects',
    'home.events',
    'home.news',
    'home.partners',
    'home.contact_cta',
  ] as const;

  const hiddenSet = useMemo(
    () => new Set(editMode ? [] : (content.hiddenSectionKeys ?? [])),
    [content.hiddenSectionKeys, editMode]
  );

  const orderedKeys = useMemo(() => {
    if (editMode || !content.sectionOrder || content.sectionOrder.length === 0) {
      return [...defaultSectionOrder];
    }
    const seen = new Set<string>();
    const list: string[] = [];
    for (const k of content.sectionOrder) {
      if (!seen.has(k)) {
        seen.add(k);
        list.push(k);
      }
    }
    for (const k of defaultSectionOrder) {
      if (!seen.has(k)) {
        seen.add(k);
        list.push(k);
      }
    }
    return list;
  }, [content.sectionOrder, editMode]);

  const sectionElements: Record<string, React.ReactNode> = {
    'home.hero': (
      <HomeHeroSection
        key="home.hero"
        heroSlides={heroSlides}
        marqueeTexts={marqueeTexts}
        heroBadge={heroBadge}
        defaultHeroSlide={defaultHeroSlides[0]}
        previewSlideIndex={previewSlideIndex}
        editMode={editMode}
        setCurrentView={setCurrentView}
        setActiveLink={setActiveLink}
        setAboutSubTab={setAboutSubTab}
      />
    ),
    'home.intro': (
      <HomeIntroSection
        key="home.intro"
        introData={introData}
        editMode={editMode}
        setCurrentView={setCurrentView}
        setActiveLink={setActiveLink}
        setAboutSubTab={setAboutSubTab}
      />
    ),
    'home.stats': (
      <HomeStatsSection
        key="home.stats"
        homeStats={homeStats}
        renderPolicy={renderPolicy}
        bindingRegistry={bindingRegistry}
      />
    ),
    'home.awards': (
      <HomeAwardsSection
        key="home.awards"
        awards={homeAwards}
        title={content.awards?.title}
        subtitle={content.awards?.subtitle}
        editMode={editMode}
      />
    ),
    'home.ecosystem': (
      <HomeEcosystemSection
        key="home.ecosystem"
        title={content.ecosystem?.title}
        subtitle={content.ecosystem?.subtitle}
        editMode={editMode}
        items={homeEcosystemItems}
        onSelect={(item) => {
          if (item.view) setCurrentView(item.view);
          if (item.activeLink) setActiveLink(item.activeLink);
          if (item.view === 'services' && setActiveServiceId) setActiveServiceId(item.serviceId ?? null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    ),
    'home.projects': (
      <HomeProjectsSection
        key="home.projects"
        projects={projects}
        title={content.projects?.title}
        subtitle={content.projects?.subtitle}
        ctaLabel={content.projects?.ctaLabel}
        ctaUrl={content.projects?.ctaUrl}
        setCurrentView={setCurrentView}
        setActiveLink={setActiveLink}
        setActiveProjectId={setActiveProjectId}
        editMode={editMode}
      />
    ),
    'home.events': (
      <HomeEventsSection
        key="home.events"
        upcomingEvents={upcomingHomeEvents}
        pastEvents={pastHomeEvents}
        title={content.events?.title}
        subtitle={content.events?.subtitle}
        ctaLabel={content.events?.ctaLabel}
        ctaUrl={content.events?.ctaUrl}
        setCurrentView={setCurrentView}
        setActiveLink={setActiveLink}
        setActiveEventId={setActiveEventId}
        setIsRegisteringEvent={setIsRegisteringEvent}
      />
    ),
    'home.news': (
      <HomeNewsSection
        key="home.news"
        newsItems={newsItems}
        title={content.news?.title}
        subtitle={content.news?.subtitle}
        ctaLabel={content.news?.ctaLabel}
        ctaUrl={content.news?.ctaUrl}
        setCurrentView={setCurrentView}
        setActiveLink={setActiveLink}
        setPreSelectedNewsCategory={setPreSelectedNewsCategory}
        onSelectNews={onSelectNews}
      />
    ),
    'home.partners': (
      <HomePartnersSection
        key="home.partners"
        partners={partners}
        title={content.partners?.title}
        subtitle={content.partners?.subtitle}
        renderPolicy={renderPolicy}
      />
    ),
    'home.contact_cta': (
      <HomeContactSection
        key="home.contact_cta"
        contactCta={contactCta}
      />
    ),
  };

  return (
    <>
      {orderedKeys
        .filter((key) => !hiddenSet.has(key))
        .map((key) => sectionElements[key] ?? null)}
    </>
  );
};
