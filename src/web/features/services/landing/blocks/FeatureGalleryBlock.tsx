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
  const isLeft = block.layout === 'split_left';

  const textCol = (
    <div className="min-w-0">
      {block.lead && (
        <p className={`${typeBodyLead} mb-5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          {block.lead}
        </p>
      )}
      {block.bodyHtml && (
        <div className={`text-base leading-[1.7] max-w-[68ch] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          <RichTextContent html={block.bodyHtml} />
        </div>
      )}
      {block.bullets && block.bullets.length > 0 && (
        <ul className="mt-6 space-y-4">
          {block.bullets.map((item, idx) => (
            <li
              key={idx}
              className={`relative pl-6 pb-4 border-b last:border-b-0 ${isDark ? 'border-white/15' : 'border-slate-200'}`}
            >
              <span
                aria-hidden="true"
                className={`absolute left-0 top-2.5 w-2 h-2 rounded-full ${isDark ? 'bg-emerald-300' : p.bulletDot}`}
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

  const galleryCol = hasImages ? (
    <div className={`grid gap-4 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
      {images.map((img, idx) => (
        <figure key={idx} className={images.length > 1 && idx === 0 ? 'col-span-2' : ''}>
          <button
            type="button"
            onClick={() => onOpenLightbox?.({ url: img.url, caption: img.caption })}
            className="group relative block w-full overflow-hidden rounded-[10px] border border-slate-200/80 bg-white cursor-pointer"
          >
            <img
              src={img.url}
              alt={img.caption || block.title}
              referrerPolicy="no-referrer"
              className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                idx === 0 ? 'h-[240px] sm:h-[280px]' : 'h-[145px] sm:h-[160px]'
              }`}
            />
            <span className="absolute right-2.5 bottom-2.5 px-2.5 py-1 rounded-[6px] bg-slate-900/80 text-white text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
              Phóng to
            </span>
          </button>
          {(img.caption || (img.sourceLabel && img.sourceUrl)) && (
            <figcaption className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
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
      ))}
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

        <div
          className={
            hasImages
              ? `grid grid-cols-1 gap-10 lg:gap-14 items-start ${
                  isLeft ? 'lg:grid-cols-[1fr_1.25fr]' : 'lg:grid-cols-[1.25fr_1fr]'
                }`
              : ''
          }
        >
          {isLeft ? (
            <>
              {galleryCol}
              {textCol}
            </>
          ) : (
            <>
              {textCol}
              {galleryCol}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
