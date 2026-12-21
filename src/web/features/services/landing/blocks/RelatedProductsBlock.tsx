'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type {
  RelatedProductsBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeH2, typeLabel } from '@/shared/components/Typography';
import type { Product } from '@shared/types';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface RelatedProductsBlockProps {
  block: RelatedProductsBlock;
  accent: ServiceThemeAccent;
  products: Product[];
  isEn: boolean;
}

export function RelatedProductsBlock({
  block,
  accent,
  products,
  isEn,
}: RelatedProductsBlockProps) {
  if (products.length === 0) return null;

  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div className="max-w-[760px]">
            {block.eyebrow && (
              <span className={`block ${typeLabel} mb-3 ${isDark ? p.darkAccentText : p.eyebrow}`}>
                {block.eyebrow}
              </span>
            )}
            {block.title && (
              <h2 className={`${typeH2} !normal-case ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {block.title}
              </h2>
            )}
            {block.description && (
              <p className={`mt-2.5 text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {block.description}
              </p>
            )}
          </div>
          <Link
            href={isEn ? '/en/products' : '/products'}
            className={`inline-flex items-center gap-1.5 text-sm font-bold shrink-0 ${isDark ? p.darkAccentText : p.accentText} hover:underline underline-offset-4`}
          >
            <span>{isEn ? 'View all products' : 'Xem tất cả sản phẩm'}</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.slice(0, 8).map((prod) => (
            <Link
              key={prod.id}
              href={`${isEn ? '/en/products' : '/products'}?q=${encodeURIComponent(prod.name)}`}
              className="group rounded-[10px] border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col"
            >
              <div className="h-[148px] bg-slate-50 flex items-center justify-center p-4 overflow-hidden">
                {prod.img ? (
                  <img
                    src={prod.img}
                    alt={prod.name}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    CIC
                  </span>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1 border-t border-slate-100">
                {prod.brand && (
                  <span className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${p.eyebrow}`}>
                    {prod.brand}
                  </span>
                )}
                <h3 className="text-[15px] font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                  {prod.name}
                </h3>
                {prod.desc && (
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {prod.desc}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
