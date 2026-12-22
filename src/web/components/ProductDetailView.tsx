/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { sanitizeHtmlContent } from '@/shared/lib/sanitize';
import { normalizeHtmlMediaSrc } from '@/shared/lib/content';
import { resolveProductPublicLink } from '@/shared/lib/productExternalLink';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { motion, AnimatePresence } from 'motion/react';
import { CIC_EASE, MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  Phone, 
  Download, 
  Check, 
  Tag, 
  Layers,
  FileText, 
  Play, 
  Sparkles, 
  ShieldCheck, 
  Cpu, 
  BookOpen, 
  Headphones, 
  Briefcase, 
  ExternalLink,
  MessageSquare,
  PhoneCall,
  ShoppingCart,
  Image as ImageIcon
} from 'lucide-react';
import { Product } from '@shared/types';
import { useI18n } from '@/shared/i18n';
import { isEquipmentProduct } from '@/shared/lib/productType';
import {
  buildProductDownloadApiUrl,
  canShowProductDownloadAction,
  normalizeProductDownloadUrl,
} from '@/shared/lib/productDownloads';
import { normalizeProductPrice } from '@/shared/lib/productPrice';
import { triggerProductDownload } from '@/web/features/products/downloadUnlockSession';
import type { PublicProductContacts, PublicSalesContact } from '@/features/sales-owners/types';

interface ProductDetailViewProps {
  product: Product;
  products: Product[];
  onBack: () => void;
  onContact: (product: Product) => void;
  onDownload: (product: Product, documentName?: string) => void;
  onBuy: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  contacts?: PublicProductContacts;
  initialDownloadUnlocked?: boolean;
}

const cleanProductHtml = (htmlString: string): string => {
  if (!htmlString) return '';
  return sanitizeHtmlContent(normalizeHtmlMediaSrc(htmlString));
};

function CollapsibleContent({ 
  children, 
  maxHeight = 450 
}: { 
  children: React.ReactNode; 
  maxHeight?: number;
  key?: React.Key;
}) {
  const { t } = useI18n();
  const [isExpanded, setIsExpanded] = useState(false);
  const [shouldShowButton, setShouldShowButton] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const checkHeight = () => {
      if (el.scrollHeight > maxHeight + 30) {
        setShouldShowButton(true);
      } else {
        setShouldShowButton(false);
      }
    };

    checkHeight();

    const resizeObserver = new ResizeObserver(() => {
      checkHeight();
    });

    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
    };
  }, [children, maxHeight]);

  const toggleExpand = () => {
    if (isExpanded && contentRef.current) {
      contentRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="relative">
      <div
        ref={contentRef}
        style={{
          maxHeight: isExpanded ? 'none' : `${maxHeight}px`,
        }}
        className="transition-all duration-300 overflow-hidden relative"
      >
        {children}

        {!isExpanded && shouldShowButton && (
          <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-white via-white/90 to-transparent pointer-events-none" />
        )}
      </div>

      {shouldShowButton && (
        <div className="mt-4 text-center relative z-10">
          <button
            type="button"
            onClick={toggleExpand}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-orange-50 hover:text-orange-600 text-slate-800 text-xs font-bold rounded-lg border border-slate-200 hover:border-orange-300 transition-all shadow-sm cursor-pointer"
          >
            {isExpanded ? (
              <>
                <span>{t.products.collapseContent}</span>
                <ChevronUp size={16} />
              </>
            ) : (
              <>
                <span>{t.products.readMoreContent}</span>
                <ChevronDown size={16} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function ContactGroup({ label, contacts, accent = false }: { label: string; contacts: readonly PublicSalesContact[]; accent?: boolean }) {
  const { t } = useI18n();
  if (contacts.length === 0) return null;
  return <div className="space-y-2.5">
    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600"><span className="h-1.5 w-1.5 bg-orange-600" />{label}</div>
    <div className="space-y-2 border border-slate-200/60 bg-slate-50 p-3 text-xs">
      {contacts.map((contact, index) => <div key={contact.id} className={`flex min-w-0 flex-wrap items-center justify-between gap-2 ${index < contacts.length - 1 ? 'border-b border-slate-200/40 pb-1.5' : ''}`}><span className="min-w-0 break-words font-bold text-slate-700">{contact.name}</span>{contact.phone ? <a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`} className={`font-bold hover:text-orange-700 hover:underline ${accent ? 'text-orange-600' : 'text-slate-900'}`}>{contact.phone}</a> : <span className="font-medium text-slate-400">{t.products.noPhone}</span>}</div>)}
    </div>
  </div>;
}

export function ProductDetailView({ 
  product, 
  products,
  onBack, 
  onContact, 
  onDownload, 
  onBuy,
  onSelectProduct,
  contacts,
  initialDownloadUnlocked = false,
}: ProductDetailViewProps) {
  const { t, locale } = useI18n();
  const isEn = locale === 'en';
  const [activeTab, setActiveTab] = useState<'overview' | 'features' | 'video' | 'documents'>('overview');
  const [currentSlide, setCurrentSlide] = useState(0);
  const thumbsContainerRef = useRef<HTMLDivElement>(null);
  const thumbButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Check if product is Equipment / Hardware & whether Download CTA applies
  const isEquipment = useMemo(() => isEquipmentProduct(product), [product]);
  const showDownloadAction = useMemo(() => canShowProductDownloadAction(product), [product]);
  const validDocuments = useMemo(
    () =>
      (product.documents ?? []).filter(
        (doc) =>
          Boolean(doc?.name?.trim()) &&
          (Boolean(doc?.id?.trim()) || Boolean(normalizeProductDownloadUrl(doc?.url))),
      ),
    [product.documents],
  );
  const downloadUnlocked = initialDownloadUnlocked;

  // Product slideshow images
  const slideImages = useMemo(() => {
    if (product.slides && product.slides.length > 0) {
      const validSlides = product.slides.map((s) => String(s ?? '').trim()).filter(Boolean);
      if (validSlides.length > 0) return validSlides;
    }
    const mainImg = String(product.img ?? '').trim();
    if (mainImg) {
      return [mainImg];
    }
    return [];
  }, [product.slides, product.img]);

  useEffect(() => {
    if (currentSlide >= slideImages.length) {
      setCurrentSlide(0);
    }
  }, [slideImages.length, currentSlide]);

  useEffect(() => {
    const activeThumb = thumbButtonRefs.current[currentSlide];
    const container = thumbsContainerRef.current;
    if (!activeThumb || !container) return;

    const thumbLeft = activeThumb.offsetLeft;
    const thumbRight = thumbLeft + activeThumb.offsetWidth;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;

    if (thumbLeft < viewLeft) {
      container.scrollTo({ left: Math.max(0, thumbLeft - 8), behavior: 'smooth' });
    } else if (thumbRight > viewRight) {
      container.scrollTo({ left: thumbRight - container.clientWidth + 8, behavior: 'smooth' });
    }
  }, [currentSlide]);

  const scrollThumbnails = (direction: 'prev' | 'next') => {
    const container = thumbsContainerRef.current;
    if (!container) return;
    const step = Math.max(220, Math.round(container.clientWidth * 0.75));
    container.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  // Next / Prev slide handlers
  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slideImages.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slideImages.length) % slideImages.length);
  };

  // Filter 3 related products (same field or general)
  const relatedProducts = useMemo(() => {
    const configuredIds = product.relatedProductIds ?? [];
    return products
      .filter((p) => configuredIds.length > 0 ? configuredIds.includes(p.id) : p.id !== product.id && p.field === product.field)
      .sort((a, b) => configuredIds.indexOf(a.id) - configuredIds.indexOf(b.id))
      .slice(0, 3);
  }, [product.id, product.field, product.relatedProductIds, products]);

  return (
    <div className="bg-slate-50 min-h-screen pt-8 pb-24 relative overflow-x-clip">
      {/* Visual background decoration */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-10 w-[600px] h-[600px] bg-orange-600/5 blur-[120px] rounded-none"></div>
        <div className="absolute bottom-1/4 right-10 w-[500px] h-[500px] bg-slate-900/5 blur-[100px] rounded-none"></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        
        {/* Back Button */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition-all hover:border-orange-600 hover:text-orange-600 mb-8 shadow-sm cursor-pointer rounded-lg"
        >
          <ChevronLeft size={16} />
          {t.products.btnBack}
        </button>

        {/* Product Brief Layout (Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start mb-12">
          
          {/* Left Column: Interactive Image Slider */}
          <Reveal trigger="mount" variant="left" distance="md" className="lg:col-span-6 space-y-4">
            {/* Feature Image */}
            <div className="bg-white p-2 border border-slate-200 shadow-xs relative overflow-hidden group aspect-[4/3] rounded-xl">
              
              {/* Slideshow image container */}
              <div className="w-full h-full bg-slate-50 relative overflow-hidden rounded-lg flex items-center justify-center p-3">
                {slideImages.length > 0 && slideImages[currentSlide] ? (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentSlide}
                      src={slideImages[currentSlide]}
                      alt={`${product.name} slide ${currentSlide}`}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </AnimatePresence>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 select-none">
                    <ImageIcon className="w-12 h-12 text-slate-300 stroke-[1.5]" />
                    <span className="text-xs font-medium text-slate-400">
                      {isEn ? 'No product image available' : 'Chưa có hình ảnh sản phẩm'}
                    </span>
                  </div>
                )}

                {/* Left/Right Arrows & Indicator - Only if multiple slides */}
                {slideImages.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevSlide}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-950/70 hover:bg-orange-600 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 rounded-lg cursor-pointer"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      onClick={handleNextSlide}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-950/70 hover:bg-orange-600 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 rounded-lg cursor-pointer"
                    >
                      <ChevronRight size={20} />
                    </button>

                    {/* Indicator Overlay */}
                    <div className="absolute bottom-4 left-4 bg-slate-950/85 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg">
                      Slide {currentSlide + 1} / {slideImages.length}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Thumbnail Navigation - Single-row horizontal slider */}
            {slideImages.length > 1 && (
              <div className="relative flex items-center gap-1.5">
                {slideImages.length > 5 && (
                  <button
                    type="button"
                    onClick={() => scrollThumbnails('prev')}
                    aria-label={isEn ? 'Previous thumbnails' : 'Xem ảnh trước'}
                    className="w-7 h-7 shrink-0 rounded-md border border-slate-200 bg-white text-slate-600 hover:border-orange-500 hover:text-orange-600 flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                )}

                <div
                  ref={thumbsContainerRef}
                  className="flex flex-nowrap gap-2 overflow-x-auto scroll-smooth py-0.5 flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {slideImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      ref={(el) => {
                        thumbButtonRefs.current[idx] = el;
                      }}
                      onClick={() => setCurrentSlide(idx)}
                      className={`shrink-0 w-20 sm:w-[92px] aspect-[4/3] border-2 transition-all p-1 overflow-hidden bg-white rounded-[8px] flex items-center justify-center cursor-pointer ${
                        currentSlide === idx ? 'border-orange-600 ring-2 ring-orange-500/20' : 'border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`thumbnail ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-contain rounded-[4px]" />
                    </button>
                  ))}
                </div>

                {slideImages.length > 5 && (
                  <button
                    type="button"
                    onClick={() => scrollThumbnails('next')}
                    aria-label={isEn ? 'Next thumbnails' : 'Xem ảnh tiếp theo'}
                    className="w-7 h-7 shrink-0 rounded-md border border-slate-200 bg-white text-slate-600 hover:border-orange-500 hover:text-orange-600 flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            )}
          </Reveal>

          {/* Right Column: Key Details */}
          <Reveal trigger="mount" variant="right" distance="md" delay={0.12} className="lg:col-span-6 space-y-6">
            
            {/* Name */}
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#333] uppercase tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Divider */}
            <div className="w-16 h-1.5 bg-orange-600 rounded-[8px]"></div>

            {/* Price */}
            <div className="bg-white border border-slate-200 p-4 inline-flex flex-col gap-1 min-w-[200px] rounded-xl shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {isEquipment ? t.products.priceLabel : t.products.priceLicenseLabel}
              </span>
              <span className="text-2xl font-extrabold text-orange-600 tracking-tight">
                {normalizeProductPrice(product.price, locale)}
              </span>
            </div>

            {/* Intro description */}
            <p className="text-slate-600 text-sm font-medium leading-relaxed text-justify">
              {product.description}
            </p>

            {/* Product tags are the public classification authority. */}
            {product.tags && product.tags.length > 0 && (
              <div className="space-y-2 border-t border-slate-200 pt-4">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">{t.products.classificationInfo}:</span>
                <div className="flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <span key={tag} className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                      <Tag size={12} className="text-orange-600" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* CTA buttons */}
            <div className={`grid grid-cols-1 ${showDownloadAction ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4 pt-4`}>
              <button
                onClick={() => onContact(product)}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold uppercase tracking-wider text-xs transition-all shadow-md shadow-orange-600/15 flex items-center justify-center gap-2 cursor-pointer btn-modern-interaction rounded-lg"
              >
                <MessageSquare size={16} />
                {isEn ? 'Request Consultation' : 'Yêu cầu tư vấn'}
              </button>
              
              {showDownloadAction && (
                <button
                  onClick={() => onDownload(product)}
                  className="w-full py-2.5 bg-slate-900 hover:bg-orange-600 text-white font-bold uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-2 cursor-pointer btn-modern-interaction rounded-lg"
                >
                  <Download size={16} />
                  {isEn ? 'Download Software' : 'Tải phần mềm'}
                </button>
              )}

              <button
                onClick={() => onBuy(product)}
                className="w-full py-2.5 bg-white hover:bg-slate-100 border-2 border-slate-200 hover:border-orange-600 text-slate-950 hover:text-orange-600 font-bold uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-2 cursor-pointer btn-modern-interaction rounded-lg"
              >
                {t.products.btnBuy}
              </button>
            </div>

          </Reveal>
        </div>

        {/* Tab content and Contact Sidebar Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-4">
          
          {/* Left Block: Switchable Tabs (col-span-9) */}
          <Reveal variant="up" distance="sm" className="lg:col-span-9 bg-white border border-slate-200 shadow-sm p-6 md:p-8 space-y-8 rounded-[10px]">
            
            {/* Tabs Header */}
            <div className="flex border-b border-slate-200 overflow-x-auto gap-1">
              {[
                { id: 'overview', label: t.products.overviewTab },
                { id: 'features', label: t.products.featuresTab },
                { id: 'video', label: t.products.videosTab },
                { id: 'documents', label: t.products.documentsTab }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-5 py-3 text-xs font-black uppercase tracking-wider border-b-2 whitespace-nowrap transition-all cursor-pointer rounded-t-[8px] ${
                    activeTab === tab.id
                      ? 'border-orange-600 text-orange-600 font-black bg-orange-600/5'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div>
              {activeTab === 'overview' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                  className="space-y-6 text-slate-600 text-sm leading-relaxed"
                >
                  <CollapsibleContent key={`${product.id}-overview`} maxHeight={450}>
                    {product.overviewHtml ? (
                      <RichTextContent
                        className="ck-content article-rich-content"
                        html={cleanProductHtml(product.overviewHtml)}
                        workspace={isEn ? 'en' : 'vi'}
                      />
                    ) : product.description ? (
                      <p className="text-slate-700 text-justify text-base leading-relaxed">
                        {product.description}
                      </p>
                    ) : (
                      <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-[8px]">
                        <FileText size={32} className="mx-auto text-slate-400 mb-2" />
                        <p className="text-slate-500 text-sm font-medium">
                          {isEn ? 'No overview information available for this product.' : 'Chưa có thông tin tổng quan cho sản phẩm này.'}
                        </p>
                      </div>
                    )}
                  </CollapsibleContent>
                </motion.div>
              )}

              {activeTab === 'features' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                  className="space-y-4"
                >
                  <CollapsibleContent key={`${product.id}-features`} maxHeight={450}>
                    {product.featuresHtml ? (
                      <RichTextContent
                        className="ck-content article-rich-content"
                        html={cleanProductHtml(product.featuresHtml)}
                        workspace={isEn ? 'en' : 'vi'}
                      />
                    ) : (
                      <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-[8px]">
                        <Layers size={32} className="mx-auto text-slate-400 mb-2" />
                        <p className="text-slate-500 text-sm font-medium">
                          {isEn ? 'No feature details available for this product.' : 'Không có thông tin tính năng cho sản phẩm này.'}
                        </p>
                      </div>
                    )}
                  </CollapsibleContent>
                </motion.div>
              )}

              {activeTab === 'video' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                  className="space-y-4 text-center"
                >
                  {product.videoUrl ? (
                    <>
                      <div className="aspect-video w-full rounded-[10px] overflow-hidden bg-slate-900 shadow-md">
                        <iframe
                          src={product.videoUrl}
                          title={`${product.name} Video`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        {isEn
                          ? `Introduction video, tutorial, and applications for ${product.name}`
                          : `Video giới thiệu tính năng thực tế, hướng dẫn cài đặt và ứng dụng của ${product.name}`}
                      </p>
                    </>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-[8px]">
                      <Play size={32} className="mx-auto text-slate-400 mb-2" />
                      <p className="text-slate-500 text-sm font-medium">
                        {isEn ? 'No video available for this product.' : 'Không có video cho sản phẩm này.'}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'documents' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
                  className="space-y-3"
                >
                  {validDocuments.length > 0 ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                          {isEn ? 'Trial installer and user guide documentation:' : 'Liên kết tải bộ cài dùng thử & tài liệu hướng dẫn sử dụng:'}
                        </span>
                        <span className="text-[11px] font-semibold text-orange-600">
                          {downloadUnlocked
                            ? (isEn ? 'Unlocked in this session — click to download' : 'Đã mở khóa trong phiên này — bấm để tải trực tiếp')
                            : (isEn ? 'Fill quick form to unlock download' : 'Vui lòng điền nhanh thông tin để tải bộ cài & tài liệu')}
                        </span>
                      </div>
                      {validDocuments.map((doc, idx) => (
                        <button
                          key={`${doc.id || doc.url || doc.name}-${idx}`}
                          type="button"
                          onClick={() => {
                            if (downloadUnlocked && doc.id) {
                              triggerProductDownload(buildProductDownloadApiUrl(product.id, doc.id), {
                                fileName: doc.name,
                              });
                              return;
                            }
                            if (downloadUnlocked && doc.url) {
                              triggerProductDownload(doc.url, {
                                openInNewTab: /^https?:\/\//i.test(doc.url),
                                fileName: doc.name,
                              });
                              return;
                            }
                            onDownload(product, doc.name);
                          }}
                          className="w-full text-left flex items-center justify-between p-4 bg-slate-50 border border-slate-200 hover:border-orange-600 transition-colors cursor-pointer group rounded-[8px]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs rounded-[8px] shrink-0">
                              FILE
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-orange-600 transition-colors">{doc.name}</h4>
                              {doc.size && <span className="text-[10px] font-sans text-slate-400">{doc.size}</span>}
                            </div>
                          </div>
                          <Download size={16} className="text-orange-600 group-hover:scale-110 transition-transform shrink-0" />
                        </button>
                      ))}
                    </>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-[8px]">
                      <Download size={32} className="mx-auto text-slate-400 mb-2" />
                      <p className="text-slate-500 text-sm font-medium">
                        {isEn ? 'No user manual or attached documentation for this product.' : 'Không có file hướng dẫn hoặc tài liệu đính kèm cho sản phẩm này.'}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

          </Reveal>

          {/* Right Block: Requested Dynamic Contact Sidebar (col-span-3) */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Contact Widget - Cohesive Light Slate Design */}
            <div className="bg-white text-slate-900 border border-slate-200 p-5 relative overflow-hidden shadow-sm rounded-[10px] lg:sticky lg:top-24">
              {/* Subtle visual decoration to match the landing page theme */}
              <div className="absolute right-0 top-0 w-24 h-24 bg-orange-600/5 blur-xl pointer-events-none"></div>
              
              <Reveal variant="fade" delay={0.12} className="space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="w-8 h-8 rounded-[8px] bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <Phone size={16} />
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950">
                    {isEn ? 'ONLINE SUPPORT' : 'HỖ TRỢ TRỰC TUYẾN'}
                  </h3>
                </div>

                <div className="space-y-6 text-sm">
                  <ContactGroup label={isEn ? 'Sales Representative' : 'Đại diện Kinh doanh'} contacts={contacts?.sales.length ? contacts.sales : contacts?.contact ?? []} accent />
                  <ContactGroup label={isEn ? 'Technical Support' : 'Hỗ trợ kỹ thuật'} contacts={contacts?.technical ?? []} />
                  <ContactGroup label={isEn ? 'Northern Sales' : 'Kinh doanh Miền Bắc'} contacts={contacts?.northSales ?? []} />
                  <ContactGroup label={isEn ? 'Southern Sales' : 'Kinh doanh Miền Nam'} contacts={contacts?.southSales ?? []} />
                  {!contacts || Object.values(contacts).every((group) => group.length === 0) ? (
                    <p className="rounded-lg bg-slate-50 p-3 text-xs font-medium text-slate-500">
                      {isEn ? 'Contact information is being updated. Please submit an inquiry for CIC to reach out.' : 'Thông tin đầu mối đang được cập nhật. Vui lòng gửi yêu cầu để CIC liên hệ lại.'}
                    </p>
                  ) : null}
                </div>

                {/* Extra Support Advice */}
                <div className="pt-4 border-t border-slate-100 text-center space-y-2">
                  <p className="text-xs text-slate-400 font-medium leading-relaxed">
                    {isEn
                      ? 'Please contact our hotline directly or submit a request for prompt technical support within 1 business hour.'
                      : 'Quý khách vui lòng liên hệ trực tiếp số hotline hoặc gửi yêu cầu để đại diện kỹ thuật CIC hỗ trợ tức thời trong 1 giờ làm việc.'}
                  </p>
                </div>
              </Reveal>

            </div>

          </div>

        </div>

        {/* Related Products Section (Sản phẩm liên quan) */}
        <div className="pt-16 border-t border-slate-200 mt-16 space-y-8">
          <Reveal variant="up" distance="sm" className="flex justify-between items-center">
            <h3 className="text-xl font-extrabold uppercase tracking-tight text-[#333]">
              {isEn ? 'Related Products' : 'Sản phẩm liên quan'}
            </h3>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
              {isEn ? 'Most Recommended' : 'Được đề xuất nhiều nhất'}
            </span>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {relatedProducts.map((rel, idx) => {
              const relSlug = (rel as Product & { slug?: string }).slug || rel.id;
              const { href: relHref, isExternal: relIsExternal } = resolveProductPublicLink(
                { ...rel, slug: String(relSlug) },
                locale,
              );
              return (
              <RevealItem
                as="article"
                key={rel.id}
                index={idx}
                columns={3}
                step={0.1}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="bg-white border border-slate-200/90 hover:border-orange-500 p-4 sm:p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-[12px] group flex flex-col justify-between cursor-pointer relative overflow-hidden min-h-[285px] sm:min-h-[300px]"
              >
                <div className="space-y-3">
                  {/* Image on Left (Logo size), Title on Right */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 bg-transparent p-0 flex items-center justify-center overflow-hidden rounded-none">
                      {(rel.icon || rel.img)?.trim() ? (
                        <img 
                          src={(rel.icon || rel.img).trim()}
                          alt={rel.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 rounded-none"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg">
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-orange-600 transition-colors line-clamp-2 flex-1">
                      {relIsExternal ? (
                        <a
                          href={relHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="focus:outline-none after:absolute after:inset-0 after:z-0"
                        >
                          {rel.name}
                        </a>
                      ) : (
                        <Link href={relHref} className="focus:outline-none after:absolute after:inset-0 after:z-0">
                          {rel.name}
                        </Link>
                      )}
                    </h3>
                  </div>

                  {/* Price Section */}
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {isEn ? 'Price:' : 'Giá bán:'}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-orange-600 tracking-tight">
                      {normalizeProductPrice(rel.price, locale)}
                    </span>
                  </div>

                  {/* Short Description (Normal) & Action Buttons (On Hover) */}
                  <div className="pt-2.5 border-t border-slate-100 min-h-[66px] flex flex-col justify-center">
                    {/* Default state: Short description */}
                    <p className="text-sm text-slate-600 font-normal leading-relaxed line-clamp-3 group-hover:hidden transition-all duration-200">
                      {rel.description}
                    </p>

                    {/* Hover state: 3 action buttons (1 xám, 1 trắng viền cam, 1 full cam) */}
                    <div className="relative z-10 hidden group-hover:flex items-center gap-1.5 sm:gap-2 transition-all duration-200 animate-in fade-in-50">
                      {/* 1. Xám: Tư vấn */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onContact(rel);
                        }}
                        className="flex-1 py-2 px-1.5 sm:px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-[13px] font-semibold rounded-lg border border-slate-200/90 transition-all duration-200 flex items-center justify-center gap-1.5 text-center active:scale-95 cursor-pointer shadow-2xs"
                        title={isEn ? 'Contact Consultation' : 'Liên hệ tư vấn'}
                      >
                        <PhoneCall size={13.5} className="text-slate-600 shrink-0" />
                        <span className="truncate">{isEn ? 'Consult' : 'Tư vấn'}</span>
                      </button>

                      {/* 2. Trắng viền cam: Tải về */}
                      {canShowProductDownloadAction(rel) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDownload(rel);
                          }}
                          className="flex-1 py-2 px-1.5 sm:px-2 bg-white hover:bg-orange-50 text-orange-600 hover:text-orange-700 text-[13px] font-semibold rounded-lg border border-orange-500/80 hover:border-orange-600 transition-all duration-200 flex items-center justify-center gap-1.5 text-center active:scale-95 cursor-pointer shadow-2xs"
                          title={isEn ? 'Download Installer & Docs' : 'Tải bộ cài & tài liệu'}
                        >
                          <Download size={13.5} className="text-orange-600 shrink-0" />
                          <span className="truncate">{isEn ? 'Download' : 'Tải về'}</span>
                        </button>
                      )}

                      {/* 3. Full cam: Mua ngay */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBuy(rel);
                        }}
                        className="flex-1 py-2 px-1.5 sm:px-2 bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-semibold rounded-lg shadow-xs shadow-orange-600/30 hover:shadow-orange-600/40 transition-all duration-200 flex items-center justify-center gap-1.5 text-center active:scale-95 cursor-pointer"
                        title={isEn ? 'Register License / Product Purchase' : 'Đăng ký mua bản quyền / sản phẩm'}
                      >
                        <ShoppingCart size={13.5} className="text-white shrink-0" />
                        <span className="truncate">{isEn ? 'Buy Now' : 'Mua ngay'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Product Details Action at Bottom */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs sm:text-[13px] font-bold text-orange-600 group-hover:text-orange-700 transition-colors">
                  <span className="font-bold tracking-tight">{isEn ? 'Product Details' : 'Chi tiết sản phẩm'}</span>
                  {relIsExternal ? (
                    <ExternalLink size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  ) : (
                    <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                  )}
                </div>
              </RevealItem>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
