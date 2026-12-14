import React from 'react';
import Link from 'next/link';
import { Calendar, Clock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import type { StaticPagePublicResult } from '@/features/static-pages/types';

interface PublicLegalPageViewProps {
  pageData?: StaticPagePublicResult | null;
  fallbackView?: React.ReactNode;
  defaultTitle?: string;
  categoryTag?: string;
  locale?: 'vi' | 'en';
}

function extractLeadParagraph(html: string): string {
  const match = html.match(/<p[^>]*>(.*?)<\/p>/i);
  if (!match) return '';
  return decodeHtmlEntities(match[1].replace(/<[^>]+>/g, '').trim());
}

export const PublicLegalPageView: React.FC<PublicLegalPageViewProps> = ({
  pageData,
  fallbackView,
  defaultTitle,
  categoryTag,
  locale = 'vi',
}) => {
  if (!pageData) {
    return <>{fallbackView}</>;
  }

  const isEn = locale === 'en';
  const homeHref = isEn ? '/en' : '/';
  const resolvedDefaultTitle = defaultTitle || (isEn ? 'Legal Document' : 'Văn bản pháp lý');
  const resolvedCategoryTag = categoryTag || (isEn ? 'Legal & Policy' : 'Pháp lý & Chính sách');

  const headerSec = pageData.sections.find((s) => s.sectionKey === 'legal.header');
  const contentSec = pageData.sections.find((s) => s.sectionKey === 'legal.content');

  const headerHtml = typeof headerSec?.config?.richTextHtml === 'string'
    ? (headerSec.config.richTextHtml as string)
    : '';

  const richTextHtml = typeof contentSec?.config?.richTextHtml === 'string'
    ? (contentSec.config.richTextHtml as string)
    : '';

  if (!richTextHtml && fallbackView) {
    return <>{fallbackView}</>;
  }

  const title = pageData.name || resolvedDefaultTitle;
  const subtitle =
    extractLeadParagraph(headerHtml) ||
    pageData.seoDescription ||
    (isEn
      ? 'Official terms, policies, and regulations from CIC Technology.'
      : 'Các điều khoản, chính sách và quy định chính thức từ Ban quản trị CIC Technology.');

  const lastUpdated = pageData.publishedAt
    ? new Intl.DateTimeFormat(isEn ? 'en-US' : 'vi-VN', { dateStyle: 'long' }).format(new Date(pageData.publishedAt))
    : (isEn ? 'Not updated' : 'Chưa cập nhật');

  const cleanText = richTextHtml.replace(/<[^>]+>/g, ' ');
  const wordsCount = cleanText.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(wordsCount / 200));
  const readingTime = isEn ? `${mins} min read` : `${mins} phút`;
  const currentYear = new Date().getFullYear();

  return (
    <div className="pt-8 pb-20 relative z-10 min-h-screen bg-slate-50/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* BREADCRUMB */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-sans">
          <Link 
            href={homeHref} 
            className="hover:text-orange-600 transition-colors font-medium"
          >
            {isEn ? 'Home' : 'Trang chủ'}
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">{title}</span>
        </nav>

        {/* ARTICLE HEADER CARD */}
        <div className="bg-white border border-slate-200/90 rounded-[12px] p-6 sm:p-10 shadow-xs mb-6">
          <span className="inline-block px-3 py-1 bg-orange-50 border border-orange-100 text-orange-600 font-bold text-[11px] uppercase tracking-wider rounded-md mb-3">
            {resolvedCategoryTag}
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 uppercase tracking-tight leading-snug mb-3">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal mb-6 max-w-4xl">
              {subtitle}
            </p>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 font-medium">
            <div className="flex flex-wrap items-center gap-6">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} className="text-orange-600" /> {isEn ? 'Updated:' : 'Cập nhật:'} {lastUpdated}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} className="text-orange-600" /> {isEn ? 'Reading time:' : 'Thời gian đọc:'} {readingTime}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600" /> {isEn ? 'Version:' : 'Phiên bản:'} v{pageData.versionNumber}
              </span>
            </div>
            <span className="text-slate-400 hidden sm:inline">
              {isEn ? 'CIC Technology & Consultancy JSC' : 'Công ty CP Công nghệ và Tư vấn CIC'}
            </span>
          </div>
        </div>

        {/* MAIN ARTICLE BODY */}
        <article className="bg-white border border-slate-200/90 rounded-[12px] p-6 sm:p-10 lg:p-12 shadow-xs leading-relaxed text-slate-700 legal-article-content">
          <RichTextContent
            html={sanitizeHtmlContent(richTextHtml)}
            workspace={isEn ? 'en' : 'vi'}
          />
        </article>

        {/* FOOTER BACK BUTTON */}
        <div className="mt-8 flex items-center justify-between text-xs sm:text-sm text-slate-500">
          <span>© {currentYear} CIC Technology & Consultancy.</span>
          <Link
            href={homeHref}
            className="px-5 py-2.5 bg-white border border-slate-200 hover:border-orange-500 hover:text-orange-600 rounded-[8px] font-bold transition-all flex items-center gap-2 shadow-2xs"
          >
            <ArrowLeft size={16} /> {isEn ? 'Back to Home' : 'Quay lại trang chủ'}
          </Link>
        </div>

      </div>
    </div>
  );
};

