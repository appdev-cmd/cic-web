import React from 'react';
import { motion } from 'motion/react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { EventItem } from '@shared/types';
import { getDaysRemaining } from '../eventUtils';
import { useI18n } from '@/shared/i18n';

interface EventCardProps {
  event: EventItem;
  onSelect: (event: EventItem) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onSelect }) => {
  const { locale } = useI18n();
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const imgSrc = event.img?.trim() || '';

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      onClick={() => {
        const sel = window.getSelection();
        if (sel && sel.toString().trim().length > 0) return;
        onSelect(event);
      }}
      className="bg-transparent border-0 p-0 shadow-none transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer group"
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
        <div className="pt-3 pb-1 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#6B7280] font-semibold">
            <span className="flex items-center gap-1.5">
              <Clock size={12} className="text-[#FC5115] shrink-0" />
              {event.date}
            </span>
            <span className="flex items-center gap-1 truncate max-w-[120px]">
              <MapPin size={12} className="text-slate-400 shrink-0" />
              {event.location}
            </span>
          </div>

          <h3 className="text-sm font-semibold text-[#333] group-hover:text-[#FC5115] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
            {event.title}
          </h3>

          <p className="text-sm text-[#6B7280] line-clamp-2 leading-relaxed pt-0.5">
            {event.shortDesc}
          </p>

          <div className="pt-2 flex items-center text-[11px] font-bold text-[#FC5115] group-hover:translate-x-1 transition-transform">
            <span>{locale === 'en' ? 'View details' : 'Xem chi tiết'}</span>
            <span className="ml-1">→</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
