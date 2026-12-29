'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, X } from 'lucide-react';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import type { Locale } from '@/shared/i18n';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import type { Product } from '@shared/types';
import { resolveServiceFallbackVisualPreset } from '@/features/services/domain/serviceLandingContract';
import { cleanServiceHtml as cleanCmsHtml } from '../cleanServiceHtml';
import type { ServiceDetail } from '../types';
import { ServiceConsultationCard } from './ServiceConsultationCard';
import { ServiceVisualArtwork } from './ServiceVisualArtwork';
import {
  getCleanServiceTitle,
  getServiceExcerpt,
  resolveServiceCategoryKey,
} from './serviceHelpers';

interface ServiceDetailContentProps {
  activeService: ServiceDetail;
  allServices: ServiceDetail[];
  relatedProducts: Product[];
  locale: Locale;
  hotline: string;
  email: string;
  onBackToList: () => void;
  onNavigateHome?: () => void;
  onSelectService: (serviceId: string) => void;
}

export function ServiceDetailContent({
  activeService,
  allServices,
  relatedProducts,
  locale,
  hotline,
  email,
  onBackToList,
  onNavigateHome,
  onSelectService,
}: ServiceDetailContentProps) {
  const isEn = locale === 'en';
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [prefillRequest, setPrefillRequest] = useState<{
    service: string;
    notes: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const images = document.querySelectorAll('.service-cms-content img');
      images.forEach((img) => {
        const htmlImg = img as HTMLImageElement;
        htmlImg.onerror = () => {
          htmlImg.onerror = null;
          htmlImg.style.display = 'none';
        };
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeService.id, relatedProducts.length]);

  const relatedServices = useMemo(() => {
    const currentCategory = resolveServiceCategoryKey(activeService);
    const sameCategory = allServices.filter(
      (s) => s.id !== activeService.id && resolveServiceCategoryKey(s) === currentCategory,
    );
    const otherServices = allServices.filter(
      (s) => s.id !== activeService.id && resolveServiceCategoryKey(s) !== currentCategory,
    );
    return [...sameCategory, ...otherServices].slice(0, 3);
  }, [activeService, allServices]);

  return (
    <div className="min-h-screen bg-slate-50/60 pt-8 pb-20 relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10 space-y-8">
        {/* Back Button & Breadcrumbs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/90 pb-5">
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-800 hover:text-orange-600 hover:border-orange-500 text-xs font-bold uppercase tracking-wider transition-all rounded-[8px] cursor-pointer shadow-2xs"
          >
            <ArrowLeft size={14} /> {isEn ? 'Back to Services Catalog' : 'Trở về danh mục dịch vụ'}
          </button>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <span className="hover:text-orange-600 cursor-pointer" onClick={() => onNavigateHome?.()}>
              {isEn ? 'Home' : 'Trang chủ'}
            </span>
            <ChevronRight size={12} />
            <span className="hover:text-orange-600 cursor-pointer" onClick={onBackToList}>
              {isEn ? 'Services' : 'Dịch vụ'}
            </span>
            <ChevronRight size={12} />
            <span className="text-slate-800 truncate max-w-[200px]">{activeService.title}</span>
          </div>
        </div>

        {/* Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_312px] gap-7">
          {/* Column Left: Main Content */}
          <Reveal
            trigger="mount"
            variant="up"
            distance="sm"
            delay={0.06}
            className="space-y-6 bg-white border border-slate-200/90 p-6 sm:p-8 rounded-[16px] shadow-2xs min-w-0"
          >
            <div className="space-y-3 border-b border-slate-100 pb-5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-snug">
                {activeService.title}
              </h1>
              {activeService.tagline && (
                <p className="text-xs sm:text-sm text-slate-600 font-medium italic leading-relaxed border-l-3 border-orange-500 pl-3 py-0.5 bg-slate-50 rounded-r-md">
                  &ldquo;{activeService.tagline}&rdquo;
                </p>
              )}
            </div>

            {activeService.htmlContent && (
              <RichTextContent
                className="service-cms-content pt-2"
                html={cleanCmsHtml(activeService.htmlContent)}
                workspace={isEn ? 'en' : 'vi'}
              />
            )}
          </Reveal>

          {/* Column Right: Sticky Consultation Form & Related Products */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:self-start space-y-4">
            <Reveal trigger="mount" variant="fade" delay={0.14} className="space-y-4">
              <ServiceConsultationCard
                activeService={activeService}
                isEn={isEn}
                hotline={hotline}
                email={email}
                prefillRequest={prefillRequest}
              />

              {relatedProducts.length > 0 && (
                <div className="bg-white border border-slate-200/90 p-5 rounded-[14px] space-y-3.5 shadow-2xs">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
                    {isEn ? 'RELATED SOFTWARE SOLUTIONS' : 'SẢN PHẨM PHẦN MỀM LIÊN QUAN'}
                  </h4>

                  <div className="divide-y divide-slate-100">
                    {relatedProducts.map((prod) => (
                      <div
                        key={prod.id}
                        onClick={() => setSelectedProductModal(prod)}
                        className="py-2.5 flex gap-3 items-center group cursor-pointer hover:bg-slate-50 transition-colors p-1.5 rounded-[8px]"
                      >
                        <div className="w-12 h-12 shrink-0 bg-slate-100 border border-slate-200 overflow-hidden relative rounded-[6px]">
                          {prod.img?.trim() && (
                            <img
                              src={prod.img.trim()}
                              alt={prod.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              referrerPolicy="no-referrer"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                            {prod.name}
                          </h5>
                          <span className="text-xs text-slate-500 block uppercase font-medium">{prod.brand}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Reveal>
          </div>
        </div>

        {/* Related Services Section */}
        {relatedServices.length > 0 && (
          <div className="pt-14 border-t border-slate-200 mt-14 space-y-8">
            <Reveal variant="up" distance="sm">
              <h3 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                {isEn ? 'Related Services' : 'Dịch Vụ Liên Quan'}
              </h3>
              <p className="text-sm text-slate-500 font-medium mt-0.5">
                {isEn
                  ? 'Other prominent engineering and digital transformation packages by CIC'
                  : 'Các gói giải pháp và tư vấn chuyển đổi số kỹ thuật nổi bật khác của CIC'}
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {relatedServices.map((relService, idx) => {
                const cleanRelTitle = getCleanServiceTitle(relService.title);

                return (
                  <RevealItem
                    key={relService.id}
                    index={idx}
                    columns={3}
                    step={0.1}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    onClick={() => onSelectService(relService.id)}
                    className="bg-white border border-slate-200/90 hover:border-orange-500 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-[14px] group flex flex-col justify-between cursor-pointer relative overflow-hidden"
                  >
                    <div>
                      {relService.image?.trim() ? (
                        <div className="h-44 w-full overflow-hidden rounded-[10px] relative mb-4 shrink-0 bg-slate-100">
                          <img
                            src={relService.image.trim()}
                            alt={cleanRelTitle}
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="h-44 w-full overflow-hidden rounded-[10px] relative mb-4 shrink-0 bg-[#0b1b36] flex items-center justify-center p-3">
                          <ServiceVisualArtwork
                            preset={resolveServiceFallbackVisualPreset({
                              cardVisualPreset: relService.cardVisualPreset,
                              landingConfig: relService.landingConfig,
                              slug: relService.slug,
                            })}
                            alt={cleanRelTitle}
                            compact
                            isEn={isEn}
                          />
                        </div>
                      )}

                      <div className="space-y-2 mb-4">
                        <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                          {cleanRelTitle}
                        </h4>
                        <p className="text-sm text-slate-600 leading-relaxed font-normal line-clamp-3">
                          {getServiceExcerpt(relService)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 pr-1.5 border-t border-slate-100 flex items-center justify-between text-[13px] font-bold uppercase tracking-wider text-orange-600 group-hover:text-orange-700 transition-colors">
                      <span>{isEn ? 'View Service Details' : 'Xem Chi Tiết Dịch Vụ'}</span>
                      <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-1" />
                    </div>
                  </RevealItem>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 space-y-4 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedProductModal(null)}
              aria-label={isEn ? 'Close' : 'Đóng'}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="h-40 w-full overflow-hidden rounded-[10px] bg-slate-100 relative">
              {selectedProductModal.img?.trim() && (
                <img
                  src={selectedProductModal.img.trim()}
                  alt={selectedProductModal.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">
                {selectedProductModal.brand}
              </span>
              <h3 className="text-lg font-bold text-slate-950">{selectedProductModal.name}</h3>
              <p className="text-[13px] text-slate-600 leading-relaxed line-clamp-3">
                {selectedProductModal.description}
              </p>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetName = selectedProductModal.name;
                  setSelectedProductModal(null);
                  setPrefillRequest({
                    service: targetName,
                    notes: isEn ? `Interested in product: ${targetName}` : `Quan tâm sản phẩm: ${targetName}`,
                    nonce: Date.now(),
                  });
                  document.getElementById('consultation-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold uppercase tracking-wider rounded-[8px] transition-all cursor-pointer"
              >
                {isEn ? 'Request product quotation' : 'Yêu cầu báo giá sản phẩm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
