'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin, ArrowRight, ChevronRight } from 'lucide-react';
import { SectionHeader } from '@shared/components/Typography';
import { MOTION_DURATION, Reveal, staggerDelay } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { sanitizeHref } from '@/shared/lib/sanitize';
import {
  buildEventRegistrationHref,
  buildLocalizedStaticHref,
  buildPublicDetailHref,
} from '@/web/utils/publicLinks';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { FEATURED_CONTENT_LIMITS } from '@/shared/featuredContentLimits';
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
  const sideEvents = allEvents.slice(1, FEATURED_CONTENT_LIMITS.event);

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
  const mainRegisterHref = buildEventRegistrationHref(locale, String(mainEvent.slug || mainEvent.id || '').trim());
  const mainRegistrationHref = getExternalRegistrationHref(mainEvent);
  const allEventsHref =
    (ctaUrl ? sanitizeHref(ctaUrl, '') : '') ||
    buildLocalizedStaticHref(locale, '/events', '/en/events');

  const primaryCtaClassName =
    'px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-[8px] font-bold uppercase tracking-wide border border-orange-600 hover:border-orange-700 transition-colors shadow-sm active:scale-95 btn-modern-interaction text-xs sm:text-sm cursor-pointer inline-flex items-center gap-2 self-start';

  return (
    <section
      data-page-builder-section-key="home.events"
      id={SECTION_ANCHOR_IDS.homeEvents}
      className="py-10 sm:py-12 bg-slate-100/40 text-slate-900 relative overflow-hidden border-t border-slate-200/60 z-10"
    >
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <Reveal variant="up" distance="sm">
          <SectionHeader
            title={title || (isEn ? 'Events & Seminars' : 'Sự kiện & Hội thảo')}
            sub={
              subtitle ||
              (isEn
                ? 'Connecting experts & sharing technology insights'
                : 'Kết nối chuyên gia - Chia sẻ tri thức công nghệ')
            }
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
          />
        </Reveal>

        <div data-page-collection="event" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Reveal
            variant="left"
            distance="md"
            data-page-builder-card="event"
            data-page-builder-item-index={0}
            className="lg:col-span-7 bg-white rounded-[10px] overflow-hidden shadow-[0_10px_30px_-12px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_40px_-14px_rgba(15,23,42,0.12)] border border-slate-200/90 hover:border-orange-200 transition-all duration-300 group relative flex flex-col"
          >
            <div className="w-full aspect-video overflow-hidden relative bg-slate-100 flex items-center justify-center">
              {mainEvent.img ? (
                <img
                  src={mainEvent.img}
                  alt={mainEvent.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : null}
              <div
                className={`absolute top-4 left-4 px-3 py-1 text-white rounded-[4px] text-xs font-black uppercase tracking-wider shadow-md ${
                  mainEvent.isPast ? 'bg-slate-600' : 'bg-red-600'
                }`}
              >
                {mainEvent.isPast
                  ? isEn
                    ? 'Past Event'
                    : 'Đã diễn ra'
                  : isEn
                    ? 'Upcoming'
                    : 'Sắp diễn ra'}
              </div>
              {/* Logo Overlay */}
              {brandLogoUrl ? (
                <div className="absolute top-4 right-4 z-10 transition-all duration-300 group-hover:scale-105">
                  <img
                    src={brandLogoUrl}
                    alt={siteName}
                    className="h-6 md:h-8 w-auto object-contain drop-shadow-md"
                  />
                </div>
              ) : null}
            </div>
            <div className="p-6 md:p-8 flex-1 flex flex-col">
              <h3 className="text-xl md:text-2xl font-black text-slate-950 mb-4 group-hover:text-orange-600 transition-colors leading-snug line-clamp-3">
                <Link href={mainDetailHref} className="focus:outline-none">
                  {mainEvent.title}
                </Link>
              </h3>
              <div className="flex flex-wrap gap-4 text-slate-600 mb-6">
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
                <Link href={mainDetailHref} className={primaryCtaClassName}>
                  {isEn ? 'View Details' : 'Xem chi tiết'} <ArrowRight size={16} />
                </Link>
              ) : mainRegistrationHref ? (
                <a
                  href={mainRegistrationHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={primaryCtaClassName}
                >
                  {isEn ? 'Register Now' : 'Đăng ký ngay'} <ArrowRight size={16} />
                </a>
              ) : (
                <Link
                  href={mainRegisterHref}
                  onClick={() => {
                    if (setIsRegisteringEvent) setIsRegisteringEvent(true);
                  }}
                  className={primaryCtaClassName}
                >
                  {isEn ? 'Register Now' : 'Đăng ký ngay'} <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </Reveal>

          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {sideEvents.map((ev, i) => {
              const sideDetailHref = getDetailHref(ev);
              return (
                <Reveal
                  as="article"
                  key={ev.id || i}
                  variant="right"
                  distance="sm"
                  duration={MOTION_DURATION.card}
                  delay={staggerDelay(i + 1, FEATURED_CONTENT_LIMITS.event, 0.1, 0.35)}
                  data-page-builder-card="event"
                  data-page-builder-item-index={i + 1}
                  className="flex gap-4 p-3.5 rounded-[10px] border border-slate-200/90 bg-white hover:border-orange-300 hover:bg-orange-50/30 hover:translate-x-1 transition-all duration-300 cursor-pointer group relative shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.1)] text-left"
                >
                  <div className="w-32 sm:w-36 md:w-44 aspect-video rounded-[10px] overflow-hidden border border-slate-200/60 flex-shrink-0 relative bg-slate-100">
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
                    <h4 className="font-bold text-slate-950 mb-1.5 leading-snug group-hover:text-orange-600 transition-colors line-clamp-2 text-sm md:text-[15px]">
                      <Link href={sideDetailHref} className="focus:outline-none after:absolute after:inset-0">
                        {ev.title}
                      </Link>
                    </h4>
                    <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1.5">
                      {ev.date} • {ev.loc || (isEn ? 'Webinar' : 'Hội thảo')}
                    </div>
                    <div className="flex items-center gap-1 text-orange-600 text-[11px] font-bold uppercase tracking-wide">
                      {isEn ? 'Details' : 'Chi tiết'} <ChevronRight size={12} />
                    </div>
                  </div>
                </Reveal>
              );
            })}

            <div className="mt-auto pt-2">
              <Link
                href={allEventsHref}
                data-page-builder-config-path={JSON.stringify(['ctaLabel'])}
                data-page-builder-cta-key={JSON.stringify(['ctaUrl'])}
                className="block w-full text-center py-2.5 bg-white border border-slate-300 text-slate-800 rounded-[8px] font-bold text-xs sm:text-sm hover:border-orange-600 hover:bg-orange-600 hover:text-white transition-all uppercase tracking-wider shadow-xs btn-modern-interaction cursor-pointer"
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
