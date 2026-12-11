'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AwardItem {
  name: string;
  img: string;
}

interface AwardsSliderProps {
  awards: readonly AwardItem[] | AwardItem[];
  paused?: boolean;
}

/**
 * Builds a track with cyclic clones on both sides (`left + awards + right`)
 * so sliding past either end always reveals valid items before normalizing.
 */
function buildCircularTrack(
  awards: readonly AwardItem[],
  cloneCount: number,
): AwardItem[] {
  const total = awards.length;
  if (total === 0) return [];
  if (total === 1 || cloneCount <= 0) return [...awards];

  const tailStartOffset = ((total - (cloneCount % total)) % total);
  const leftClones = Array.from(
    { length: cloneCount },
    (_, i) => awards[(tailStartOffset + i) % total],
  );
  const rightClones = Array.from(
    { length: cloneCount },
    (_, i) => awards[i % total],
  );
  return [...leftClones, ...awards, ...rightClones];
}

function normalizeTrackIndex(
  index: number,
  cloneCount: number,
  totalItems: number,
): number {
  if (totalItems <= 1) return 0;
  const offset = (((index - cloneCount) % totalItems) + totalItems) % totalItems;
  return cloneCount + offset;
}

function getTrackTransform(index: number, itemsPerPage: number): string {
  return `translateX(-${index * (100 / itemsPerPage)}%)`;
}

export const AwardsSlider: React.FC<AwardsSliderProps> = ({ awards, paused = false }) => {
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [isHovered, setIsHovered] = useState(false);

  const totalItems = awards.length;
  const canSlide = !paused && totalItems > 1;
  const cloneCount = canSlide ? Math.max(itemsPerPage, totalItems) : 0;

  const [trackIndex, setTrackIndex] = useState(() => cloneCount);
  const trackIndexRef = useRef(trackIndex);
  const prevCloneCountRef = useRef(cloneCount);
  const prevTotalItemsRef = useRef(totalItems);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // Touch swipe refs
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const updateItemsPerPage = useCallback(() => {
    const width = window.innerWidth;
    if (width < 480) {
      setItemsPerPage(1);
    } else if (width < 640) {
      setItemsPerPage(2);
    } else if (width < 768) {
      setItemsPerPage(3);
    } else if (width < 1024) {
      setItemsPerPage(4);
    } else {
      setItemsPerPage(5);
    }
  }, []);

  useEffect(() => {
    updateItemsPerPage();
    window.addEventListener('resize', updateItemsPerPage);
    return () => window.removeEventListener('resize', updateItemsPerPage);
  }, [updateItemsPerPage]);

  const snapTrackSilently = useCallback(
    (nextIndex: number) => {
      const el = trackRef.current;
      if (el) {
        el.style.transition = 'none';
        el.style.transform = getTrackTransform(nextIndex, itemsPerPage);
        void el.getBoundingClientRect();
        el.style.transition = '';
      }
      trackIndexRef.current = nextIndex;
      setTrackIndex(nextIndex);
    },
    [itemsPerPage],
  );

  // Keep logical position intact when responsive breakpoint or awards array changes
  useEffect(() => {
    const prevClone = prevCloneCountRef.current;
    const prevTotal = prevTotalItemsRef.current;
    if (prevClone === cloneCount && prevTotal === totalItems) return;

    const currentLogical =
      prevTotal > 1
        ? (((trackIndexRef.current - prevClone) % prevTotal) + prevTotal) % prevTotal
        : 0;
    const nextIndex = canSlide
      ? cloneCount + (totalItems > 0 ? currentLogical % totalItems : 0)
      : 0;

    prevCloneCountRef.current = cloneCount;
    prevTotalItemsRef.current = totalItems;
    snapTrackSilently(nextIndex);
  }, [cloneCount, totalItems, canSlide, snapTrackSilently]);

  const displayAwards = useMemo(
    () => (canSlide ? buildCircularTrack(awards, cloneCount) : [...awards]),
    [awards, canSlide, cloneCount],
  );

  const stepBy = useCallback(
    (delta: 1 | -1) => {
      if (!canSlide) return;
      const maxIndex = displayAwards.length - itemsPerPage;
      let base = trackIndexRef.current;

      if (base + delta < 0 || base + delta > maxIndex) {
        base = normalizeTrackIndex(base, cloneCount, totalItems);
        const el = trackRef.current;
        if (el) {
          el.style.transition = 'none';
          el.style.transform = getTrackTransform(base, itemsPerPage);
          void el.getBoundingClientRect();
          el.style.transition = '';
        }
      }

      const next = base + delta;
      trackIndexRef.current = next;
      setTrackIndex(next);
    },
    [canSlide, displayAwards.length, itemsPerPage, cloneCount, totalItems],
  );

  const handleNext = useCallback(() => stepBy(1), [stepBy]);
  const handlePrev = useCallback(() => stepBy(-1), [stepBy]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (!canSlide || e.target !== e.currentTarget || e.propertyName !== 'transform') {
      return;
    }
    const cur = trackIndexRef.current;
    if (cur < cloneCount || cur >= cloneCount + totalItems) {
      snapTrackSilently(normalizeTrackIndex(cur, cloneCount, totalItems));
    }
  };

  // Auto-play timer
  useEffect(() => {
    if (isHovered || !canSlide) return;
    const interval = setInterval(() => {
      handleNext();
    }, 3500);
    return () => clearInterval(interval);
  }, [isHovered, handleNext, canSlide]);

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 40) {
      handleNext();
    } else if (distance < -40) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (totalItems === 0) return null;

  const getItemWidthClass = () => {
    switch (itemsPerPage) {
      case 1:
        return 'w-full';
      case 2:
        return 'w-1/2';
      case 3:
        return 'w-1/3';
      case 4:
        return 'w-1/4';
      case 5:
      default:
        return 'w-1/5';
    }
  };

  return (
    <div
      data-page-collection="award"
      className={
        paused
          ? 'relative w-full py-2 select-none'
          : 'relative w-full py-2 px-8 sm:px-12 md:px-16 group/slider select-none'
      }
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Navigation Controls positioned outside card viewport */}
      {canSlide && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Award"
            className="absolute left-0 sm:left-1 md:left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 bg-white/80 backdrop-blur-xs border border-slate-200/80 text-slate-600 rounded-full flex items-center justify-center shadow-sm hover:bg-orange-600 hover:text-white hover:border-orange-600 transition-all duration-300 opacity-60 hover:opacity-100 group-hover/slider:opacity-90 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ChevronLeft size={20} className="sm:hidden" />
            <ChevronLeft size={22} className="hidden sm:block" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Award"
            className="absolute right-0 sm:right-1 md:right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 bg-white/80 backdrop-blur-xs border border-slate-200/80 text-slate-600 rounded-full flex items-center justify-center shadow-md hover:bg-orange-600 hover:text-white hover:border-orange-600 transition-all duration-300 opacity-60 hover:opacity-100 group-hover/slider:opacity-90 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ChevronRight size={20} className="sm:hidden" />
            <ChevronRight size={22} className="hidden sm:block" />
          </button>
        </>
      )}

      {/* Slider Viewport */}
      <div
        className={paused ? 'overflow-visible w-full py-5' : 'overflow-hidden w-full py-5'}
        onTouchStart={canSlide ? handleTouchStart : undefined}
        onTouchMove={canSlide ? handleTouchMove : undefined}
        onTouchEnd={canSlide ? handleTouchEnd : undefined}
      >
        <div
          ref={trackRef}
          onTransitionEnd={handleTransitionEnd}
          className={
            paused
              ? 'flex flex-wrap gap-4 justify-center'
              : canSlide
                ? 'flex transition-transform duration-500 ease-out'
                : 'flex justify-center'
          }
          style={
            canSlide
              ? { transform: getTrackTransform(trackIndex, itemsPerPage) }
              : undefined
          }
        >
          {displayAwards.map((award, i) => (
            <div
              key={`${i}-${award.name}`}
              className={
                paused
                  ? 'w-full sm:w-[calc(50%-1rem)] md:w-[calc(33.333%-1rem)] lg:w-[calc(20%-1rem)] shrink-0'
                  : `${getItemWidthClass()} flex-none px-2 sm:px-3`
              }
            >
              <div className="bg-white p-5 sm:p-6 md:p-7 shadow-sm hover:shadow-xl border border-slate-100 rounded-xl flex flex-col items-center group hover:-translate-y-1.5 hover:border-orange-300 transition-all duration-300 h-full min-h-[260px] sm:min-h-[290px] md:min-h-[310px] justify-between">
                <div className="h-32 sm:h-40 md:h-44 flex items-center justify-center overflow-hidden w-full my-auto p-2">
                  {award.img?.trim() ? (
                    <img
                      src={award.img.trim()}
                      alt={award.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : null}
                </div>
                <h3 className="text-xs md:text-sm font-bold text-slate-800 text-center uppercase tracking-wider group-hover:text-orange-600 transition-colors line-clamp-2 mt-3 sm:mt-4">
                  {award.name}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
