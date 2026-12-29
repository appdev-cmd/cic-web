'use client';

import { ChevronRight } from 'lucide-react';
import type {
  ServiceLandingHero as ServiceLandingHeroData,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { typeBodyLead, typeButton, typeH1, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { ServiceVisualArtwork } from '../../components/ServiceVisualArtwork';
import { SERVICE_THEME_PALETTES } from '../themeTokens';

interface ServiceLandingHeroProps {
  hero: ServiceLandingHeroData;
  serviceTitle: string;
  accent: ServiceThemeAccent;
  fallbackImage?: string;
  isEn: boolean;
  onNavigateHome?: () => void;
  onNavigateToList?: () => void;
}

export function ServiceLandingHero({
  hero,
  serviceTitle,
  accent,
  fallbackImage,
  isEn,
  onNavigateHome,
  onNavigateToList,
}: ServiceLandingHeroProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const isMonograph = hero.visualPreset === 'isometric_stack';

  return (
    <section
      className={`relative overflow-hidden text-white ${p.heroBg}`}
      style={{ background: p.heroStyleBg }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
          backgroundSize: isMonograph ? '64px 64px' : '52px 52px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 pt-5 ${
            hero.docRef?.trim() ? 'pb-4 border-b border-slate-400/15' : ''
          }`}
        >
          <nav
            aria-label={isEn ? 'Breadcrumb' : 'Điều hướng'}
            className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-300"
          >
            <button
              type="button"
              onClick={() => onNavigateHome?.()}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isEn ? 'Home' : 'Trang chủ'}
            </button>
            <ChevronRight size={13} className="text-slate-500 shrink-0" />
            <button
              type="button"
              onClick={() => onNavigateToList?.()}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isEn ? 'Services' : 'Dịch vụ'}
            </button>
            <ChevronRight size={13} className="text-slate-500 shrink-0" />
            <span className="text-white truncate max-w-[260px]">{serviceTitle}</span>
          </nav>

          {hero.docRef?.trim() && (
            <div className="text-[11px] uppercase tracking-[0.08em] text-slate-400 tabular-nums">
              {hero.docRef}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] gap-10 lg:gap-12 items-center py-10 md:py-14 lg:py-16">
          <Reveal trigger="mount" variant="left" distance="md" duration={MOTION_DURATION.base} className="min-w-0">
            {hero.eyebrow && (
              <span className={`block ${typeLabel} ${p.heroEyebrow} mb-4`}>
                {hero.eyebrow}
              </span>
            )}
            <h1 className={`${typeH1} !normal-case text-white mb-6`}>
              {hero.titleLine1}
              {hero.titleLine2 && (
                <span className={`block mt-1 ${p.heroAccentText}`}>
                  {hero.titleLine2}
                </span>
              )}
            </h1>
            {hero.description && (
              <p className={`${typeBodyLead} text-slate-300 max-w-[600px]`}>
                {hero.description}
              </p>
            )}

            {(hero.primaryCtaLabel || hero.secondaryCtaLabel) && (
              <div className="flex flex-wrap items-center gap-3 mt-7 mb-8">
                {hero.primaryCtaLabel && (
                  <a
                    href={hero.primaryCtaHref || '#lien-he'}
                    className={`inline-flex items-center justify-center px-6 py-3 rounded-[8px] text-white transition-all hover:-translate-y-0.5 shadow-sm ${p.accentBg} ${p.accentBgHover} ${typeButton} !normal-case`}
                  >
                    {hero.primaryCtaLabel}
                  </a>
                )}
                {hero.secondaryCtaLabel && (
                  <a
                    href={hero.secondaryCtaHref || '#dich-vu'}
                    className={`inline-flex items-center justify-center px-6 py-3 rounded-[8px] border border-white/25 bg-white/5 hover:bg-white/10 text-slate-50 transition-all hover:-translate-y-0.5 ${typeButton} !normal-case`}
                  >
                    {hero.secondaryCtaLabel}
                  </a>
                )}
              </div>
            )}

            {hero.tags && hero.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {hero.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-[8px] border border-white/20 text-slate-200 text-[11px] font-bold tracking-wider uppercase leading-none"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {isMonograph && hero.proofItems && hero.proofItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 mt-10 border-t border-slate-400/20">
                {hero.proofItems.slice(0, 3).map((item, idx) => (
                  <RevealItem
                    key={idx}
                    index={idx}
                    columns={3}
                    step={0.08}
                    trigger="mount"
                    variant="up"
                    distance="sm"
                    duration={MOTION_DURATION.card}
                    className="pt-4 pr-4 sm:mr-4 sm:border-r sm:last:border-r-0 sm:last:mr-0 sm:last:pr-0 border-slate-400/20"
                  >
                    <strong className="block text-[1.85rem] font-light tracking-[-0.02em] text-orange-400 leading-[1.08] tabular-nums">
                      {item.value}
                    </strong>
                    <span className="block mt-1.5 text-[12.5px] text-slate-300 leading-[1.4]">
                      {item.label}
                    </span>
                  </RevealItem>
                ))}
              </div>
            )}
          </Reveal>

          <Reveal trigger="mount" variant="right" distance="md" delay={0.1} duration={MOTION_DURATION.base} className="min-w-0">
            <ServiceVisualArtwork
              preset={hero.visualPreset}
              image={hero.visualImage || fallbackImage}
              alt={hero.visualImageAlt || serviceTitle}
              label={hero.visualLabel}
              infoCaption={hero.visualInfoCaption}
              infoTitle={hero.visualInfoTitle}
              miniTags={hero.visualMiniTags}
              isometricHeaderLeft={hero.isometricHeaderLeft}
              isometricHeaderRight={hero.isometricHeaderRight}
              isometricSlabs={hero.isometricSlabs}
              isEn={isEn}
            />
          </Reveal>
        </div>

        {!isMonograph && hero.proofItems && hero.proofItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-white/15 py-6 md:py-7">
            {hero.proofItems.map((item, idx) => (
              <RevealItem
                key={idx}
                index={idx}
                columns={3}
                step={0.08}
                trigger="mount"
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="flex items-center gap-4"
              >
                <strong className={`text-3xl md:text-4xl font-black tracking-[-0.03em] tabular-nums leading-none ${p.heroAccentText}`}>
                  {item.value}
                </strong>
                <span className="text-sm text-slate-200 leading-snug max-w-[210px]">
                  {item.label}
                </span>
              </RevealItem>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
