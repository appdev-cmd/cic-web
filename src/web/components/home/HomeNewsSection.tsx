'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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

const ITEMS_PER_PAGE = 3;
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
  const [pageIndex, setPageIndex] = useState(0);

  const visibleNews = newsItems.filter((n) => n.category !== 'investor').slice(0, MAX_HOME_NEWS);
  const totalPages = Math.max(1, Math.ceil(visibleNews.length / ITEMS_PER_PAGE));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pageItems = visibleNews.slice(
    safePageIndex * ITEMS_PER_PAGE,
    safePageIndex * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );

  const handlePrev = () => {
    setPageIndex((prev) => (prev - 1 + totalPages) % totalPages);
  };

  const handleNext = () => {
    setPageIndex((prev) => (prev + 1) % totalPages);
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
          {totalPages > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isEn ? 'Previous news slide' : 'Xem nhóm tin trước'}
              className="hidden md:flex absolute -left-4 2xl:-left-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-md transition-all cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Right Arrow */}
          {totalPages > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label={isEn ? 'Next news slide' : 'Xem nhóm tin tiếp theo'}
              className="hidden md:flex absolute -right-4 2xl:-right-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-md transition-all cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={safePageIndex}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              data-page-collection="news"
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {pageItems.length > 0 ? pageItems.map((news, i) => (
                <motion.div
                  key={news.id ?? `${safePageIndex}-${i}`}
                  whileHover={{ y: -4 }}
                  onClick={() => {
                    setCurrentView('news');
                    setActiveLink('Tin tức');
                    if (setPreSelectedNewsCategory) {
                      setPreSelectedNewsCategory(news.category);
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group bg-white rounded-[10px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.04)] border border-slate-200/80 hover:border-orange-300 flex flex-col relative cursor-pointer transition-colors"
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
                </motion.div>
              )) : (
                <div className="col-span-full py-16 px-6 text-center bg-white rounded-[10px] border border-dashed border-slate-200 shadow-sm flex flex-col items-center justify-center">
                  <FileText className="w-10 h-10 text-slate-300 mb-3" />
                  <p className="text-slate-500 font-bold text-sm tracking-wide">{isEn ? 'Updating articles...' : 'Đang cập nhật bài viết...'}</p>
                  <p className="text-xs text-slate-400 mt-1">{isEn ? 'Content for this category will be published soon.' : 'Nội dung chuyên mục này sẽ sớm được phát hành.'}</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Slide pagination dots & mobile arrows */}
          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePrev}
                aria-label={isEn ? 'Previous news slide' : 'Xem nhóm tin trước'}
                className="flex md:hidden w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:text-orange-600 items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPageIndex(idx)}
                    aria-label={isEn ? `Go to slide ${idx + 1}` : `Chuyển sang trang tin ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      safePageIndex === idx ? 'w-7 bg-orange-600' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label={isEn ? 'Next news slide' : 'Xem nhóm tin tiếp theo'}
                className="flex md:hidden w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-orange-600 hover:text-orange-600 items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <ChevronRight size={18} />
              </button>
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
