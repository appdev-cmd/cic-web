'use client';

import React from 'react';
import {
  Box,
  Clock,
} from 'lucide-react';
import type { Product } from '@/shared/types';
import type { PublicNewsItem } from '../../types';
import { useI18n } from '@/shared/i18n';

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
  onNavigateToProduct,
  onSelectNews,
}: NewsDetailSidebarProps) {
  const { locale } = useI18n();

  return (
    <aside className="lg:col-span-4 space-y-6">
      {/* Linked Products / Solutions Block */}
      {effectiveLinkedProducts.length > 0 && (
        <div className="bg-transparent p-0 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-950 border-b border-slate-200 pb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Box size={16} className="text-orange-600" />
              <span>{locale === 'en' ? 'Related Products' : 'Sản phẩm liên quan'}</span>
            </div>
          </h3>
          <div className="space-y-2.5">
            {effectiveLinkedProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() => onNavigateToProduct?.(prod.id)}
                className="group cursor-pointer p-2 bg-transparent hover:bg-slate-100/60 border-0 transition-all flex items-center gap-3 rounded-[8px]"
              >
                {(prod.img || (prod as any).image)?.trim() ? (
                  <img
                    src={(prod.img || (prod as any).image).trim()}
                    alt={prod.name}
                    className="w-11 h-11 object-cover border border-slate-200 shrink-0 rounded-[6px]"
                  />
                ) : (
                  <div className="w-11 h-11 bg-slate-100 border border-slate-200 shrink-0 rounded-[6px] flex items-center justify-center text-slate-400">
                    <Box size={16} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                    {prod.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                    {prod.description || (prod as any).desc}
                  </p>
                  <p className="text-[10px] font-bold text-orange-600 mt-0.5">{prod.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Latest News */}
      {latestNews.length > 0 && (
        <div className="bg-transparent p-0 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-950 border-b border-slate-200 pb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-orange-600" />
              <span>{locale === 'en' ? 'Latest News' : 'Tin mới nhất'}</span>
            </div>
          </h3>

          <div className="space-y-2.5">
            {latestNews.map((article) => (
              <div
                key={article.id}
                onClick={() => onSelectNews(article.id)}
                className="group cursor-pointer p-2 bg-transparent hover:bg-slate-100/60 border-0 transition-all flex items-center gap-3 rounded-[8px]"
              >
                {article.img?.trim() ? (
                  <img
                    src={article.img.trim()}
                    alt={article.title}
                    className="w-14 h-14 object-cover border border-slate-200 shrink-0 rounded-[6px]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 bg-slate-100 border border-slate-200 shrink-0 rounded-[6px] flex items-center justify-center text-slate-400">
                    <Clock size={16} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                    {article.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-1 flex items-center gap-1 font-medium">
                    <Clock size={11} className="text-orange-600 shrink-0" />
                    <span>{article.date}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
