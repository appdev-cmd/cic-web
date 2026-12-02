'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Facebook,
  FileText,
  Linkedin,
  Monitor,
  PhoneCall,
  Smartphone,
  Tablet,
  Twitter,
  X,
} from 'lucide-react';
import { PublicSitePreviewFooter, PublicSitePreviewHeader } from '../../../components/PublicSitePreviewChrome';
import { ResponsiveWebsitePreviewFrame } from '../../../components/ResponsiveWebsitePreviewFrame';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { normalizeHtmlContent, normalizeMediaUrl } from '@/shared/lib/content';
import { extractTocItems, injectHeadingIds } from '@/web/features/news/utils/tocHelper';
import type { NewsArticle, RelatedProductItem } from '../types';

interface Props {
  isOpen: boolean;
  article: NewsArticle | null;
  categoryName?: string;
  relatedArticles?: NewsArticle[];
  relatedProducts?: RelatedProductItem[];
  onClose: () => void;
}

const displayDate = (value?: string) => {
  if (!value) return new Intl.DateTimeFormat('vi-VN').format(new Date());
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat('vi-VN').format(date);
};

export const ArticlePreviewModal: React.FC<Props> = ({
  isOpen,
  article,
  categoryName,
  relatedArticles = [],
  relatedProducts = [],
  onClose,
}) => {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isTocOpen, setIsTocOpen] = useState(true);

  const normalizedContent = useMemo(() => {
    if (!article?.content) return '';
    return normalizeHtmlContent(injectHeadingIds(article.content));
  }, [article?.content]);

  const tocItems = useMemo(() => {
    if (!article?.content) return [];
    return extractTocItems(article.content);
  }, [article?.content]);

  if (!isOpen || !article) return null;

  const coverImg = normalizeMediaUrl(article.image);
  const resolvedCategory = categoryName || 'Tin tức công nghệ';
  const resolvedDate = displayDate(article.start_time || article.created_time);
  const linkedNews =
    article.news_related?.length > 0
      ? relatedArticles.filter((a) => article.news_related.includes(a.id)).slice(0, 4)
      : relatedArticles.filter((a) => a.id !== article.id).slice(0, 4);
  const linkedProducts =
    article.products_related?.length > 0
      ? relatedProducts.filter((p) => article.products_related.includes(p.id)).slice(0, 4)
      : [];

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-slate-950/85"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước bài viết"
    >
      {/* Top Preview Toolbar */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-700 bg-slate-900 px-5 text-white">
        <div className="min-w-0">
          <p className="text-xs font-bold">Xem trước sát giao diện Website công khai</p>
          <p className="truncate text-[11px] text-slate-400">
            /news/{article.alias || 'bai-viet-moi'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg bg-slate-800 p-1">
            {(
              [
                ['desktop', Monitor],
                ['tablet', Tablet],
                ['mobile', Smartphone],
              ] as const
            ).map(([value, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => setDevice(value)}
                className={`rounded-md p-1.5 cursor-pointer transition-colors ${
                  device === value ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                aria-label={`Xem ${value}`}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-800 cursor-pointer"
            aria-label="Đóng xem trước"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Responsive Frame mirroring real NewsDetailView */}
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-slate-800 p-4 sm:p-5">
        <ResponsiveWebsitePreviewFrame device={device}>
          <PublicSitePreviewHeader view="news" />

          <div className="min-h-screen bg-slate-50/50 text-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
              {/* HERO HEADER SECTION (matches NewsDetailHero) */}
              <section className="w-full space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-medium">
                  <nav className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                    <span>Trang chủ</span>
                    <span>/</span>
                    <span>Tin tức</span>
                    <span>/</span>
                    <span className="text-slate-900 font-semibold line-clamp-1 max-w-xs sm:max-w-md">
                      {article.title || 'Chưa có tiêu đề'}
                    </span>
                  </nav>

                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-white px-3.5 py-1.5 border border-slate-200 shadow-2xs rounded-[8px] shrink-0">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại</span>
                  </span>
                </div>

                {/* Category badge + Date + Views */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="bg-orange-600/10 border border-orange-500/20 text-orange-600 font-black px-3 py-1 uppercase tracking-wider text-[10px]">
                    {resolvedCategory}
                  </span>
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-orange-600" />
                    {resolvedDate}
                  </span>
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-orange-600" />
                    Xem trước
                  </span>
                </div>

                <h1
                  style={{ textWrap: 'wrap' }}
                  className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-950 leading-tight"
                >
                  {article.title || 'Chưa có tiêu đề bài viết'}
                </h1>

                {/* Share Row (visual fidelity with NewsDetailHero) */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200/60">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 hidden sm:inline">
                      Chia sẻ:
                    </span>
                    <span className="w-8 h-8 bg-white shadow-2xs flex items-center justify-center text-slate-600 border border-slate-200">
                      <Facebook className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-8 h-8 bg-white shadow-2xs flex items-center justify-center text-slate-600 border border-slate-200">
                      <Linkedin className="w-3.5 h-3.5" />
                    </span>
                    <span className="w-8 h-8 bg-white shadow-2xs flex items-center justify-center text-slate-600 border border-slate-200">
                      <Twitter className="w-3.5 h-3.5" />
                    </span>
                    <span className="px-2 py-1.5 bg-blue-600 text-white text-[9px] font-black uppercase">
                      ZALO
                    </span>
                    <span className="w-8 h-8 bg-white shadow-2xs flex items-center justify-center text-slate-600 border border-slate-200">
                      <Copy className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </section>

              {/* 2-COLUMN LAYOUT (matches NewsDetailView: 8-col Main + 4-col Sidebar) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* MAIN ARTICLE CONTENT */}
                <main className="lg:col-span-8 bg-white border border-slate-200/80 p-5 sm:p-7 lg:p-8 shadow-sm rounded-[10px] space-y-6">
                  {/* Lead Summary */}
                  {article.summary?.trim() && (
                    <p className="text-sm md:text-base text-slate-800 font-medium italic border-l-4 border-orange-500 pl-4 py-2 leading-relaxed bg-white">
                      {article.summary}
                    </p>
                  )}

                  {/* Cover Image Preview */}
                  {coverImg && (
                    <figure className="overflow-hidden rounded-[10px] border border-slate-100 bg-slate-100">
                      <img
                        src={coverImg}
                        alt={article.title || 'Ảnh đại diện'}
                        className="w-full max-h-[440px] object-cover"
                      />
                    </figure>
                  )}

                  {/* Auto TOC (matches NewsArticleMain) */}
                  {tocItems.length > 0 && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                        <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
                          Mục lục bài viết
                        </h3>
                        <button
                          type="button"
                          onClick={() => setIsTocOpen((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-orange-600 py-1 cursor-pointer"
                        >
                          <span>{isTocOpen ? 'Thu gọn' : 'Mở rộng'}</span>
                          <ChevronUp
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isTocOpen ? '' : 'rotate-180'
                            }`}
                          />
                        </button>
                      </div>
                      {isTocOpen && (
                        <nav className="space-y-1.5 pl-3 border-l-2 border-slate-200">
                          {tocItems.map((item, idx) => (
                            <div
                              key={item.id}
                              className="text-left text-sm font-medium py-1 text-slate-700"
                            >
                              {idx + 1}. {item.title}
                            </div>
                          ))}
                        </nav>
                      )}
                    </div>
                  )}

                  {/* Rich HTML Body (exact same classes & normalized legacy image URLs as production) */}
                  {normalizedContent ? (
                    <div className="max-w-none text-slate-700 text-base leading-relaxed space-y-5">
                      <RichTextContent
                        html={normalizedContent}
                        className="ck-content article-rich-content"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-400">
                      Chưa có nội dung chi tiết bài viết.
                    </div>
                  )}

                  {/* Embedded Video */}
                  {article.video?.trim() && (
                    <div
                      className="mt-6 aspect-video overflow-hidden rounded-xl [&_iframe]:h-full [&_iframe]:w-full"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(article.video) }}
                    />
                  )}

                  {/* Attachment */}
                  {article.file_upload?.trim() && (
                    <div className="pt-4 border-t border-slate-100">
                      <a
                        href={normalizeMediaUrl(article.file_upload)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 px-4 py-2.5 text-sm font-bold text-white transition-colors"
                      >
                        <Download className="size-4" />
                        Tải tài liệu đính kèm
                      </a>
                    </div>
                  )}

                  {/* Tags */}
                  {article.tags?.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </main>

                {/* RIGHT SIDEBAR (matches NewsDetailSidebar) */}
                <aside className="lg:col-span-4 space-y-5">
                  {/* Cover Thumbnail Status Card */}
                  <div className="bg-white border border-slate-200/80 rounded-[10px] p-5 shadow-2xs space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 border-l-3 border-orange-600 pl-2.5">
                      Hiển thị thẻ trên Trang chủ / Danh sách
                    </h4>
                    <div className="rounded-xl overflow-hidden bg-slate-100 aspect-[16/10] flex items-center justify-center">
                      {coverImg ? (
                        <img src={coverImg} alt={article.title} className="w-full h-full object-cover" />
                      ) : (
                        <FileText className="w-8 h-8 text-slate-300" />
                      )}
                    </div>
                    <div className="text-xs text-slate-400 font-medium">
                      {resolvedDate} • {resolvedCategory}
                    </div>
                    <p
                      style={{ textWrap: 'wrap' }}
                      className="text-sm font-medium text-slate-900 leading-snug line-clamp-2"
                    >
                      {article.title || 'Chưa có tiêu đề'}
                    </p>
                  </div>

                  {/* Related Products */}
                  {linkedProducts.length > 0 && (
                    <div className="bg-white border border-slate-200/80 rounded-[10px] p-5 shadow-2xs space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 border-l-3 border-orange-600 pl-2.5">
                        Sản phẩm liên quan
                      </h4>
                      <div className="space-y-2.5">
                        {linkedProducts.map((p) => (
                          <div key={p.id} className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                              {p.image ? (
                                <img
                                  src={normalizeMediaUrl(p.image)}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-slate-300" />
                              )}
                            </div>
                            <span className="text-xs font-semibold text-slate-800 line-clamp-2">
                              {p.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Latest / Related News */}
                  {linkedNews.length > 0 && (
                    <div className="bg-white border border-slate-200/80 rounded-[10px] p-5 shadow-2xs space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 border-l-3 border-orange-600 pl-2.5">
                        Tin tức liên quan
                      </h4>
                      <div className="space-y-3 divide-y divide-slate-100">
                        {linkedNews.map((item) => (
                          <div key={item.id} className="pt-2.5 first:pt-0 flex items-start gap-3">
                            <div className="w-16 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                              {item.image ? (
                                <img
                                  src={normalizeMediaUrl(item.image)}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-slate-300" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug">
                                {item.title}
                              </p>
                              <span className="text-[11px] text-slate-400">
                                {displayDate(item.start_time || item.created_time)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Consultation CTA Box */}
                  <div className="rounded-[10px] bg-slate-900 text-white p-5 space-y-3">
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-400">
                      <PhoneCall className="w-3.5 h-3.5" />
                      Tư vấn giải pháp CIC
                    </div>
                    <p className="text-sm font-bold leading-snug">
                      Cần tư vấn chuyên sâu về giải pháp trong bài viết?
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Đội ngũ kỹ sư CIC sẵn sàng hỗ trợ demo và báo giá phù hợp cho doanh nghiệp của bạn.
                    </p>
                    <div className="inline-flex w-full items-center justify-center rounded-lg bg-orange-600 py-2.5 text-xs font-bold uppercase tracking-wider text-white">
                      Đăng ký tư vấn ngay
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>

          <PublicSitePreviewFooter />
        </ResponsiveWebsitePreviewFrame>
      </div>
    </div>
  );
};
