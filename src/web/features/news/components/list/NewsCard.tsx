'use client';

import React from 'react';
import Link from 'next/link';
import { MOTION_DURATION, RevealItem } from '@shared/motion';
import { ArrowRight, Clock, Newspaper } from 'lucide-react';
import type { PublicNewsItem } from '../../types';
import { useI18n } from '@/shared/i18n';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface NewsCardProps {
  news: PublicNewsItem;
  index: number;
  onSelectNews: (id: string) => void;
  getTypeSimpleText: (item: PublicNewsItem) => string;
}

export function NewsCard({
  news,
  index,
  onSelectNews: _onSelectNews,
  getTypeSimpleText,
}: NewsCardProps) {
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasImgError, setHasImgError] = React.useState(false);
  const { t, locale } = useI18n();
  const imgSrc = news.img?.trim() || '';
  const detailHref = buildPublicDetailHref(locale, 'news', news.slug || news.id);

  return (
    <RevealItem
      as="article"
      key={news.id}
      index={index}
      columns={3}
      step={0.08}
      maxDelay={0.24}
      variant="up"
      distance="sm"
      duration={MOTION_DURATION.card}
      className="group relative cursor-pointer bg-transparent border-0 p-0 transition-all duration-300 shadow-none flex flex-col overflow-hidden rounded-[12px]"
    >
      {/* Card Image */}
      <div className="w-full h-52 lg:h-56 shrink-0 relative overflow-hidden bg-slate-100 rounded-[14px]">
        {imgSrc && !hasImgError ? (
          <img 
            src={imgSrc} 
            alt={news.title}
            loading={index < 3 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasImgError(true)}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200/80 flex items-center justify-center text-slate-400">
            <Newspaper className="w-10 h-10 opacity-60" />
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="pt-4 pb-2 flex flex-col flex-1 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
          <Clock size={12} className="text-[#FC5115] shrink-0" />
          <span>{news.date}</span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-600 font-medium">{getTypeSimpleText(news)}</span>
        </div>

        <h3 className="text-base font-semibold text-[#333] group-hover:text-[#FC5115] transition-colors leading-snug line-clamp-3 flex-1">
          <Link href={detailHref} className="focus:outline-none after:absolute after:inset-0">
            {news.title}
          </Link>
        </h3>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#FC5115] pr-2">
          <span>{t.news.readMore}</span>
          <ArrowRight size={14} className="transform group-hover:translate-x-1 transition-transform duration-300 shrink-0" />
        </div>
      </div>
    </RevealItem>
  );
}
