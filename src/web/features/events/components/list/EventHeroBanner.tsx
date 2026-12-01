import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import type { EventItem } from '@shared/types';
import { EventCountdownTimer } from '../shared/EventCountdownTimer';
import { useI18n } from '@/shared/i18n';

interface EventHeroBannerProps {
  heroEvent: EventItem;
  secondaryFeaturedEvents?: EventItem[];
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  onSelectEvent: (event: EventItem) => void;
  onOpenRegistration: (event: EventItem) => void;
}

export const EventHeroBanner: React.FC<EventHeroBannerProps> = ({
  heroEvent,
  secondaryFeaturedEvents = [],
  timeLeft,
  onSelectEvent,
  onOpenRegistration,
}) => {
  const { locale } = useI18n();

  return (
    <div className="space-y-4 mb-8">
    <section className="relative bg-white border border-slate-200/80 rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden group">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[360px] lg:min-h-[400px]">
        {/* Left: Image Hero Banner (65-70% width) */}
        <div
          onClick={() => onSelectEvent(heroEvent)}
          className="lg:col-span-8 relative bg-slate-900 min-h-[260px] sm:min-h-[320px] lg:min-h-[400px] overflow-hidden cursor-pointer flex items-center justify-center select-none"
        >
          {heroEvent.img?.trim() ? (
            <img
              src={heroEvent.img.trim()}
              alt={heroEvent.title}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <Calendar className="w-16 h-16 text-slate-700" />
          )}

          {/* Overlay gradient for contrast on mobile/tablet */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent lg:hidden pointer-events-none" />
        </div>

        {/* Right: Content Details & Action (30-35% width) */}
        <div className="lg:col-span-4 p-6 sm:p-7 lg:p-8 bg-slate-50/70 border-t lg:border-t-0 lg:border-l border-slate-100 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            {/* Status Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              {heroEvent.status === 'upcoming' ? (
                <span className="inline-block px-2.5 py-0.5 bg-orange-600 text-white text-[10px] font-black uppercase tracking-wider rounded-[4px] shadow-xs">
                  {locale === 'en' ? 'UPCOMING' : 'SẮP DIỄN RA'}
                </span>
              ) : heroEvent.status === 'ongoing' ? (
                <span className="inline-block px-2.5 py-0.5 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider rounded-[4px] shadow-xs">
                  {locale === 'en' ? 'ONGOING' : 'ĐANG DIỄN RA'}
                </span>
              ) : heroEvent.isFeatured ? (
                <span className="inline-block px-2.5 py-0.5 bg-orange-600 text-white text-[10px] font-black uppercase tracking-wider rounded-[4px] shadow-xs">
                  {locale === 'en' ? 'FEATURED' : 'NỔI BẬT'}
                </span>
              ) : (
                <span className="inline-block px-2.5 py-0.5 bg-slate-700 text-white text-[10px] font-black uppercase tracking-wider rounded-[4px] shadow-xs">
                  {locale === 'en' ? 'ENDED' : 'ĐÃ KẾT THÚC'}
                </span>
              )}

              {heroEvent.isOpenRegistration && (
                <span className="inline-block px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider rounded-[4px] shadow-xs">
                  {locale === 'en' ? 'OPEN REGISTRATION' : 'MỞ ĐĂNG KÝ'}
                </span>
              )}
            </div>

            {/* Event Title */}
            <h2
              onClick={() => onSelectEvent(heroEvent)}
              className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-snug tracking-tight hover:text-orange-600 cursor-pointer transition-colors line-clamp-3"
              title={heroEvent.title}
            >
              {heroEvent.title}
            </h2>

            {/* Date & Time */}
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
              <Calendar size={18} className="text-orange-600 shrink-0" />
              <span>{heroEvent.date}</span>
            </div>

            {/* Location */}
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
              <MapPin size={18} className="text-orange-600 shrink-0" />
              <span className="line-clamp-1">{heroEvent.location}</span>
            </div>

            {/* Countdown Widget Mini if Upcoming */}
            {heroEvent.status === 'upcoming' && (
              <EventCountdownTimer
                days={timeLeft.days}
                hours={timeLeft.hours}
                minutes={timeLeft.minutes}
                seconds={timeLeft.seconds}
                variant="hero"
              />
            )}
          </div>

          {/* CTA Button */}
          <div className="pt-2">
            {heroEvent.isOpenRegistration ? (
              <button
                type="button"
                onClick={() => onOpenRegistration(heroEvent)}
                className="w-full py-3.5 px-6 bg-orange-600 hover:bg-orange-500 text-white font-black text-sm uppercase tracking-wider rounded-full shadow-md shadow-orange-600/25 hover:shadow-lg hover:shadow-orange-600/35 transition-all text-center flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                {locale === 'en' ? 'REGISTER NOW' : 'ĐĂNG KÝ NGAY'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectEvent(heroEvent)}
                className="w-full py-3.5 px-6 bg-orange-600 hover:bg-orange-500 text-white font-black text-sm uppercase tracking-wider rounded-full shadow-md shadow-orange-600/25 hover:shadow-lg hover:shadow-orange-600/35 transition-all text-center flex items-center justify-center cursor-pointer active:scale-95"
              >
                {locale === 'en' ? 'VIEW DETAILS' : 'XEM CHI TIẾT'}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>

    {secondaryFeaturedEvents.length > 0 && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {secondaryFeaturedEvents.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectEvent(item)}
            className="bg-white border border-slate-200/80 hover:border-orange-500/40 rounded-[12px] p-3.5 flex gap-3.5 items-center shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="w-24 h-20 rounded-[8px] overflow-hidden bg-slate-900 shrink-0 relative">
              {item.img?.trim() ? (
                <img
                  src={item.img}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-orange-500 font-black text-xs">
                  CIC
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="px-1.5 py-0.5 bg-orange-50 text-orange-600 rounded uppercase tracking-wider">
                  {locale === 'en' ? 'Featured' : 'Nổi bật'}
                </span>
                <span className="text-slate-500 truncate">{item.date}</span>
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                {item.title}
              </h3>
            </div>
          </div>
        ))}
      </div>
    )}
    </div>
  );
};
