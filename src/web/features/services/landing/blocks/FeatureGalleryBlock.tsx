'use client';

import type {
  FeatureGalleryBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { LinkedImageFrame } from '@/shared/components/media/LinkedImageFrame';
import { typeBodyLead, typeH2, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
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
  const isStackedGallery = images.length >= 3 || block.layout === 'columns';
  const isLeft = block.layout === 'split_left';
  const isContain = block.imageFit === 'contain';
  const bullets = block.bullets ?? [];
  const metrics = block.metrics ?? [];

  const renderFigure = (
    img: FeatureGalleryBlock['images'][number],
    idx: number,
    aspectClass: string,
    wrapperClass = '',
  ) => (
    <figure key={idx} className={`flex flex-col ${wrapperClass}`}>
      <LinkedImageFrame
        alt={img.caption || block.title}
        href={img.href}
        onZoom={() => onOpenLightbox?.({ url: img.url, caption: img.caption })}
        className={`rounded-[8px] border ${
          isDark ? 'border-white/15 bg-white' : 'border-slate-200/90 bg-white'
        }`}
        badgePosition="bottom-right"
        badgeVariant="dark"
      >
        <img
          src={img.url}
          alt={img.caption || block.title}
          referrerPolicy="no-referrer"
          className={`w-full ${aspectClass} transition-transform duration-300 group-hover:scale-[1.02] ${
            isContain ? 'object-contain bg-white p-2' : 'object-cover'
          }`}
        />
      </LinkedImageFrame>
      {(img.caption || (img.sourceLabel && img.sourceUrl)) && (
        <figcaption
          className={`mt-2 px-2 text-center text-[13px] italic leading-snug ${
            isDark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {img.caption && <span>{img.caption}</span>}
          {img.sourceLabel && img.sourceUrl && (
            <>
              {img.caption ? ' ' : null}
              <a
                href={img.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`not-italic underline underline-offset-2 font-semibold ${isDark ? p.darkAccentText : p.accentText}`}
              >
                {img.sourceLabel}
              </a>
            </>
          )}
        </figcaption>
      )}
    </figure>
  );

  // Clean editorial bullets — zero boxy white cards inside soft sections!
  const textCol = (
    <div className="min-w-0">
      {block.lead && (
        <p className={`${typeBodyLead} mb-5 ${isStackedGallery ? 'max-w-[78ch]' : ''} ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          {block.lead}
        </p>
      )}
      {block.bodyHtml && (
        <div
          className={`text-base leading-[1.75] ${
            isStackedGallery ? 'md:columns-2 md:gap-12 [&_p]:mb-4 [&_p]:break-inside-avoid' : 'max-w-[68ch]'
          } ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
        >
          <RichTextContent html={block.bodyHtml} tone={isDark ? 'inverse' : 'default'} />
        </div>
      )}
      {bullets.length > 0 && (
        <ul
          className={
            isStackedGallery && bullets.length >= 2
              ? 'mt-7 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6'
              : 'mt-6 space-y-4'
          }
        >
          {bullets.map((item, idx) => (
            <li
              key={idx}
              className={
                isStackedGallery && bullets.length >= 2
                  ? `border-l-2 pl-5 py-0.5 ${
                      isDark ? p.darkBorderLeft : p.accentBorderLeft
                    }`
                  : `relative pl-6 pb-4 border-b last:border-b-0 ${isDark ? 'border-white/15' : 'border-slate-200'}`
              }
            >
              {!(isStackedGallery && bullets.length >= 2) && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-2.5 w-2 h-2 rounded-full ${isDark ? p.darkBulletDot : p.bulletDot}`}
                />
              )}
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
          images.length === 2
            ? 'aspect-[4/3]'
            : isContain
            ? 'aspect-[4/3] max-h-[420px]'
            : 'aspect-[16/10] sm:h-[300px]',
        ),
      )}
    </div>
  ) : null;

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 overflow-x-clip ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className={`mb-9 pb-6 border-b ${isDark ? 'border-white/15' : 'border-slate-200'}`}>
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
        </Reveal>

        {/* Optional Horizontal Metric Strip (Wind `.requirements`: 12 tháng | LiDAR / SoDAR | 3D) */}
        {metrics.length > 0 && (
          <div
            className={`grid grid-cols-1 sm:grid-cols-3 gap-6 pb-8 mb-9 border-b ${
              isDark ? 'border-white/15' : 'border-slate-200'
            }`}
          >
            {metrics.map((m, idx) => (
              <RevealItem
                key={idx}
                index={idx}
                columns={3}
                step={0.08}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className={`border-l-2 pl-5 ${isDark ? p.darkBorderLeft : p.accentBorderLeft}`}
              >
                <strong className={`block text-3xl sm:text-[32px] font-bold tracking-[-0.03em] leading-tight ${isDark ? p.heroAccentText : p.accentText}`}>
                  {m.value}
                </strong>
                <span className={`block mt-1.5 text-[13px] leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {m.label}
                </span>
              </RevealItem>
            ))}
          </div>
        )}

        {isStackedGallery ? (
          <div className="space-y-9">
            <Reveal variant="up" distance="sm">{textCol}</Reveal>
            {hasImages && (
              <div className={stackedGridClass}>
                {images.map((img, idx) => (
                  <RevealItem
                    key={idx}
                    index={idx}
                    columns={images.length === 4 ? 4 : 3}
                    step={0.07}
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className={getStackedFigureSpan(idx)}
                  >
                    {renderFigure(img, idx, isContain ? 'aspect-[4/3]' : 'aspect-[16/10]')}
                  </RevealItem>
                ))}
              </div>
            )}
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
                <Reveal variant="left" distance="sm" delay={0.08} className="min-w-0">{splitGalleryCol}</Reveal>
                <Reveal variant="right" distance="sm" className="min-w-0">{textCol}</Reveal>
              </>
            ) : (
              <>
                <Reveal variant="left" distance="sm" className="min-w-0">{textCol}</Reveal>
                <Reveal variant="right" distance="sm" delay={0.08} className="min-w-0">{splitGalleryCol}</Reveal>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
