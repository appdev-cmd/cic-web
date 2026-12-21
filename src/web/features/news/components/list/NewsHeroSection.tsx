'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Newspaper, TrendingUp } from 'lucide-react';
import type { PublicNewsItem } from '../../types';
import { useI18n } from '@/shared/i18n';
import { MOTION_DURATION, Reveal, staggerDelay } from '@shared/motion';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface NewsHeroSectionProps {
  mainStory: PublicNewsItem;
  mainStoryIsPinned: boolean;
  sideStories: PublicNewsItem[];
  activeCategoryLabel?: string | null;
  isAllCategory?: boolean;
  onSelectNews: (id: string) => void;
  getTypeSimpleText: (item: PublicNewsItem) => string;
}

export function NewsHeroSection({
  mainStory,
  mainStoryIsPinned,
  sideStories,
  activeCategoryLabel,
  isAllCategory = false,
  onSelectNews: _onSelectNews,
  getTypeSimpleText,
}: NewsHeroSectionProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const mainHref = buildPublicDetailHref(locale, 'news', mainStory.slug || mainStory.id);
  const badgeLabel = mainStoryIsPinned
    ? t.news.featuredPosts
    : isEn
    ? 'Latest Spotlight'
    : 'Tiêu điểm mới nhất';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-2 overflow-x-clip">
      {/* HERO MAIN ARTICLE (7 cols) */}
      <Reveal trigger="mount" variant="left" distance="md" duration={MOTION_DURATION.base} className="lg:col-span-7 flex">
        <Link
          href={mainHref}
          className="w-full group cursor-pointer relative overflow-hidden bg-slate-950 min-h-[360px] lg:min-h-[420px] flex flex-col justify-end rounded-[12px]"
        >
          {mainStory.img?.trim() ? (
            <img
              src={mainStory.img.trim()}
              alt={mainStory.title}
              className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.05] transition-all duration-500 ease-out"
              referrerPolicy="no-referrer"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

          <div className="relative z-10 p-6 lg:p-8 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 bg-[#FC5115] text-white text-[10px] font-black uppercase tracking-wider rounded-[8px]">
                {badgeLabel}
              </span>
              <span className="text-xs text-slate-200 font-semibold flex items-center gap-1.5">
                <Clock size={13} className="text-[#FC5115]" />
                <span>{mainStory.date}</span>
                {isAllCategory && (
                  <>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-100 font-semibold">{getTypeSimpleText(mainStory)}</span>
                  </>
                )}
              </span>
            </div>

            <h2 className="text-xl lg:text-3xl font-black text-white uppercase leading-tight group-hover:text-orange-400 transition-colors line-clamp-3">
              {mainStory.title}
            </h2>

            <div className="pt-1 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#FC5115] pr-2">
              <span>{t.news.readMore}</span>
              <ArrowRight size={16} className="transform group-hover:translate-x-1 transition-transform duration-300 shrink-0" />
            </div>
          </div>
        </Link>
      </Reveal>

      {/* SECONDARY SIDE HIGHLIGHTS (5 cols - 3 truly newest cards) */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
        <div className="text-xs font-black uppercase tracking-widest text-slate-400 pb-2 border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="text-slate-900 font-extrabold text-sm uppercase tracking-tight">
            {t.news.latestPosts}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            {!isAllCategory && activeCategoryLabel && (
              <span className="text-[11px] font-semibold normal-case tracking-normal text-slate-500 truncate">
                {activeCategoryLabel}
              </span>
            )}
            <TrendingUp size={16} className="text-[#FC5115] shrink-0" />
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-2.5">
          {sideStories.map((sideItem, idx) => (
            <Reveal
              key={sideItem.id}
              trigger="mount"
              variant="right"
              distance="sm"
              duration={MOTION_DURATION.card}
              delay={staggerDelay(idx + 1, 4, 0.08, 0.28)}
            >
              <Link
                href={buildPublicDetailHref(locale, 'news', sideItem.slug || sideItem.id)}
                className="group cursor-pointer flex gap-3.5 items-center p-2 bg-transparent hover:bg-slate-100/60 transition-all border-0 shadow-none rounded-[10px] overflow-hidden"
              >
                {/* Thumbnail Image */}
                <div className="w-32 sm:w-36 lg:w-40 h-24 lg:h-28 shrink-0 overflow-hidden relative bg-slate-900 rounded-[10px] flex items-center justify-center">
                  {sideItem.img?.trim() ? (
                    <img
                      src={sideItem.img.trim()}
                      alt={sideItem.title}
                      className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Newspaper className="w-7 h-7 text-slate-600" />
                  )}
                </div>

                {/* Meta & Title */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                    <Clock size={12} className="text-[#FC5115] shrink-0" />
                    <span>{sideItem.date}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-600 font-medium truncate">{getTypeSimpleText(sideItem)}</span>
                  </div>
                  <h3 className="text-sm lg:text-[15px] font-bold text-slate-900 group-hover:text-[#FC5115] transition-colors line-clamp-3 leading-snug">
                    {sideItem.title}
                  </h3>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}
