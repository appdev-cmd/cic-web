'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronRight, FileText } from 'lucide-react';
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

  const visibleNews = newsItems.filter((n) => n.category !== 'investor');

  return (
    <section data-page-builder-section-key="home.news" id="news" className="py-10 sm:py-12 bg-slate-50/40 border-t border-slate-100 z-10 relative">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader 
          title={title || (isEn ? "News & Insights" : "Tin tức và Góc nhìn")} 
          sub={subtitle || (isEn ? "Stay updated with the latest engineering technology & digital transformation trends" : "Cập nhật xu hướng công nghệ & chuyển đổi số mới nhất")} 
          titleProps={{ 'data-page-builder-config-path': JSON.stringify(['title']) } as any}
          subProps={{ 'data-page-builder-config-path': JSON.stringify(['subtitle']) } as any}
        />

        <div data-page-collection="news" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {visibleNews.length > 0 ? visibleNews.slice(0, 4).map((news, i) => (
            <motion.div
              key={i}
              whileHover={{ y: -4 }}
              onClick={() => {
                setCurrentView('news');
                setActiveLink('Tin tức');
                if (setPreSelectedNewsCategory) {
                  setPreSelectedNewsCategory(news.category);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group bg-slate-50 rounded-[10px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col relative cursor-pointer"
            >
              <div className="h-56 overflow-hidden relative rounded-[10px] bg-slate-100 flex items-center justify-center">
                {news.img?.trim() ? (
                  <img src={news.img.trim()} alt={news.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 rounded-[10px]" />
                ) : (
                  <FileText className="w-10 h-10 text-slate-300" />
                )}
                
                {/* Watermark */}
                {brandLogoUrl ? (
                  <div className="absolute top-4 right-4 opacity-15 group-hover:opacity-35 transition-all w-10">
                    <img src={brandLogoUrl} alt="" className="w-full" />
                  </div>
                ) : null}

                <div className="absolute top-4 left-4 px-3 py-1 bg-orange-600 text-white rounded-[8px] text-[10px] font-black uppercase tracking-widest shadow-lg">
                  {news.category === 'company'
                    ? (isEn ? 'Company News' : 'Tin Công ty')
                    : news.category === 'international'
                    ? (isEn ? 'International' : 'Hợp tác Quốc tế')
                    : news.category === 'specialty'
                    ? (isEn ? 'Specialized' : 'Tin Chuyên ngành')
                    : news.category === 'promo'
                    ? (isEn ? 'Promotions' : 'Khuyến mại')
                    : news.category === 'career'
                    ? (isEn ? 'Recruitment' : 'Tuyển dụng')
                    : news.category === 'investor'
                    ? (isEn ? 'Investors' : 'Cổ đông')
                    : 'Tech News'}
                </div>
              </div>
              <div className="p-8 flex-1 flex flex-col">
                <div className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">{news.date}</div>
                <h3 className="text-xl font-black text-slate-950 mb-4 line-clamp-2 group-hover:text-orange-600 transition-colors">{news.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed mb-6 line-clamp-3">{news.desc}</p>
                <div className="mt-auto">
                  <span className="inline-flex items-center gap-2 text-orange-600 font-black text-xs uppercase tracking-widest group/link">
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
