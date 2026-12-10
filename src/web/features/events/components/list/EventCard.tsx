import React from 'react';
import Link from 'next/link';
import { MOTION_DURATION, RevealItem } from '@shared/motion';
import { Calendar, MapPin } from 'lucide-react';
import type { EventItem } from '@shared/types';
import { getDaysRemaining } from '../eventUtils';
import { useI18n } from '@/shared/i18n';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface EventCardProps {
  event: EventItem;
  index?: number;
  onSelect: (event: EventItem) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, index = 0, onSelect: _onSelect }) => {
  const { locale } = useI18n();
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const imgSrc = event.img?.trim() || '';
  const eventHref = buildPublicDetailHref(locale, 'events', event.slug || event.id);

  return (
    <RevealItem
      as="article"
      index={index}
      columns={4}
      step={0.08}
      maxDelay={0.28}
      variant="up"
      distance="sm"
      duration={MOTION_DURATION.card}
      className="relative bg-transparent border-0 p-0 shadow-none hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer group"
    >
      <div>
        {/* Thumbnail Image */}
        <div className="aspect-[16/10] bg-slate-900 rounded-[12px] overflow-hidden relative flex items-center justify-center">
          {imgSrc && !hasError ? (
            <img
              src={imgSrc}
              alt={event.title}
              loading="lazy"
              decoding="async"
              onLoad={() => setIsLoaded(true)}
              onError={() => setHasError(true)}
              className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.04] transition-opacity duration-300 ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <Calendar className="w-10 h-10 text-slate-600" />
          )}

          {/* Status Indicator Badge in Top-Left */}
          <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 flex-wrap">
            {event.status === 'upcoming' && (
              <span className="bg-orange-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm rounded-[6px]">
                {locale === 'en' ? 'UPCOMING' : 'SẮP DIỄN RA'}
              </span>
            )}
            {event.status === 'ongoing' && (
              <span className="bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm rounded-[6px]">
                {locale === 'en' ? 'ONGOING' : 'ĐANG DIỄN RA'}
              </span>
            )}
            {event.status === 'past' && (
              <span className="bg-slate-800 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm rounded-[6px]">
                {locale === 'en' ? 'ENDED' : 'ĐÃ KẾT THÚC'}
              </span>
            )}
            {event.isFeatured && (
              <span className="bg-amber-500 text-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm rounded-[6px]">
                {locale === 'en' ? 'FEATURED' : 'NỔI BẬT'}
              </span>
            )}
          </div>

          {/* Days Remaining Pill for Upcoming */}
          {event.status === 'upcoming' && (
            <div className="absolute bottom-2.5 right-2.5 bg-slate-950/90 text-orange-400 border border-slate-800 text-[10px] font-bold px-2 py-0.5 shadow-sm rounded-[8px]">
              {locale === 'en'
                ? `${getDaysRemaining(event.startDate)} days left`
                : `Còn ${getDaysRemaining(event.startDate)} ngày`}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="pt-3 pb-1 flex flex-col">
          <h2 className="text-sm font-semibold text-[#333] group-hover:text-[#FC5115] transition-colors leading-snug line-clamp-3 min-h-[3.75rem] mb-2">
            <Link href={eventHref} className="focus:outline-none after:absolute after:inset-0">
              {event.title}
            </Link>
          </h2>

          <div className="divide-y divide-slate-200/80 border-t border-slate-200/80 text-xs text-[#6B7280] font-medium">
            <div className="flex items-center gap-2 py-2.5">
              <Calendar size={15} className="text-slate-500 shrink-0" />
              <span>{event.date}</span>
            </div>
            <div className="flex items-start gap-2 py-2.5">
              <MapPin size={15} className="text-slate-500 shrink-0 mt-0.5" />
              <span className="line-clamp-2 leading-snug">{event.location}</span>
            </div>
          </div>
        </div>
      </div>
    </RevealItem>
  );
};
