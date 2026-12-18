'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { HomeHeroSlideModel } from '@shared/page-content/models';
import { CIC_EASE } from '@shared/motion';

export interface HomeHeroBackgroundProps {
  slides: HomeHeroSlideModel[];
  activeSlideIndex: number;
  previousSlideIndex: number | null;
  hasTransitioned: boolean;
  editMode: boolean;
  fallbackSlide?: HomeHeroSlideModel;
}

const PRELOAD_DELAY_MS = 350;

/**
 * Renders the Hero background layer with zero-dip crossfade across preloaded slides
 * on the public site, while keeping a single active media node in CMS Page Builder mode.
 */
export const HomeHeroBackground: React.FC<HomeHeroBackgroundProps> = ({
  slides,
  activeSlideIndex,
  previousSlideIndex,
  hasTransitioned,
  editMode,
  fallbackSlide,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [preloadAll, setPreloadAll] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState<Record<number, boolean>>({});
  const imgRefs = useRef<Record<number, HTMLImageElement | null>>({});
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const markLoaded = useCallback((index: number, imgEl: HTMLImageElement | null) => {
    if (!imgEl) return;

    const finalize = () => {
      if (!isMountedRef.current) return;
      setLoadedSlides((prev) => (prev[index] ? prev : { ...prev, [index]: true }));
    };

    if (typeof imgEl.decode === 'function') {
      void imgEl.decode().catch(() => undefined).finally(finalize);
      return;
    }

    finalize();
  }, []);

  useEffect(() => {
    if (editMode) return undefined;

    if (activeSlideIndex !== 0) {
      setPreloadAll(true);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setPreloadAll(true);
    }, PRELOAD_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [editMode, activeSlideIndex]);

  useEffect(() => {
    if (editMode) return;

    slides.forEach((_, index) => {
      const el = imgRefs.current[index];
      if (el && el.complete && el.naturalWidth > 0 && !loadedSlides[index]) {
        markLoaded(index, el);
      }
    });
  }, [editMode, preloadAll, slides, loadedSlides, markLoaded]);

  if (editMode) {
    const activeSlide = slides[activeSlideIndex] ?? fallbackSlide ?? slides[0];

    return (
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {activeSlide?.img ? (
          <img
            src={activeSlide.img}
            alt=""
            aria-hidden="true"
            data-page-builder-media-path={JSON.stringify(['slides', activeSlideIndex, 'backgroundImageId'])}
            data-page-builder-media-id={activeSlide.img}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/55 via-slate-950/25 via-40% to-transparent" />
        <div className="absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-slate-950/50 via-slate-950/20 to-transparent" />
      </div>
    );
  }

  const effectiveSlides = slides.length > 0 ? slides : fallbackSlide ? [fallbackSlide] : [];
  const activeSlide = effectiveSlides[activeSlideIndex];
  const isActiveSlideReady =
    activeSlideIndex === 0 || Boolean(loadedSlides[activeSlideIndex]) || !activeSlide?.img;

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {effectiveSlides.map((slide, index) => {
        if (!slide.img) return null;
        if (!preloadAll && index !== 0 && index !== activeSlideIndex) return null;

        const isActive = index === activeSlideIndex;
        const isPrevious =
          previousSlideIndex !== null && index === previousSlideIndex && !isActive;

        const animateTarget = isActive
          ? {
              opacity: isActiveSlideReady ? 1 : 0,
              scale: isActiveSlideReady || prefersReducedMotion ? 1 : 1.035,
            }
          : isPrevious
            ? !isActiveSlideReady
              ? { opacity: 1, scale: 1 }
              : { opacity: 0, scale: prefersReducedMotion ? 1 : 1.035 }
            : { opacity: 0, scale: prefersReducedMotion ? 1 : 1.035 };

        const transition =
          !hasTransitioned && isActive
            ? { duration: 0 }
            : isActive
              ? prefersReducedMotion
                ? {
                    opacity: { duration: 0.3, ease: 'easeOut' as const },
                    scale: { duration: 0 },
                  }
                : {
                    opacity: { duration: 0.85, ease: CIC_EASE },
                    scale: { duration: 1.15, ease: CIC_EASE },
                  }
              : isPrevious && isActiveSlideReady
                ? prefersReducedMotion
                  ? {
                      opacity: { duration: 0.25, delay: 0.25, ease: 'easeOut' as const },
                      scale: { duration: 0 },
                    }
                  : {
                      opacity: { duration: 0.3, delay: 0.65, ease: 'easeOut' as const },
                      scale: { duration: 0.01, delay: 0.96 },
                    }
                : isPrevious && !isActiveSlideReady
                  ? { duration: 0.15 }
                  : { duration: 0.2 };

        return (
          <motion.div
            key={`${index}-${slide.img}`}
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{
              zIndex: isActive ? 2 : isPrevious ? 1 : 0,
              willChange: isActive || isPrevious ? 'opacity, transform' : 'auto',
            }}
            initial={
              index === 0 && !hasTransitioned
                ? false
                : { opacity: 0, scale: prefersReducedMotion ? 1 : 1.035 }
            }
            animate={animateTarget}
            transition={transition}
          >
            <img
              ref={(el) => {
                imgRefs.current[index] = el;
              }}
              src={slide.img}
              alt=""
              aria-hidden="true"
              fetchPriority={index === 0 ? 'high' : 'low'}
              loading="eager"
              decoding={index === 0 ? 'sync' : 'async'}
              onLoad={(e) => {
                markLoaded(index, e.currentTarget);
                if (index === 0) {
                  setPreloadAll(true);
                }
              }}
              onError={() => {
                setLoadedSlides((prev) => (prev[index] ? prev : { ...prev, [index]: true }));
              }}
              className="w-full h-full object-cover select-none"
            />
          </motion.div>
        );
      })}
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/55 via-slate-950/25 via-40% to-transparent" />
      <div className="absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-slate-950/50 via-slate-950/20 to-transparent" />
    </div>
  );
};
