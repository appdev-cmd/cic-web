import React from 'react';
import type { HomePartnerItemModel } from '@shared/page-content/models';
import type { IndexedHomePartnerItem } from '@shared/page-content/homePartnersDefaults';

interface HomePartnerMarqueeRowProps {
  label: string;
  items: ReadonlyArray<IndexedHomePartnerItem<HomePartnerItemModel>>;
  direction: 'left' | 'right';
  motionEnabled: boolean;
}

interface PartnerLogoTileProps {
  item: HomePartnerItemModel;
  originalIndex: number;
}

const PartnerLogoTile: React.FC<PartnerLogoTileProps> = ({ item, originalIndex }) => {
  const logoSrc = (item.logo || item.imageId || '').trim();
  const mediaPath = JSON.stringify(['items', originalIndex, 'logo']);

  return (
    <div
      data-page-builder-media-path={mediaPath}
      data-page-builder-media-id={logoSrc}
      title={item.name}
      className="group/tile flex h-[72px] w-[156px] flex-shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)] sm:h-[82px] sm:w-[180px]"
    >
      {logoSrc ? (
        <img
          data-page-builder-media-path={mediaPath}
          data-page-builder-media-id={logoSrc}
          src={logoSrc}
          alt={item.name}
          loading="lazy"
          decoding="async"
          className="pointer-events-none h-auto max-h-10 w-auto max-w-[124px] object-contain transition-transform duration-300 group-hover/tile:scale-105 sm:max-h-12 sm:max-w-[144px]"
        />
      ) : (
        <span className="whitespace-normal text-center text-xs font-bold text-slate-700 sm:text-sm">
          {item.name}
        </span>
      )}
    </div>
  );
};

export const HomePartnerMarqueeRow: React.FC<HomePartnerMarqueeRowProps> = ({
  label,
  items,
  direction,
  motionEnabled,
}) => {
  if (items.length === 0) return null;

  const animationClassName =
    direction === 'left' ? 'animate-partner-marquee-left' : 'animate-partner-marquee-right';

  return (
    <div
      data-partner-row={direction === 'left' ? 'partners' : 'clients'}
      aria-label={label}
    >
      {motionEnabled ? (
        <div className="partner-marquee-row relative overflow-hidden py-1.5">
          {/* Seamless edge fade masks matching white section background */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-white via-white/85 to-transparent sm:w-24 md:w-32"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-white via-white/85 to-transparent sm:w-24 md:w-32"
            aria-hidden="true"
          />

          <div
            className={`partner-marquee-track gap-3.5 pr-3.5 sm:gap-4 sm:pr-4 ${animationClassName}`}
          >
            {items.map((entry) => (
              <PartnerLogoTile
                key={`a-${entry.originalIndex}-${entry.item.id || entry.item.name}`}
                item={entry.item}
                originalIndex={entry.originalIndex}
              />
            ))}
            {items.map((entry) => (
              <PartnerLogoTile
                key={`b-${entry.originalIndex}-${entry.item.id || entry.item.name}`}
                item={entry.item}
                originalIndex={entry.originalIndex}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-6 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((entry) => {
            const logoSrc = (entry.item.logo || entry.item.imageId || '').trim();
            const mediaPath = JSON.stringify(['items', entry.originalIndex, 'logo']);
            return (
              <div
                key={`static-${entry.originalIndex}-${entry.item.id || entry.item.name}`}
                data-page-builder-media-path={mediaPath}
                data-page-builder-media-id={logoSrc}
                title={entry.item.name}
                className="flex h-[72px] items-center justify-center rounded-xl border border-slate-200/80 bg-white px-4 py-3 sm:h-[82px]"
              >
                {logoSrc ? (
                  <img
                    data-page-builder-media-path={mediaPath}
                    data-page-builder-media-id={logoSrc}
                    src={logoSrc}
                    alt={entry.item.name}
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none h-auto max-h-10 w-auto max-w-full object-contain sm:max-h-12"
                  />
                ) : (
                  <span className="whitespace-normal text-center text-xs font-bold text-slate-700">
                    {entry.item.name}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
