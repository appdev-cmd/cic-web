'use client';

import React from 'react';
import Link from 'next/link';
import {
  Box,
  Clock,
} from 'lucide-react';
import type { Product } from '@/shared/types';
import type { PublicNewsItem } from '../../types';
import { useI18n } from '@/shared/i18n';
import { Reveal } from '@shared/motion';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface NewsDetailSidebarProps {
  showTOC?: boolean;
  isTocOpen?: boolean;
  setIsTocOpen?: (open: boolean) => void;
  tocItems?: Array<{ id: string; title: string; fullTitle: string }>;
  activeTocId?: string | null;
  scrollToSection?: (id: string) => void;
  effectiveLinkedProducts: Product[];
  latestNews: PublicNewsItem[];
  onNavigateToProduct?: (productId: number) => void;
  onSelectNews: (id: string) => void;
}

export function NewsDetailSidebar({
  effectiveLinkedProducts,
  latestNews,
  onNavigateToProduct: _onNavigateToProduct,
  onSelectNews: _onSelectNews,
}: NewsDetailSidebarProps) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const displayedLatest = latestNews.slice(0, 4);
  const displayedProducts = effectiveLinkedProducts.slice(0, 4);

  return (
    <aside className="lg:col-span-4 space-y-6">
      {/* 1. TIN MỚI NHẤT (4 bài, card thoáng rõ giống robot-web) */}
      {displayedLatest.length > 0 && (
        <Reveal
          trigger="mount"
          variant="up"
          distance="sm"
          delay={0.14}
          className="bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 rounded-[12px] space-y-3.5"
        >
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-950 border-b border-slate-100 pb-2.5 flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-orange-600 shrink-0" />
            <span>{isEn ? 'Latest News' : 'Tin mới nhất'}</span>
          </h3>

          <div className="space-y-2.5">
            {displayedLatest.map((article) => (
              <Link
                key={article.id}
                href={buildPublicDetailHref(locale, 'news', article.slug || article.id)}
                className="group cursor-pointer p-2.5 hover:bg-slate-50 transition-all flex items-center gap-3.5 rounded-[10px]"
              >
                {article.img?.trim() ? (
                  <img
                    src={article.img.trim()}
                    alt={article.title}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 object-cover border border-slate-200 shrink-0 rounded-[8px] bg-slate-100"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 bg-slate-100 border border-slate-200 shrink-0 rounded-[8px] flex items-center justify-center text-slate-400">
                    <Clock size={18} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                    {article.title}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-1 mt-1 flex items-center gap-1 font-medium">
                    <Clock size={12} className="text-orange-600 shrink-0" />
                    <span>{article.date}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {/* 2. SẢN PHẨM LIÊN QUAN (4 sản phẩm, 1 khung gọn sạch không bọc lồng block, sticky theo cuộn trang) */}
      {displayedProducts.length > 0 && (
        <div
          data-testid="sticky-related-products-block"
          className="lg:sticky lg:top-24 bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 rounded-[12px]"
        >
          <Reveal trigger="mount" variant="fade" delay={0.2} className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-950 border-b border-slate-100 pb-2.5 flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-orange-600 shrink-0" />
            <span>{isEn ? 'Related Products' : 'Sản phẩm liên quan'}</span>
          </h3>
          <div className="divide-y divide-slate-100">
            {displayedProducts.map((prod) => {
              const prodSlug = (prod as Product & { slug?: string }).slug || prod.id;
              return (
              <Link
                key={prod.id}
                href={buildPublicDetailHref(locale, 'products', prodSlug)}
                className="group cursor-pointer py-3 first:pt-1 last:pb-1 px-2 -mx-2 hover:bg-slate-50 transition-colors flex items-center gap-3.5 rounded-[8px]"
              >
                {(prod.img || (prod as any).image)?.trim() ? (
                  <img
                    src={(prod.img || (prod as any).image).trim()}
                    alt={prod.name}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 object-contain bg-slate-50/70 p-1.5 shrink-0 rounded-[8px] group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-16 h-16 bg-slate-50 shrink-0 rounded-[8px] flex items-center justify-center text-slate-400">
                    <Box size={20} />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                    {prod.name}
                  </h4>
                  {(prod.description || (prod as any).desc) ? (
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {prod.description || (prod as any).desc}
                    </p>
                  ) : null}
                  <p className="text-xs font-bold text-orange-600 pt-0.5 flex items-center gap-1">
                    <span>{prod.price || (isEn ? 'Contact for Quote' : 'Liên hệ báo giá')}</span>
                    <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                  </p>
                </div>
              </Link>
              );
            })}
          </div>
          </Reveal>
        </div>
      )}
    </aside>
  );
}
