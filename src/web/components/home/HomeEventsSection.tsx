'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin, ArrowRight, ChevronRight } from 'lucide-react';
import { SectionHeader } from '@shared/components/Typography';
import { MOTION_DURATION, Reveal, staggerDelay } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { sanitizeHref } from '@/shared/lib/sanitize';
import { buildLocalizedStaticHref, buildPublicDetailHref } from '@/web/utils/publicLinks';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
export type HomeEventDisplayItem = {
  id?: string | number;
  slug?: string;
  title: string;
  date: string;
  time?: string;
  loc?: string;
  attendees?: string;
  isPast?: boolean;
  img?: string;
  desc?: string;
  ctaUrl?: string;
};

export interface HomeEventsSectionProps {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  upcomingEvents?: readonly HomeEventDisplayItem[];
  pastEvents?: readonly HomeEventDisplayItem[];
  setCurrentView: (view: any) => void;
  setActiveLink: (link: any) => void;
  setActiveEventId?: (id: any) => void;
  setIsRegisteringEvent?: (val: boolean) => void;
}

export const HomeEventsSection: React.FC<HomeEventsSectionProps> = ({
  title,
  subtitle,
  ctaLabel,
  ctaUrl,
  upcomingEvents = [],
  pastEvents = [],
  setCurrentView,
  setActiveLink,
  setActiveEventId,
  setIsRegisteringEvent,
}) => {
  const { locale } = useI18n();
  const { brandLogoUrl, siteName } = usePublicSettings();
  const isEn = locale === 'en';

  const allEvents = [...upcomingEvents, ...pastEvents];
  if (allEvents.length === 0) return null;

  const mainEvent = allEvents[0];
  const sideEvents = allEvents.slice(1, 4);

  const getDetailHref = (ev: HomeEventDisplayItem): string => {
    const target = String(ev.slug || ev.id || '').trim();
    return buildPublicDetailHref(locale, 'events', target);
  };

  const getExternalRegistrationHref = (ev: HomeEventDisplayItem): string | null => {
    if (ev.isPast) return null;
    const rawCta = (ev.ctaUrl || '').trim();
    if (!rawCta) return null;
    const safe = sanitizeHref(rawCta, '');
    return safe && /^https?:\/\//i.test(safe) ? safe : null;
  };

  const mainDetailHref = getDetailHref(mainEvent);
  const mainRegistrationHref = getExternalRegistrationHref(mainEvent);
  const allEventsHref =
    (ctaUrl ? sanitizeHref(ctaUrl, '') : '') ||
    buildLocalizedStaticHref(locale, '/events', '/en/events');

  return (
    <section data-page-builder-section-key="home.events" id={SECTION_ANCHOR_IDS.homeEvents} className="py-10 sm:py-12 bg-slate-950/90 text-white relative overflow-hidden border-t border-white/5 z-10">
      <div className="absolute inset-0 bg-tech-grid opacity-10 pointer-events-none"></div>
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <Reveal variant="up" distance="sm">
          <SectionHeader 
            title={title || "Sự kiện & Hội thảo"} 
            sub={subtitle || "Kết nối chuyên gia - Chia sẻ tri thức công nghệ"} 
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
            dark
          />
        </Reveal>

        <div data-page-collection="event" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Reveal
            variant="left"
            distance="md"
            data-page-builder-card="event"
            data-page-builder-item-index={0}
            className="lg:col-span-7 bg-slate-900/40 rounded-[10px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.2)] border border-white/5 group relative"
          >
            <div className="w-full aspect-video overflow-hidden relative bg-slate-950 flex items-center justify-center">
              {mainEvent.img ? (
                <img
                  src={mainEvent.img}
                  alt={mainEvent.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : null}
              <div className="absolute top-4 left-4 px-3 py-1 bg-red-600 text-white rounded-[4px] text-xs font-black uppercase tracking-wider shadow-xl">
                {mainEvent.isPast ? (isEn ? 'Past Event' : 'Đã diễn ra') : (isEn ? 'Upcoming' : 'Sắp diễn ra')}
              </div>
              {/* Logo Overlay */}
              {brandLogoUrl ? (
                <div className="absolute top-4 right-4 z-10 transition-all duration-300 group-hover:scale-105">
                  <img src={brandLogoUrl} alt={siteName} className="h-6 md:h-8 w-auto object-contain drop-shadow-xl" />
                </div>
              ) : null}
            </div>
            <div className="p-6 md:p-8">
              <h3 className="text-xl md:text-2xl font-black text-white mb-4 group-hover:text-orange-600 transition-colors leading-snug line-clamp-3">
                <Link href={mainDetailHref} className="focus:outline-none">
                  {mainEvent.title}
                </Link>
              </h3>
              <div className="flex flex-wrap gap-4 text-slate-300 mb-6">
                <div className="flex items-center gap-2.5 font-bold text-sm md:text-base">
                  <Calendar size={18} className="text-orange-600" />
                  {mainEvent.date} {mainEvent.time ? `· ${mainEvent.time}` : ''}
                </div>
                <div className="flex items-center gap-2.5 font-bold text-sm md:text-base">
                  <MapPin size={18} className="text-orange-600" />
                  {mainEvent.loc || 'Online (Zoom)'}
                </div>
              </div>
              {mainEvent.isPast ? (
                <Link
                  href={mainDetailHref}
                  className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-[8px] font-black uppercase tracking-wide border-2 border-orange-600 hover:border-orange-500 transition-colors shadow-xl active:scale-95 btn-modern-interaction text-xs sm:text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {isEn ? 'View Details' : 'Xem chi tiết'} <ArrowRight size={16} />
                </Link>
              ) : mainRegistrationHref ? (
                <a
                  href={mainRegistrationHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-[8px] font-black uppercase tracking-wide border-2 border-orange-600 hover:border-orange-500 transition-colors shadow-xl active:scale-95 btn-modern-interaction text-xs sm:text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {isEn ? 'Register Now' : 'Đăng ký tham dự ngay'} <ArrowRight size={16} />
                </a>
              ) : (
                <Link
                  href={mainDetailHref}
                  onClick={() => {
                    if (setIsRegisteringEvent) setIsRegisteringEvent(true);
                  }}
                  className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-[8px] font-black uppercase tracking-wide border-2 border-orange-600 hover:border-orange-500 transition-colors shadow-xl active:scale-95 btn-modern-interaction text-xs sm:text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {isEn ? 'Register Now' : 'Đăng ký tham dự ngay'} <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </Reveal>

          <div className="lg:col-span-5 space-y-2.5 flex flex-col">
            {sideEvents.map((ev, i) => {
              const sideDetailHref = getDetailHref(ev);
              return (
              <Reveal
                as="article"
                key={ev.id || i}
                variant="right"
                distance="sm"
                duration={MOTION_DURATION.card}
                delay={staggerDelay(i + 1, 4, 0.1, 0.35)}
                data-page-builder-card="event"
                data-page-builder-item-index={i + 1}
                className="flex gap-4 p-4 md:p-4.5 rounded-[10px] border border-transparent hover:border-white/10 hover:bg-slate-800/50 hover:translate-x-1.5 transition-all duration-300 cursor-pointer group relative shadow-orange-600/10 hover:shadow-xl text-left bg-slate-900/20"
              >
                <div className="w-32 sm:w-36 md:w-44 aspect-video rounded-[10px] overflow-hidden shadow-inner flex-shrink-0 relative bg-slate-900">
                  {ev.img ? (
                    <img
                      src={ev.img}
                      alt={ev.title}
                      className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500 rounded-[10px]"
                    />
                  ) : null}
                  {/* Watermark */}
                  {brandLogoUrl ? (
                    <div className="absolute bottom-2 right-2 opacity-20 group-hover:opacity-50 transition-all w-7">
                       <img src={brandLogoUrl} alt="" className="w-full" />
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-col justify-center min-w-0 flex-1">
                  <h4 className="font-black text-white mb-1.5 leading-snug group-hover:text-orange-600 transition-colors line-clamp-2 text-sm md:text-base">
                    <Link href={sideDetailHref} className="focus:outline-none after:absolute after:inset-0">
                      {ev.title}
                    </Link>
                  </h4>
                  <div className="text-[11px] text-slate-400 font-black uppercase tracking-widest mb-1.5">
                    {ev.date} • {ev.loc || (isEn ? 'Webinar' : 'Hội thảo')}
                  </div>
                  <div className="flex items-center gap-1 text-orange-600 text-[11px] font-black uppercase tracking-tighter">
                    {isEn ? 'Details' : 'Chi tiết'} <ChevronRight size={12} />
                  </div>
                </div>
              </Reveal>
              );
            })}
            
            <div className="pt-10">
              <Link
                href={allEventsHref}
                data-page-builder-config-path={JSON.stringify(['ctaLabel'])}
                data-page-builder-cta-key={JSON.stringify(['ctaUrl'])}
                className="block w-full text-center py-2.5 border-2 border-orange-600/20 text-orange-600 rounded-[8px] font-bold text-sm hover:bg-orange-600 hover:text-white transition-all uppercase tracking-widest shadow-sm btn-modern-interaction cursor-pointer"
              >
                <span>{ctaLabel || (isEn ? 'View All Events' : 'Xem tất cả sự kiện')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
