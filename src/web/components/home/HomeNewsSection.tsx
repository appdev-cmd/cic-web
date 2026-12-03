'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { SectionHeader } from '@shared/components/Typography';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';

export type HomeNewsDisplayItem = {
  id?: string | number;
  slug?: string;
  category: string;
  title: string;
  date: string;
  desc: string;
  img: string;
};

export interface HomeNewsSectionProps {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  newsItems: readonly HomeNewsDisplayItem[];
  renderPolicy?: any;
  setCurrentView: (view: any) => void;
  setActiveLink: (link: any) => void;
  setPreSelectedNewsCategory?: (cat: any) => void;
  onSelectNews?: (slugOrId: string) => void;
}

const MAX_HOME_NEWS = 6;
const AUTOPLAY_INTERVAL_MS = 4500;

export const HomeNewsSection: React.FC<HomeNewsSectionProps> = ({
  title,
  subtitle,
  ctaLabel,
  ctaUrl,
  newsItems,
  setCurrentView,
  setActiveLink,
  setPreSelectedNewsCategory,
  onSelectNews,
}) => {
  const { locale } = useI18n();
  const { brandLogoUrl } = usePublicSettings();
  const isEn = locale === 'en';
  const [itemsPerView, setItemsPerView] = useState(3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setItemsPerView(mq.matches ? 3 : 1);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const visibleNews = newsItems.filter((n) => n.category !== 'investor').slice(0, MAX_HOME_NEWS);
  const maxIndex = Math.max(0, visibleNews.length - itemsPerView);
  const safeIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (maxIndex <= 0 || isPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => {
        const current = Math.min(prev, maxIndex);
        return current >= maxIndex ? 0 : current + 1;
      });
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [maxIndex, isPaused, safeIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => {
      const current = Math.min(prev, maxIndex);
      return current <= 0 ? maxIndex : current - 1;
    });
  };

  const handleNext = () => {
    setActiveIndex((prev) => {
      const current = Math.min(prev, maxIndex);
      return current >= maxIndex ? 0 : current + 1;
    });
  };

  return (
    <section
      data-page-builder-section-key="home.news"
      id="news"
      className="py-10 sm:py-12 bg-slate-50/40 border-t border-slate-100 z-10 relative"
    >
      <div className="max-w-[1384px] mx-auto px-3 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <SectionHeader
            title={title || (isEn ? 'News & Insights' : 'Tin tức và Góc nhìn')}
            sub={
              subtitle ||
              (isEn
                ? 'Stay updated with the latest engineering technology & digital transformation trends'
                : 'Cập nhật xu hướng công nghệ & chuyển đổi số mới nhất')
            }
            titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
            subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
          />
        </div>

        <div
          className="flex items-start gap-3 sm:gap-4"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPaused(false);
            }
          }}
        >
          {/* Left Arrow — completely outside the cards */}
          {maxIndex > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isEn ? 'Previous article' : 'Xem tin trước'}
              className="shrink-0 mt-[96px] sm:mt-[92px] w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white border border-slate-300 text-slate-600 hover:border-orange-600 hover:bg-orange-600 hover:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          <div className="flex-1 min-w-0 overflow-hidden">
            {visibleNews.length > 0 ? (
              <div className="-mx-3" data-page-collection="news">
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${safeIndex * (100 / itemsPerView)}%)` }}
                >
                  {visibleNews.map((news, i) => (
                    <article
                      key={news.id ?? i}
                      className="w-full md:w-1/3 shrink-0 px-3"
                    >
                      <div
                        onClick={() => {
                          const targetSlugOrId = String(news.slug || news.id || '').trim();
                          if (onSelectNews && targetSlugOrId) {
                            onSelectNews(targetSlugOrId);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                            return;
                          }
                          setCurrentView('news');
                          setActiveLink('Tin tức');
                          if (setPreSelectedNewsCategory) {
                            setPreSelectedNewsCategory(news.category);
                          }
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="group h-full flex flex-col cursor-pointer"
                      >
                        {/* Clean rounded image without outer card box */}
                        <div className="h-56 w-full rounded-xl overflow-hidden relative bg-slate-100 flex items-center justify-center">
                          {news.img?.trim() ? (
                            <img
                              src={news.img.trim()}
                              alt={news.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <FileText className="w-10 h-10 text-slate-300" />
                          )}

                          {/* Watermark */}
                          {brandLogoUrl ? (
                            <div className="absolute top-3.5 right-3.5 opacity-15 group-hover:opacity-35 transition-all w-9">
                              <img src={brandLogoUrl} alt="" className="w-full" />
                            </div>
                          ) : null}
                        </div>

                        {/* Text flush with image left edge (zero horizontal padding) */}
                        <div className="pt-4 pb-5 flex-1 flex flex-col text-left">
                          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-2">
                            <span>{news.date}</span>
                            {news.category ? (
                              <>
                                <span aria-hidden="true">•</span>
                                <span className="truncate">{news.category}</span>
                              </>
                            ) : null}
                          </div>
                          <h3
                            style={{ textWrap: 'wrap' }}
                            className="w-full text-base sm:text-[17px] font-medium text-slate-900 leading-snug line-clamp-2 group-hover:text-orange-600 transition-colors"
                          >
                            {news.title}
                          </h3>
                        </div>

                        {/* Clean editorial bottom hairline with accent segment */}
                        <div className="mt-auto relative h-[2px] w-full bg-slate-200 overflow-hidden">
                          <span className="block h-full w-1/3 bg-orange-600 group-hover:w-full transition-all duration-300" />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-16 px-6 text-center bg-white rounded-[10px] border border-dashed border-slate-200 shadow-sm flex flex-col items-center justify-center">
                <FileText className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-slate-500 font-bold text-sm tracking-wide">
                  {isEn ? 'Updating articles...' : 'Đang cập nhật bài viết...'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {isEn
                    ? 'Content for this category will be published soon.'
                    : 'Nội dung chuyên mục này sẽ sớm được phát hành.'}
                </p>
              </div>
            )}
          </div>

          {/* Right Arrow — completely outside the cards */}
          {maxIndex > 0 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label={isEn ? 'Next article' : 'Xem tin tiếp theo'}
              className="shrink-0 mt-[96px] sm:mt-[92px] w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white border border-slate-300 text-slate-600 hover:border-orange-600 hover:bg-orange-600 hover:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>

        <div className="text-center mt-6 md:mt-8">
          <button
            data-page-builder-config-path={JSON.stringify(['ctaLabel'])}
            data-page-builder-cta-key={JSON.stringify(['ctaUrl'])}
            onClick={() => {
              setCurrentView('news');
              setActiveLink('Tin tức');
              if (setPreSelectedNewsCategory) {
                setPreSelectedNewsCategory('all');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-black uppercase tracking-widest text-xs transition-all group btn-modern-interaction shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{ctaLabel || (isEn ? 'View All News' : 'Xem tất cả tin tức')}</span>
            <ChevronRight size={16} className="inline-block group-hover:translate-x-1.5 transition-transform" />
          </button>
        </div>
      </div>
    </section>
  );
};
