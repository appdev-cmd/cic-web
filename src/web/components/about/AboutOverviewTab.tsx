import { motion } from 'motion/react';
import { CIC_EASE, MOTION_DURATION, Reveal } from '@shared/motion';
import { Award, Globe, ShieldCheck } from 'lucide-react';
import type { AboutOfferingItem } from '@/shared/page-content/aboutOfferingsDefaults';
import { SectionHeader } from '@shared/components/Typography';
import { AwardsSlider } from '../AwardsSlider';
import { AboutOfferingsSection } from './AboutOfferingsSection';
import { AboutTimelineSection } from './AboutTimelineSection';
import { AboutPartnersShowcase } from './AboutPartnersShowcase';
import type { AboutClientLogoItem } from '@/shared/page-content/aboutClientsDefaults';
import type { StoredPartnerMapLayout } from '../CountryPartnerNetwork';
import { createElementBinding, createCollectionItemPath } from '@shared/visual-editing/elementBindingTypes';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import type { AboutPageModel, PageRenderPolicy } from '@shared/page-content/models';
import { useI18n } from '@/shared/i18n';
import { bindElement, getYoutubeEmbedUrl, textFrom } from './aboutUtils';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

export interface AboutPartnerActivityItem {
  id: string;
  tag: string;
  title: string;
  caption: string;
  alt: string;
  imageUrl: string;
  colSpan: string;
  objectPosition: string;
}

interface AboutOverviewTabProps {
  overviewConfig: Record<string, unknown>;
  timelineConfig: Record<string, unknown>;
  strategyConfig: Record<string, unknown>;
  offeringsConfig: Record<string, unknown>;
  awardsConfig: Record<string, unknown>;
  partnersConfig: Record<string, unknown>;
  aboutContent: AboutPageModel;
  displayedOverviewParagraphs: string[];
  displayedMilestones: readonly { id?: string; year?: string; description?: string; title?: string }[];
  displayedCoreValues: readonly ({ id?: string; value?: string } | string)[];
  displayedOfferingsItems: Array<AboutOfferingItem>;
  displayedAwards: Array<{ name: string; img: string }>;
  displayedClientLogos: readonly AboutClientLogoItem[];
  savedMapLayout?: StoredPartnerMapLayout;
  targetMapSection?: { id?: string };
  bindingRegistry: ElementBindingRegistry;
  renderPolicy: PageRenderPolicy;
  resolveMediaUrl: (id: string) => string;
  editMode?: boolean;
  onConfigValueChange?: (sectionId: string, path: Array<string | number>, value: any) => void;
}

export function AboutOverviewTab({
  overviewConfig,
  timelineConfig,
  strategyConfig,
  offeringsConfig,
  awardsConfig,
  partnersConfig,
  aboutContent,
  displayedOverviewParagraphs,
  displayedMilestones,
  displayedCoreValues,
  displayedOfferingsItems,
  displayedAwards,
  displayedClientLogos,
  savedMapLayout,
  targetMapSection,
  bindingRegistry,
  renderPolicy,
  resolveMediaUrl,
  editMode = false,
  onConfigValueChange,
}: AboutOverviewTabProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';

  return (
    <motion.div
      key="overview"
      {...(renderPolicy.motionEnabled
        ? { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 }, transition: { duration: MOTION_DURATION.fast, ease: CIC_EASE } }
        : { initial: false })}
      className="w-full space-y-6 lg:space-y-8"
    >
      {/* 0. Giới Thiệu & Video */}
      <section id={SECTION_ANCHOR_IDS.aboutOverview} data-page-builder-section-key="about.overview" className="pb-4 lg:pb-6 bg-transparent relative overflow-hidden z-10 border-b border-slate-100">
        <div className="w-full relative z-10">
          <Reveal trigger="mount" variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
            <SectionHeader
              title={textFrom(overviewConfig, 'title', isEn ? 'Corporate Overview' : 'Tổng quan doanh nghiệp')}
              className="!mb-4"
              titleProps={
                {
                  ...bindElement<HTMLHeadingElement>(
                    bindingRegistry,
                    createElementBinding({ sectionKey: 'about.overview', elementPath: 'title', semantic: 'text', ownership: 'section-config', editable: true })
                  ),
                  'data-page-builder-config-path': JSON.stringify(['title']),
                } as any
              }
            />
          </Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <Reveal
              trigger="mount"
              variant="left"
              distance="md"
              delay={0.08}
              disabled={!renderPolicy.motionEnabled}
              className="space-y-3.5"
            >
              {displayedOverviewParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  data-page-builder-config-path={JSON.stringify(['paragraphs', index])}
                  className="text-sm md:text-base text-slate-600 leading-relaxed font-normal text-justify"
                >
                  {paragraph}
                </p>
              ))}
            </Reveal>
            <Reveal
              trigger="mount"
              variant="scale"
              delay={0.18}
              disabled={!renderPolicy.motionEnabled}
              {...bindElement<HTMLDivElement>(
                bindingRegistry,
                createElementBinding({ sectionKey: 'about.overview', elementPath: 'videoUrl', semantic: 'text', ownership: 'section-config', editable: true })
              )}
              data-page-builder-video-path={JSON.stringify(['videoUrl'])}
              data-page-builder-video-url={textFrom(overviewConfig, 'videoUrl', 'https://www.youtube.com/watch?v=hdLFK_09-tU?start=448')}
              className="relative aspect-video rounded-[10px] overflow-hidden shadow-xl border-4 border-slate-100 bg-black self-start"
            >
              <iframe
                className="w-full h-full scale-[1.03] origin-center"
                src={getYoutubeEmbedUrl(textFrom(overviewConfig, 'videoUrl', 'https://www.youtube.com/embed/hdLFK_09-tU?start=448'))}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              ></iframe>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Tiến Trình Phát Triển (Timeline) */}
      <AboutTimelineSection
        timelineConfig={timelineConfig}
        aboutContent={aboutContent}
        displayedMilestones={displayedMilestones}
        bindingRegistry={bindingRegistry}
        renderPolicy={renderPolicy}
        isEn={isEn}
      />

      {/* 2. Định Hướng Chiến Lược */}
      <section id={SECTION_ANCHOR_IDS.aboutStrategy} data-page-builder-section-key="about.strategy" className="py-10 bg-slate-50 border-b border-slate-100 z-10 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
            <SectionHeader
              title={textFrom(strategyConfig, 'title', isEn ? 'Strategic Direction' : (aboutContent.strategy.title || 'Định hướng chiến lược'))}
              sub={textFrom(strategyConfig, 'subtitle', isEn ? 'Vision for creating sustainable technology value' : (aboutContent.strategy.subtitle || 'Tầm nhìn kiến tạo giá trị công nghệ bền vững'))}
              titleProps={
                {
                  ...bindElement<HTMLHeadingElement>(
                    bindingRegistry,
                    createElementBinding({ sectionKey: 'about.strategy', elementPath: 'title', semantic: 'text', ownership: 'section-config', editable: true })
                  ),
                  'data-page-builder-config-path': JSON.stringify(['title']),
                } as any
              }
              subProps={
                {
                  ...bindElement<HTMLParagraphElement>(
                    bindingRegistry,
                    createElementBinding({ sectionKey: 'about.strategy', elementPath: 'subtitle', semantic: 'text', ownership: 'section-config', editable: true })
                  ),
                  'data-page-builder-config-path': JSON.stringify(['subtitle']),
                } as any
              }
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            {/* Left: Illustration */}
            <Reveal
              variant="left"
              distance="md"
              disabled={!renderPolicy.motionEnabled}
              className="relative aspect-[4/5] rounded-[10px] overflow-hidden shadow-sm group hidden lg:block"
            >
              <img
                data-page-builder-media-path={JSON.stringify(['imageId'])}
                data-page-builder-media-id={textFrom(strategyConfig, 'imageId', '')}
                src={resolveMediaUrl(textFrom(strategyConfig, 'imageId', '/35nam_cic_1.JPG'))}
                alt={isEn ? 'Strategic Direction' : 'Định hướng chiến lược'}
                loading="lazy"
                decoding="async"
                className={`w-full h-full object-cover rounded-[10px] ${
                  renderPolicy.motionEnabled ? 'group-hover:scale-105 transition-transform duration-500' : ''
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/20 to-transparent pointer-events-none"></div>
            </Reveal>

            {/* Right: Content Blocks */}
            <div className="flex flex-col gap-6">
              {/* Sứ mệnh */}
              <Reveal variant="right" distance="sm" duration={MOTION_DURATION.card} delay={0.08} disabled={!renderPolicy.motionEnabled}>
              <div className="p-8 bg-white rounded-[10px] border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-6 items-start hover:border-orange-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-[8px] bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                  <ShieldCheck size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 mb-2">{isEn ? 'Mission' : 'Sứ mệnh'}</h3>
                  <p
                    {...bindElement(
                      bindingRegistry,
                      createElementBinding({ sectionKey: 'about.strategy', elementPath: 'mission', semantic: 'text', ownership: 'section-config', editable: true })
                    )}
                    data-page-builder-config-path={JSON.stringify(['mission'])}
                    className="text-slate-600 leading-relaxed text-sm md:text-base"
                  >
                    {textFrom(strategyConfig, 'mission', isEn ? 'Bringing advanced technology into the practice of the construction industry.' : (aboutContent.strategy.mission || 'Đưa công nghệ tiên tiến vào thực tiễn ngành xây dựng.'))}
                  </p>
                </div>
              </div>
              </Reveal>

              {/* Tầm nhìn */}
              <Reveal variant="right" distance="sm" duration={MOTION_DURATION.card} delay={0.16} disabled={!renderPolicy.motionEnabled}>
              <div className="p-8 bg-white rounded-[10px] border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-6 items-start hover:border-blue-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-[8px] bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                  <Globe size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 mb-2">{isEn ? 'Vision' : 'Tầm nhìn'}</h3>
                  <p
                    {...bindElement(
                      bindingRegistry,
                      createElementBinding({ sectionKey: 'about.strategy', elementPath: 'vision', semantic: 'text', ownership: 'section-config', editable: true })
                    )}
                    data-page-builder-config-path={JSON.stringify(['vision'])}
                    className="text-slate-600 leading-relaxed text-sm md:text-base"
                  >
                    {textFrom(strategyConfig, 'vision', isEn ? 'To become a leading specialized technology enterprise in the region.' : (aboutContent.strategy.vision || 'Trở thành doanh nghiệp công nghệ chuyên sâu hàng đầu.'))}
                  </p>
                </div>
              </div>
              </Reveal>

              {/* Giá trị cốt lõi */}
              <Reveal variant="right" distance="sm" duration={MOTION_DURATION.card} delay={0.24} disabled={!renderPolicy.motionEnabled}>
              <div className="p-8 bg-white rounded-[10px] border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-6 items-start hover:border-orange-200 transition-colors">
                <div className="w-14 h-14 shrink-0 rounded-[8px] bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                  <Award size={28} />
                </div>
                <div className="relative z-10 w-full">
                  <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 mb-4">{isEn ? 'Core Values' : 'Giá trị cốt lõi'}</h3>
                  <div
                    {...bindElement(
                      bindingRegistry,
                      createElementBinding({ sectionKey: 'about.strategy', elementPath: 'coreValues', semantic: 'collection', ownership: 'embedded', editable: false, collectionPath: 'coreValues' })
                    )}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 w-full"
                  >
                    {displayedCoreValues.map((item, index) => {
                      if (!item) return null;
                      const itemId = typeof item === 'object' && item?.id ? item.id : `cv-${index}`;
                      const itemPath = createCollectionItemPath('coreValues', itemId);
                      const valueText = typeof item === 'string' ? item : item?.value ?? '';
                      return (
                        <div
                          key={`core-val-${itemId}-${index}`}
                          {...bindElement(
                            bindingRegistry,
                            createElementBinding({ sectionKey: 'about.strategy', elementPath: itemPath, semantic: 'embedded-item', ownership: 'embedded', editable: false, itemId, collectionPath: 'coreValues' })
                          )}
                          className="flex items-center gap-3"
                        >
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0"></div>
                          <span
                            {...bindElement(
                              bindingRegistry,
                              createElementBinding({ sectionKey: 'about.strategy', elementPath: `${itemPath}.value`, semantic: 'text', ownership: 'embedded', editable: true, itemId, collectionPath: 'coreValues' })
                            )}
                            data-page-builder-config-path={JSON.stringify(['coreValues', index, 'value'])}
                            className="text-slate-600 leading-relaxed text-sm md:text-base"
                          >
                            {valueText}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Lĩnh vực kinh doanh */}
      <AboutOfferingsSection
        offeringsConfig={offeringsConfig}
        displayedOfferingsItems={displayedOfferingsItems}
        bindingRegistry={bindingRegistry}
        renderPolicy={renderPolicy}
        resolveMediaUrl={resolveMediaUrl}
        isEn={isEn}
      />

      {/* Awards Section */}
      <section data-page-builder-section-key="about.awards" className="py-16 bg-slate-50/60 relative overflow-hidden z-10 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <Reveal variant="up" distance="sm" disabled={!renderPolicy.motionEnabled}>
            <SectionHeader
              title={textFrom(awardsConfig, 'title', isEn ? 'Achievements & Awards' : 'Thành tựu & Giải thưởng')}
              sub={textFrom(awardsConfig, 'subtitle', isEn ? 'Testament to relentless efforts' : 'Minh chứng cho nỗ lực không ngừng nghỉ')}
              titleProps={
                {
                  ...bindElement<HTMLHeadingElement>(
                    bindingRegistry,
                    createElementBinding({ sectionKey: 'about.awards', elementPath: 'title', semantic: 'text', ownership: 'section-config', editable: true })
                  ),
                  'data-page-builder-config-path': JSON.stringify(['title']),
                } as any
              }
              subProps={
                {
                  ...bindElement<HTMLParagraphElement>(
                    bindingRegistry,
                    createElementBinding({ sectionKey: 'about.awards', elementPath: 'subtitle', semantic: 'text', ownership: 'section-config', editable: true })
                  ),
                  'data-page-builder-config-path': JSON.stringify(['subtitle']),
                } as any
              }
            />
            <div className="text-center mt-6 mb-12">
              <p
                {...bindElement(
                  bindingRegistry,
                  createElementBinding({ sectionKey: 'about.awards', elementPath: 'description', semantic: 'text', ownership: 'section-config', editable: true })
                )}
                data-page-builder-config-path={JSON.stringify(['description'])}
                className="text-sm md:text-base text-slate-600 max-w-4xl mx-auto leading-relaxed font-normal text-center"
              >
                {textFrom(
                  awardsConfig,
                  'description',
                  isEn
                    ? 'Over 35 years of growth, CIC has been honored with numerous certificates of merit, cups, and prestigious awards from state authorities and professional associations - notably the Third-class Labor Order, Prime Minister Certificate of Merit, and prestigious tech awards such as Sao Khue, Vietnam Gold Star, and Vifotec. This is a testament to the product quality and brand reputation that CIC has consistently built throughout its journey with Vietnam construction industry.'
                    : 'Hơn 35 năm phát triển, CIC vinh dự nhận nhiều bằng khen, cúp và giải thưởng uy tín từ các cơ quan Nhà nước và hiệp hội chuyên ngành – tiêu biểu như Huân chương Lao động hạng Ba, Bằng khen của Thủ tướng Chính phủ, cùng các giải thưởng công nghệ danh giá như Sao Khuê, Sao Vàng Đất Việt và Vifotec. Đây là minh chứng cho chất lượng sản phẩm và uy tín thương hiệu mà CIC đã bền bỉ xây dựng trong suốt hành trình đồng hành cùng ngành Xây dựng Việt Nam.'
                )}
              </p>
            </div>
          </Reveal>
          <Reveal variant="fade" delay={0.12} disabled={!renderPolicy.motionEnabled} className="mt-8">
            <AwardsSlider paused={!renderPolicy.motionEnabled} awards={displayedAwards} />
          </Reveal>
        </div>
      </section>

      {/* Partners & Clients Interactive Showcase */}
      <AboutPartnersShowcase
        partnersConfig={partnersConfig}
        displayedClientLogos={displayedClientLogos}
        savedMapLayout={savedMapLayout}
        targetMapSection={targetMapSection}
        bindingRegistry={bindingRegistry}
        renderPolicy={renderPolicy}
        isEn={isEn}
        editMode={editMode}
        onConfigValueChange={onConfigValueChange}
      />
    </motion.div>
  );
}
