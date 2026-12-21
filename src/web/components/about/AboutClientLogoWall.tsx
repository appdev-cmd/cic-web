'use client';

import React from 'react';
import type { AboutClientLogoItem } from '@/shared/page-content/aboutClientsDefaults';

const CURATED_LOGO_COUNT = 48;

export interface AboutClientLogoWallProps {
  logos: readonly AboutClientLogoItem[];
  motionEnabled: boolean;
  editMode?: boolean;
}

/**
 * Frameless 48-logo curated client grid (8x6 desktop, 6x8 tablet, 4x12 sm, 3x16 mobile).
 * Divisible by 3, 4, 6, and 8 for zero orphan tiles at every viewport, with no expand gate.
 */
export const AboutClientLogoWall: React.FC<AboutClientLogoWallProps> = ({
  logos,
  motionEnabled,
  editMode = false,
}) => {
  const displayedLogos = logos.slice(0, CURATED_LOGO_COUNT);

  return (
    <div
      data-page-collection="clients"
      className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
    >
      {displayedLogos.map((item, index) => (
        <div
          key={item.id || `client-${index}`}
          title={item.name}
          data-client-logo-card
          data-page-builder-media-path={
            editMode ? JSON.stringify(['clientLogos', index, 'logo']) : undefined
          }
          className={`group flex h-[60px] items-center justify-center rounded-[10px] border border-slate-100/90 bg-white px-2.5 py-2 shadow-[0_4px_14px_-6px_rgba(15,23,42,0.12)] sm:h-[64px] xl:h-[68px] ${
            motionEnabled
              ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.2)]'
              : ''
          }`}
        >
          {item.logo ? (
            <img
              src={item.logo}
              alt={item.name}
              loading="lazy"
              decoding="async"
              className={`max-h-full max-w-full object-contain ${
                motionEnabled ? 'transition-transform duration-200 group-hover:scale-105' : ''
              }`}
            />
          ) : (
            <span className="line-clamp-2 text-center text-[11px] font-bold text-slate-700">
              {item.name}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};
