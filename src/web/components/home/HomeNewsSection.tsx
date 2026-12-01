'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { typeH2 } from '@shared/components/Typography';
import { sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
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

  const resolvedTitle = title || (isEn ? 'News & Insights' : 'Tin tức và Góc nhìn');
  const resolvedSubtitle =
    subtitle ||
    (isEn
      ? 'Stay updated with the latest engineering technology & digital transformation trends'
      : 'Cập nhật xu hướng công nghệ & chuyển đổi số mới nhất');

  return (
    <section
      data-page-builder-section-key="home.news"
      id="news"
      className="py-12 sm:py-16 bg-white border-t border-slate-100 z-10 relative"
    >
      <div className="max-w-7xl mx-auto px-6">
        {/* Flush-left editorial header with CTA aligned to right edge */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="text-left max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-2">
              {isEn ? 'NEWS' : 'TIN TỨC'}
            </div>
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className={`${typeH2} text-slate-950 mb-2`}
              dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(resolvedTitle) }}
            />
            {resolvedSubtitle ? (
              <p
                data-page-builder-config-path={JSON.stringify(['subtitle'])}
                className="text-sm sm:text-base text-slate-500 font-normal leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(resolvedSubtitle) }}
              />
            ) : null}
          </div>

          <button
            type="button"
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
            className="self-start sm:self-end shrink-0 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-md font-semibold text-sm transition-colors shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{ctaLabel || (isEn ? 'View All News' : 'Xem tất cả tin tức')}</span>
          </button>
        </div>

        <div className="relative">
          {/* Left Arrow */}
          {maxIndex > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isEn ? 'Previous article' : 'Xem tin trước'}
              className="flex absolute -left-3 md:-left-4 min-[1400px]:-left-14 top-[112px] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-300 text-slate-600 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-sm transition-all cursor-pointer"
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
              className="flex absolute -right-3 md:-right-4 min-[1400px]:-right-14 top-[112px] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-slate-300 text-slate-600 hover:border-orange-600 hover:bg-orange-600 hover:text-white items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          )}

          {visibleNews.length > 0 ? (
            <div className="overflow-hidden -mx-3" data-page-collection="news">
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
                        <h3 className="text-base sm:text-[17px] font-medium text-slate-900 leading-snug line-clamp-2 group-hover:text-orange-600 transition-colors">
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
            <div className="py-16 px-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center">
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
      </div>
    </section>
  );
};
