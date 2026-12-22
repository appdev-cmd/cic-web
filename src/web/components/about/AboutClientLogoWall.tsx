'use client';

import React from 'react';
import type { AboutClientLogoItem } from '@/shared/page-content/aboutClientsDefaults';

const CURATED_LOGO_COUNT = 36;

export interface AboutClientLogoWallProps {
  logos: readonly AboutClientLogoItem[];
  motionEnabled: boolean;
  editMode?: boolean;
}

/**
 * Breathable 36-logo curated client grid (6x6 desktop/tablet, 4x9 sm, 3x12 mobile).
 * Divisible by 3, 4, and 6 for zero orphan tiles at every viewport, with no expand gate.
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
      className="grid w-full grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 xl:gap-3"
    >
      {displayedLogos.map((item, index) => (
        <div
          key={item.id || `client-${index}`}
          title={item.name}
          data-client-logo-card
          data-page-builder-media-path={
            editMode ? JSON.stringify(['clientLogos', index, 'logo']) : undefined
          }
          className={`group flex h-[56px] items-center justify-center rounded-[10px] border border-slate-200/80 bg-white px-2.5 py-2 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] sm:h-[60px] xl:h-[64px] ${
            motionEnabled
              ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.16)]'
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
