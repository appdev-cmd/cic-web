'use client';

import type {
  FeatureGalleryBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { typeBodyLead, typeH2, typeLabel } from '@/shared/components/Typography';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface FeatureGalleryBlockProps {
  block: FeatureGalleryBlock;
  accent: ServiceThemeAccent;
  onOpenLightbox?: (img: { url: string; caption?: string }) => void;
}

export function FeatureGalleryBlock({
  block,
  accent,
  onOpenLightbox,
}: FeatureGalleryBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';
  const images = block.images ?? [];
  const hasImages = images.length > 0;
  const isStackedGallery = images.length >= 3;
  const isLeft = block.layout === 'split_left';
  const bullets = block.bullets ?? [];

  const renderFigure = (
    img: FeatureGalleryBlock['images'][number],
    idx: number,
    aspectClass: string,
    wrapperClass = '',
  ) => (
    <figure key={idx} className={`flex flex-col ${wrapperClass}`}>
      <button
        type="button"
        onClick={() => onOpenLightbox?.({ url: img.url, caption: img.caption })}
        className="group relative block w-full overflow-hidden rounded-[10px] border border-slate-200/80 bg-white cursor-pointer"
      >
        <img
          src={img.url}
          alt={img.caption || block.title}
          referrerPolicy="no-referrer"
          className={`w-full ${aspectClass} object-cover transition-transform duration-300 group-hover:scale-[1.03]`}
        />
        <span className="absolute right-2.5 bottom-2.5 px-2.5 py-1 rounded-[6px] bg-slate-900/80 text-white text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
          Phóng to
        </span>
      </button>
      {(img.caption || (img.sourceLabel && img.sourceUrl)) && (
        <figcaption className={`mt-2.5 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
          {img.caption && <span>{img.caption} </span>}
          {img.sourceLabel && img.sourceUrl && (
            <a
              href={img.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline underline-offset-2 font-semibold ${isDark ? p.darkAccentText : p.accentText}`}
            >
              {img.sourceLabel}
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );

  const textCol = (
    <div className="min-w-0">
      {block.lead && (
        <p className={`${typeBodyLead} mb-5 ${isStackedGallery ? 'max-w-[78ch]' : ''} ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          {block.lead}
        </p>
      )}
      {block.bodyHtml && (
        <div className={`text-base leading-[1.7] ${isStackedGallery ? 'max-w-[78ch]' : 'max-w-[68ch]'} ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          <RichTextContent html={block.bodyHtml} />
        </div>
      )}
      {bullets.length > 0 && (
        <ul
          className={
            isStackedGallery && bullets.length >= 2
              ? 'mt-6 grid grid-cols-1 md:grid-cols-2 gap-5'
              : 'mt-6 space-y-4'
          }
        >
          {bullets.map((item, idx) => (
            <li
              key={idx}
              className={
                isStackedGallery && bullets.length >= 2
                  ? `relative pl-7 pr-5 py-4 rounded-[10px] border ${
                      isDark
                        ? 'border-white/15 bg-white/5'
                        : 'border-slate-200/80 bg-white'
                    }`
                  : `relative pl-6 pb-4 border-b last:border-b-0 ${isDark ? 'border-white/15' : 'border-slate-200'}`
              }
            >
              <span
                aria-hidden="true"
                className={`absolute ${
                  isStackedGallery && bullets.length >= 2 ? 'left-3.5 top-6' : 'left-0 top-2.5'
                } w-2 h-2 rounded-full ${isDark ? 'bg-emerald-300' : p.bulletDot}`}
              />
              {item.title && (
                <strong className={`block text-[15px] font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {item.title}
                </strong>
              )}
              <span className={`text-[15px] leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                {item.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  // Balanced full-width gallery grid for 3+ images (zero empty column, zero orphan!)
  const stackedGridClass =
    images.length === 4
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
      : images.length === 5
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5';

  const getStackedFigureSpan = (idx: number) => {
    if (images.length === 5) {
      return idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3';
    }
    return '';
  };

  const splitGalleryCol = hasImages ? (
    <div className={images.length === 2 ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-1'}>
      {images.map((img, idx) =>
        renderFigure(
          img,
          idx,
          images.length === 2 ? 'aspect-[4/3]' : 'aspect-[16/10] sm:h-[300px]',
        ),
      )}
    </div>
  ) : null;

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`mb-9 pb-6 border-b ${isDark ? 'border-white/15' : 'border-slate-200'}`}>
          {block.eyebrow && (
            <span className={`block ${typeLabel} mb-3 ${isDark ? p.darkAccentText : p.eyebrow}`}>
              {block.eyebrow}
            </span>
          )}
          {block.title && (
            <h2 className={`${typeH2} !normal-case max-w-[920px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {block.title}
            </h2>
          )}
        </div>

        {isStackedGallery ? (
          <div className="space-y-9">
            {textCol}
            <div className={stackedGridClass}>
              {images.map((img, idx) =>
                renderFigure(img, idx, 'aspect-[16/10]', getStackedFigureSpan(idx)),
              )}
            </div>
          </div>
        ) : (
          <div
            className={
              hasImages
                ? `grid grid-cols-1 gap-10 lg:gap-14 items-center ${
                    isLeft ? 'lg:grid-cols-[1fr_1.2fr]' : 'lg:grid-cols-[1.2fr_1fr]'
                  }`
                : ''
            }
          >
            {isLeft ? (
              <>
                {splitGalleryCol}
                {textCol}
              </>
            ) : (
              <>
                {textCol}
                {splitGalleryCol}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
