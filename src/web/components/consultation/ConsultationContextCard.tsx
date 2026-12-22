'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, FileText } from 'lucide-react';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

export interface ConsultationArticleContext {
  id: string;
  slug: string;
  title: string;
  summary?: string | null;
  image?: string | null;
  categoryName?: string | null;
  date?: string | null;
}

interface ConsultationContextCardProps {
  article: ConsultationArticleContext;
  locale: 'vi' | 'en';
}

export function ConsultationContextCard({
  article,
  locale,
}: ConsultationContextCardProps) {
  const isEn = locale === 'en';
  const articleHref = buildPublicDetailHref(locale, 'news', article.slug || article.id);
  const title = decodeHtmlEntities(article.title);
  const summary = decodeHtmlEntities(article.summary);
  const categoryName = decodeHtmlEntities(article.categoryName);

  return (
    <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden shadow-sm">
      <div className="aspect-[16/9] bg-slate-100 overflow-hidden relative flex items-center justify-center">
        {article.image?.trim() ? (
          <img
            src={article.image.trim()}
            alt={title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <FileText className="w-10 h-10 text-slate-400" />
        )}
      </div>

      <div className="p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center rounded-[6px] border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-bold uppercase tracking-wider text-orange-700">
            {isEn ? 'Related Article' : 'Bài viết liên quan'}
          </span>
          {categoryName ? (
            <span className="text-slate-500 font-semibold">{categoryName}</span>
          ) : null}
        </div>

        <h2 className="text-base font-bold text-slate-900 leading-snug">
          {title}
        </h2>

        {summary ? (
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
            {summary}
          </p>
        ) : null}

        {article.date ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Calendar size={13} className="text-orange-600 shrink-0" />
            <span>{article.date}</span>
          </p>
        ) : null}

        <div className="pt-2 border-t border-slate-100">
          <Link
            href={articleHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors"
          >
            <ArrowLeft size={13} />
            <span>{isEn ? 'Back to full article' : 'Quay lại đọc bài viết'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
