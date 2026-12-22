import React from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { FEATURED_CONTENT_LIMITS } from '@/cms/modules/featuredContentPolicy';
import { CmsFormFeaturedPinCard } from '@/cms/components/ui/CmsFormFeaturedPinCard';
import { normalizeExternalProductUrl } from '@/shared/lib/productExternalLink';
import { inputClass, labelClass } from './productFormUtils';

export interface ProductSidebarSettingsProps {
  priceOld: string;
  setPriceOld: (val: string) => void;
  landingPage: string;
  setLandingPage: (val: string) => void;
  isHot: boolean;
  setIsHot: (val: boolean) => void;
  ordering: number;
  setOrdering: (val: number) => void;
  featuredCount: number;
  isTouched?: (fieldName: string) => boolean;
  onOpenFeaturedModal?: () => void;
}

export const ProductSidebarSettings: React.FC<ProductSidebarSettingsProps> = ({
  priceOld,
  setPriceOld,
  landingPage,
  setLandingPage,
  isHot,
  setIsHot,
  setOrdering,
  featuredCount,
  isTouched,
  onOpenFeaturedModal,
}) => {
  const validLandingUrl = normalizeExternalProductUrl(landingPage);
  const hasInvalidLandingUrl = Boolean(landingPage.trim()) && !validLandingUrl;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
        <Star className="h-5 w-5 text-orange-600" />
        Thương mại &amp; Ghim nổi bật
      </div>
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className={labelClass}>Giá bán</label>
            {priceOld.trim() !== 'Liên hệ' && (
              <button
                type="button"
                onClick={() => setPriceOld('Liên hệ')}
                className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 hover:underline dark:text-orange-400 cursor-pointer"
              >
                Đặt lại &quot;Liên hệ&quot;
              </button>
            )}
          </div>
          <input
            id="field-price"
            className={`${inputClass} ${
              isTouched?.('price') ? 'border-l-4 border-l-orange-500' : ''
            }`}
            placeholder="VD: Liên hệ (mặc định), 15.000.000 VNĐ, Báo giá theo license..."
            value={priceOld}
            onChange={(e) => setPriceOld(e.target.value)}
          />
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Mặc định là <span className="font-semibold text-slate-700 dark:text-slate-300">Liên hệ</span>. Nếu có mức giá cụ thể, bạn có thể chỉnh sửa tại đây.
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="field-landing-page" className={labelClass}>
              Link trang đích ngoài (Landing Page)
            </label>
            {validLandingUrl && (
              <a
                href={validLandingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-orange-600 hover:text-orange-700 hover:underline dark:text-orange-400"
              >
                Mở thử
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <input
            id="field-landing-page"
            type="url"
            className={`${inputClass} ${
              hasInvalidLandingUrl
                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                : isTouched?.('landing_page')
                  ? 'border-l-4 border-l-orange-500'
                  : ''
            }`}
            placeholder="https://dutoancic.vn/..."
            value={landingPage}
            onChange={(e) => setLandingPage(e.target.value)}
          />
          {hasInvalidLandingUrl ? (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              Vui lòng nhập URL hợp lệ bắt đầu bằng http:// hoặc https://
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Nếu điền, thẻ sản phẩm trên web sẽ mở trang này ở tab mới và truy cập trực tiếp đường dẫn sản phẩm sẽ chuyển hướng 301 tới trang đích.
            </p>
          )}
        </div>

        <CmsFormFeaturedPinCard
          itemNoun="sản phẩm"
          isFeatured={isHot}
          onToggleFeatured={(next) => {
            setIsHot(next);
            setOrdering(next ? 1 : 50);
          }}
          otherFeaturedCount={featuredCount}
          maxSlots={FEATURED_CONTENT_LIMITS.product}
          roleDescription="Các sản phẩm Nổi bật (#1 → #6) luôn được ưu tiên hiển thị đầu tiên trên trang Danh mục Sản phẩm (/products)."
          onOpenFeaturedModal={onOpenFeaturedModal}
        />
      </div>
    </section>
  );
};
