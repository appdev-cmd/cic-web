import { useRef } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Building2, Users, Award } from 'lucide-react';
import { createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import type { PageRenderPolicy } from '@shared/page-content/models';
import { useI18n } from '@/shared/i18n';
import { Reveal } from '@shared/motion';
import { hasSafeInlineHtml, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { buildAboutTabHref } from '@/web/utils/publicLinks';
import { bindElement, textFrom } from './aboutUtils';

export type AboutTabKey = 'overview' | 'structure' | 'experience';

interface AboutHeroBannerProps {
  heroConfig: Record<string, unknown>;
  activeTab: AboutTabKey;
  onTabChange: (tab: AboutTabKey) => void;
  bindingRegistry: ElementBindingRegistry;
  renderPolicy: PageRenderPolicy;
  resolveMediaUrl: (id: string) => string;
  sticky?: boolean;
}

export function AboutHeroBanner({
  heroConfig,
  activeTab,
  onTabChange,
  bindingRegistry,
  renderPolicy,
  resolveMediaUrl,
  sticky = true,
}: AboutHeroBannerProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const tabs: Array<{ id: AboutTabKey; label: string }> = [
    { id: 'overview', label: isEn ? 'Corporate Overview' : 'Tổng quan doanh nghiệp' },
    { id: 'structure', label: isEn ? 'Organization Structure' : 'Cơ cấu tổ chức' },
    { id: 'experience', label: isEn ? 'Capacity & Experience' : 'Năng lực & Kinh nghiệm' },
  ];

  return (
    <>
      {/* Visual Top Hero Banner */}
      <section
        data-page-builder-section-key="about.hero"
        className="relative pt-10 pb-12 lg:pt-14 lg:pb-16 overflow-hidden bg-slate-900 z-10 border-b border-slate-800"
      >
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          {(() => {
            const bgSrc = resolveMediaUrl(textFrom(heroConfig, 'backgroundImageId', ''));
            return bgSrc ? (
              <img
                data-page-builder-media-path={JSON.stringify(['backgroundImageId'])}
                data-page-builder-media-id={textFrom(heroConfig, 'backgroundImageId', '')}
                src={bgSrc}
                alt="CIC Technology Banner"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover opacity-75 scale-105 filter brightness-105 contrast-105"
              />
            ) : null;
          })()}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-slate-950/20"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/40 via-transparent to-slate-950/40"></div>
        </div>

        <Reveal
          trigger="mount"
          variant="up"
          distance="sm"
          disabled={!renderPolicy.motionEnabled}
          className="max-w-7xl mx-auto px-6 relative z-10 text-center flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900/60 border border-white/20 rounded-[8px] mb-4 lg:mb-6 backdrop-blur-md shadow-lg">
            <span
              className={`flex h-2 w-2 rounded-full bg-orange-600 ${
                renderPolicy.motionEnabled ? 'animate-pulse' : ''
              }`}
            ></span>
            <span
              {...bindElement(
                bindingRegistry,
                createElementBinding({
                  sectionKey: 'about.hero',
                  elementPath: 'badge',
                  semantic: 'text',
                  ownership: 'section-config',
                  editable: true,
                })
              )}
              data-page-builder-config-path={JSON.stringify(['badge'])}
              className="text-[10px] font-black uppercase tracking-[0.3em] text-white"
            >
              {textFrom(heroConfig, 'badge', isEn ? 'About Us' : 'Về chúng tôi')}
            </span>
          </div>

          <h1
            {...bindElement(
              bindingRegistry,
              createElementBinding({
                sectionKey: 'about.hero',
                elementPath: 'title',
                semantic: 'text',
                ownership: 'section-config',
                editable: true,
              })
            )}
            data-page-builder-config-path={JSON.stringify(['title'])}
            className="text-2xl sm:text-3xl md:text-4xl lg:text-[34px] xl:text-[42px] 2xl:text-5xl font-black text-white leading-tight mb-3 lg:mb-4 tracking-tighter max-w-6xl mx-auto text-balance lg:whitespace-nowrap [text-shadow:_0_4px_12px_rgb(0_0_0_/_80%)]"
          >
            {(() => {
              const rawTitle = textFrom(heroConfig, 'title', isEn ? 'OVER 35 YEARS OF ADVANCING WITH TECHNOLOGY' : 'HƠN 35 NĂM NHỊP BƯỚC CÙNG CÔNG NGHỆ');
              return hasSafeInlineHtml(rawTitle) ? <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(rawTitle) }} /> : rawTitle;
            })()}
          </h1>

          <p
            {...bindElement(
              bindingRegistry,
              createElementBinding({
                sectionKey: 'about.hero',
                elementPath: 'subtitle',
                semantic: 'text',
                ownership: 'section-config',
                editable: true,
              })
            )}
            data-page-builder-config-path={JSON.stringify(['subtitle'])}
            className="text-slate-100 text-sm md:text-base max-w-2xl mx-auto font-medium leading-relaxed [text-shadow:_0_2px_8px_rgb(0_0_0_/_80%)]"
          >
            {(() => {
              const rawSubtitle = textFrom(
                heroConfig,
                'subtitle',
                isEn
                  ? 'Pioneering in engineering software solutions, technological equipment, and comprehensive digital transformation consulting for Vietnam construction industry.'
                  : 'Tiên phong cung cấp giải pháp phần mềm kỹ thuật, thiết bị công nghệ và tư vấn chuyển đổi số toàn diện cho ngành Xây dựng Việt Nam.'
              );
              return hasSafeInlineHtml(rawSubtitle) ? <span dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(rawSubtitle) }} /> : rawSubtitle;
            })()}
          </p>
        </Reveal>
      </section>

      {/* Modern Tab Menu Bar */}
      <div ref={sentinelRef} aria-hidden="true" className="h-0 w-full" />
      <div
        data-about-sticky-tabs="true"
        className={
          sticky
            ? 'sticky top-[var(--public-header-height)] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs'
            : 'bg-white border-b border-slate-200 z-30 relative shadow-sm'
        }
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex space-x-1 md:space-x-8 overflow-x-auto scrollbar-hide py-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const tabHref = buildAboutTabHref(locale, tab.id);
              return (
                <Link
                  key={tab.id}
                  href={tabHref}
                  onClick={() => {
                    const headerHeight =
                      document.querySelector('header')?.getBoundingClientRect().height ?? 72;
                    const sentinelTop = sentinelRef.current
                      ? sentinelRef.current.getBoundingClientRect().top + window.scrollY
                      : 320;
                    const targetTop = Math.max(0, Math.round(sentinelTop - headerHeight));
                    if (window.scrollY > targetTop + 8) {
                      window.scrollTo({ top: targetTop, behavior: 'smooth' });
                    }
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-4 py-4 text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex items-center gap-2 rounded-[8px] ${
                    active ? 'text-orange-600' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.id === 'overview' && <Building2 size={14} />}
                  {tab.id === 'structure' && <Users size={14} />}
                  {tab.id === 'experience' && <Award size={14} />}
                  {tab.label}
                  {active && (
                    <motion.div
                      layoutId="activeAboutTabLine"
                      className="absolute bottom-0 left-0 right-0 h-[3px] bg-orange-600"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
