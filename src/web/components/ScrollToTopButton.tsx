'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import type { Locale } from '@/shared/i18n';

interface ScrollToTopButtonProps {
  hidden?: boolean;
  locale?: Locale;
  threshold?: number;
}

/**
 * Shared floating button across public pages to smoothly scroll back to top.
 * Designed to sit cleanly above the primary contact FAB without competing for focus.
 */
export function ScrollToTopButton({
  hidden = false,
  locale = 'vi',
  threshold = 360,
}: ScrollToTopButtonProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;

    const updateVisibility = () => {
      rafId = null;
      const shouldShow = window.scrollY > threshold;
      setVisible((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [threshold]);

  const handleScrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const label = locale === 'en' ? 'Back to top' : 'Lên đầu trang';

  return (
    <AnimatePresence>
      {visible && !hidden && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.9 }}
          transition={{ duration: 0.18 }}
          className="relative group flex items-center"
        >
          <button
            type="button"
            onClick={handleScrollToTop}
            aria-label={label}
            data-scroll-to-top="true"
            className="w-11 h-11 sm:w-12 sm:h-12 mr-1 rounded-full bg-white/95 border border-slate-200/90 text-slate-700 hover:border-orange-500 hover:text-orange-600 shadow-lg backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <ArrowUp className="w-5 h-5" />
          </button>

          <span className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 bg-white/95 backdrop-blur-md text-slate-800 text-xs font-semibold rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap border border-slate-200/80">
            {label}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
