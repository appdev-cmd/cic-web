'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Users, Bell } from 'lucide-react';
import { typeBadge, typeBodyLead, typeButton, typeHero } from '@shared/components/Typography';
import type { HomeHeroSlideModel } from '@shared/page-content/models';
import { sanitizeHtmlContent, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { useI18n } from '@/shared/i18n';
import { CIC_EASE, CIC_EASE_CINEMATIC, MOTION_DURATION, MOTION_OFFSET } from '@shared/motion';
import { buildLocalizedStaticHref } from '@/web/utils/publicLinks';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';

export function formatHeroHeading(rawTitle?: string): string {
  if (!rawTitle) return '';
  if (/<[a-z][\s\S]*>/i.test(rawTitle)) return sanitizeHtmlContent(rawTitle);

  const trimmed = rawTitle.trim();
  const knownPresets: Record<string, { main: string; highlight: string }> = {
    'Đối tác công nghệ chiến lược': { main: 'Đối tác công nghệ', highlight: 'chiến lược' },
    'Hệ sinh thái giải pháp số': { main: 'Hệ sinh thái', highlight: 'giải pháp số' },
    'Dẫn đầu chuyển đổi số': { main: 'Dẫn đầu', highlight: 'chuyển đổi số' },
    'Phần mềm bản quyền chính hãng': { main: 'Phần mềm bản quyền', highlight: 'chính hãng' },
    'Strategic Technology Partner': { main: 'Strategic Technology', highlight: 'Partner' },
    'Digital Solutions Ecosystem': { main: 'Digital Solutions', highlight: 'Ecosystem' },
    'Leading Digital Transformation': { main: 'Leading', highlight: 'Digital Transformation' },
    'Genuine Licensed Software': { main: 'Genuine', highlight: 'Licensed Software' },
  };

  if (knownPresets[trimmed]) {
    const { main, highlight } = knownPresets[trimmed];
    return `${main} <br /><span class="text-orange-600 whitespace-nowrap">${highlight}</span>`;
  }

  if (trimmed.includes('\n')) {
    const [line1, ...rest] = trimmed.split('\n');
    return `${line1.trim()} <br /><span class="text-orange-600 whitespace-nowrap">${rest.join(' ').trim()}</span>`;
  }

  const words = trimmed.split(/\s+/);
  if (words.length >= 3) {
    const highlightCount = words.length >= 4 ? 2 : 1;
    const main = words.slice(0, words.length - highlightCount).join(' ');
    const highlight = words.slice(words.length - highlightCount).join(' ');
    return `${main} <br /><span class="text-orange-600 whitespace-nowrap">${highlight}</span>`;
  }

  return trimmed;
}

export interface HomeHeroSectionProps {
  heroSlides: HomeHeroSlideModel[];
  marqueeTexts: string[];
  heroBadge: string;
  defaultHeroSlide?: HomeHeroSlideModel;
  previewSlideIndex?: number;
  editMode?: boolean;
  setCurrentView: (view: any) => void;
  setActiveLink: (link: any) => void;
  setAboutSubTab: (tab: any) => void;
}

export const HomeHeroSection: React.FC<HomeHeroSectionProps> = ({
  heroSlides,
  marqueeTexts,
  heroBadge,
  defaultHeroSlide,
  previewSlideIndex,
  editMode = false,
  setCurrentView,
  setActiveLink,
  setAboutSubTab,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [currentSlide, setCurrentSlide] = useState(0);
  const effectiveSlide =
    typeof previewSlideIndex === 'number' ? previewSlideIndex : currentSlide;
  const activeSlideIndex = Math.min(
    Math.max(0, effectiveSlide),
    Math.max(0, heroSlides.length - 1)
  );
  const currentHeroSlide = heroSlides[activeSlideIndex] ?? defaultHeroSlide ?? heroSlides[0];

  const { tickerTrackItems, tickerDurationSec } = useMemo(() => {
    const cleaned = marqueeTexts.map((t) => String(t ?? '').trim()).filter(Boolean);
    if (cleaned.length === 0) {
      return { tickerTrackItems: [] as string[], tickerDurationSec: 28 };
    }

    // Repeat items inside one half-track until >= 180 chars so the 0% -> -50%
    // CSS marquee stays seamless across ultra-wide desktop screens without gaps.
    const singleTrack: string[] = [...cleaned];
    let chars = singleTrack.reduce((sum, text) => sum + text.length + 6, 0);
    let repeats = 0;
    while (chars < 180 && repeats < 6) {
      singleTrack.push(...cleaned);
      chars = singleTrack.reduce((sum, text) => sum + text.length + 6, 0);
      repeats += 1;
    }

    const duration = Math.max(22, Math.min(60, Math.round(chars * 0.16)));
    return { tickerTrackItems: singleTrack, tickerDurationSec: duration };
  }, [marqueeTexts]);

  useEffect(() => {
    if (editMode) return undefined;
    if (heroSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [editMode, heroSlides]);

  useEffect(() => {
    if (typeof previewSlideIndex === 'number' && heroSlides.length > 0) {
      setCurrentSlide(Math.min(Math.max(0, previewSlideIndex), heroSlides.length - 1));
    }
  }, [heroSlides.length, previewSlideIndex]);

  return (
    <section data-page-builder-section-key="home.hero" id={SECTION_ANCHOR_IDS.homeHero} className="relative h-[520px] sm:h-[560px] md:h-[600px] lg:h-[640px] xl:h-[660px] flex items-center overflow-hidden bg-slate-950 z-10 border-b border-orange-500/60 shadow-lg">
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <AnimatePresence mode="wait">
          {currentHeroSlide?.img ? (
            <motion.img 
              key={activeSlideIndex}
              src={currentHeroSlide.img} 
              alt=""
              aria-hidden="true"
              data-page-builder-media-path={JSON.stringify(['slides', activeSlideIndex, 'backgroundImageId'])}
              data-page-builder-media-id={currentHeroSlide.img}
              fetchPriority={activeSlideIndex === 0 ? "high" : "auto"}
              loading={activeSlideIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              initial={editMode || activeSlideIndex === 0 ? false : { opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={editMode ? undefined : { opacity: 0 }}
              transition={{ duration: editMode ? 0 : MOTION_DURATION.cinematic, ease: CIC_EASE_CINEMATIC }}
              className="w-full h-full object-cover animate-none"
            />
          ) : null}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/55 via-slate-950/25 via-40% to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/50 via-slate-950/20 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center relative z-10 w-full mb-4">
        <motion.div
          key={activeSlideIndex}
          initial={editMode ? false : { opacity: 0, x: -MOTION_OFFSET.md }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: editMode ? 0 : MOTION_DURATION.base, ease: CIC_EASE }}
          className="lg:col-span-8 xl:col-span-9"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg mb-5 backdrop-blur-md">
            <span className="flex h-2 w-2 rounded-full bg-orange-600 animate-pulse"></span>
            <span
              data-page-builder-config-path={JSON.stringify(['badge'])}
              className={`${typeBadge} text-white`}
              dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(heroBadge || '') }}
            />
          </div>
          
          <h1 
            data-page-builder-config-path={JSON.stringify(['slides', activeSlideIndex, 'title'])}
            className={`${typeHero} text-white mb-4 drop-shadow-[0_2px_12px_rgba(2,6,23,0.5)] ${editMode ? 'min-h-[1.2em]' : ''}`}
            dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(formatHeroHeading(currentHeroSlide?.title)) }}
          />
          
          <p
            data-page-builder-config-path={JSON.stringify(['slides', activeSlideIndex, 'subtitle'])}
            className={`${typeBodyLead} text-slate-100/95 drop-shadow-[0_1px_8px_rgba(2,6,23,0.55)] mb-8 max-w-xl ${editMode ? 'min-h-[1.5em]' : ''}`}
            dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(currentHeroSlide?.sub || '') }}
          />

          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href={buildLocalizedStaticHref(locale, '/products', '/en/products')}
              data-page-builder-cta-key={JSON.stringify(['slides', activeSlideIndex, 'primaryCtaId'])}
              onClick={(e) => {
                if (editMode) {
                  e.preventDefault();
                  return;
                }
              }}
              className={`px-5 py-2.5 bg-orange-600 text-white rounded-lg ${typeButton} transition-all active:scale-95 shadow-lg shadow-orange-600/20 border-2 border-orange-600 btn-modern-interaction flex items-center justify-center gap-3 cursor-pointer`}
            >
              <span>{isEn ? 'Explore Solutions' : 'Khám phá giải pháp'}</span> <ArrowRight size={20} />
            </Link>
            <Link
              href={buildLocalizedStaticHref(locale, '/gioi-thieu', '/en/about')}
              data-page-builder-cta-key={JSON.stringify(['slides', activeSlideIndex, 'secondaryCtaId'])}
              onClick={(e) => {
                if (editMode) {
                  e.preventDefault();
                  return;
                }
              }}
              className={`px-5 py-2.5 bg-slate-950/30 text-white rounded-lg ${typeButton} transition-all hover:bg-slate-950/45 border-2 border-white/25 backdrop-blur-md flex items-center justify-center gap-3 btn-modern-interaction cursor-pointer`}
            >
              <Users size={20} /> <span>{isEn ? 'About Us' : 'Về chúng tôi'}</span>
            </Link>
          </div>
        </motion.div>
      </div>

      {!editMode && heroSlides.length > 1 && (
        <div className="absolute bottom-16 md:bottom-20 left-1/2 -translate-x-1/2 flex gap-3 z-40">
          {heroSlides.map((_, i) => (
            <button 
              key={i} 
              onClick={() => setCurrentSlide(i)}
              className={`h-2 rounded-[8px] transition-all duration-300 ${i === activeSlideIndex ? 'w-10 bg-orange-600' : 'w-4 bg-white/20 hover:bg-white/40'}`}
              title={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* Headline Ticker */}
      {tickerTrackItems.length > 0 && (
        <div className="absolute bottom-0 left-0 right-0 bg-slate-950/70 border-t border-white/10 backdrop-blur-md z-30 hidden md:block">
          <div className="max-w-7xl mx-auto px-6 h-12 flex items-center gap-4 relative overflow-hidden">
            <div className="flex bg-orange-600 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest shrink-0 gap-2 items-center z-10 shadow-xs">
              <div className="relative flex items-center justify-center shrink-0">
                <Bell size={13} className="animate-[bounce_1.2s_infinite] text-white shrink-0" />
                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-yellow-400"></span>
                </span>
              </div>
              <span>HOT NEWS</span>
            </div>
            <div className="flex-1 overflow-hidden relative h-full flex items-center [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]">
              <div
                className="animate-marquee flex items-center will-change-transform hover:[animation-play-state:paused]"
                style={{
                  animationDuration: `${tickerDurationSec}s`,
                  animationPlayState: editMode ? 'paused' : undefined,
                }}
              >
                {[0, 1].map((copyIdx) => (
                  <div
                    key={copyIdx}
                    aria-hidden={copyIdx === 1 || undefined}
                    className="flex shrink-0 items-center whitespace-nowrap text-sm text-slate-200 font-medium"
                  >
                    {tickerTrackItems.map((text, itemIdx) => (
                      <span key={`${copyIdx}-${itemIdx}`} className="inline-flex items-center">
                        <span>{text}</span>
                        <span className="mx-5 text-orange-400/75" aria-hidden="true">•</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
