'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { SectionHeader } from '@shared/components/Typography';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';

export type HomeNewsDisplayItem = {
  id?: string | number;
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
}

const MAX_HOME_NEWS = 6;

export const HomeNewsSection: React.FC<HomeNewsSectionProps> = ({
  title,
  subtitle,
  ctaLabel,
  ctaUrl,
  newsItems,
  setCurrentView,
  setActiveLink,
  setPreSelectedNewsCategory,
}) => {
  const { locale } = useI18n();
  const { brandLogoUrl } = usePublicSettings();
  const isEn = locale === 'en';
  const [itemsPerView, setItemsPerView] = useState(3);
  const [activeIndex, setActiveIndex] = useState(0);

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
    <section data-page-builder-section-key="home.news" id="news" className="py-10 sm:py-12 bg-slate-50/40 border-t border-slate-100 z-10 relative">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader 
          title={title || (isEn ? "News & Insights" : "Tin tức và Góc nhìn")} 
          sub={subtitle || (isEn ? "Stay updated with the latest engineering technology & digital transformation trends" : "Cập nhật xu hướng công nghệ & chuyển đổi số mới nhất")} 
          titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
          subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
        />

        <div className="relative">
          {/* Left Arrow */}
          {maxIndex > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isEn ? 'Previous article' : 'Xem tin trước'}
              className="flex absolute -left-3 md:-left-4 2xl:-left-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-md transition-all cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Right Arrow */}
          {maxIndex > 0 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label={isEn ? 'Next article' : 'Xem tin tiếp theo'}
              className="flex absolute -right-3 md:-right-4 2xl:-right-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-md transition-all cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          )}

          {visibleNews.length > 0 ? (
            <div className="overflow-hidden -mx-2.5 py-2" data-page-collection="news">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${safeIndex * (100 / itemsPerView)}%)` }}
              >
                {visibleNews.map((news, i) => (
                  <div
                    key={news.id ?? i}
                    className="w-full md:w-1/3 shrink-0 px-2.5"
                  >
                    <div
                      onClick={() => {
                        setCurrentView('news');
                        setActiveLink('Tin tức');
                        if (setPreSelectedNewsCategory) {
                          setPreSelectedNewsCategory(news.category);
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group h-full bg-white rounded-[10px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.04)] border border-slate-200/80 hover:border-orange-300 hover:-translate-y-1 flex flex-col relative cursor-pointer transition-all duration-300"
                    >
                      <div className="h-56 overflow-hidden relative bg-slate-100 flex items-center justify-center">
                        {news.img?.trim() ? (
                          <img src={news.img.trim()} alt={news.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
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
                      <div className="p-5 sm:p-6 flex-1 flex flex-col">
                        <div className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">{news.date}</div>
                        <h3 className="text-base sm:text-[17px] font-medium text-slate-900 mb-4 leading-snug line-clamp-3 group-hover:text-orange-600 transition-colors">
                          {news.title}
                        </h3>
                        <div className="mt-auto pt-3 border-t border-slate-100">
                          <span className="inline-flex items-center gap-2 text-orange-600 font-bold text-xs uppercase tracking-wider group/link">
                            {isEn ? 'Read More' : 'Đọc tiếp'} <ArrowRight size={14} className="group-hover/link:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-16 px-6 text-center bg-white rounded-[10px] border border-dashed border-slate-200 shadow-sm flex flex-col items-center justify-center">
              <FileText className="w-10 h-10 text-slate-300 mb-3" />
              <p className="text-slate-500 font-bold text-sm tracking-wide">{isEn ? 'Updating articles...' : 'Đang cập nhật bài viết...'}</p>
              <p className="text-xs text-slate-400 mt-1">{isEn ? 'Content for this category will be published soon.' : 'Nội dung chuyên mục này sẽ sớm được phát hành.'}</p>
            </div>
          )}
        </div>

        <div className="text-center mt-5 md:mt-6">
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
