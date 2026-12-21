'use client';

import React from 'react';
import type { ProjectHeroConfig } from '@/features/projects/domain/projectLayoutContract';

interface ProjectHeroSectionProps {
  hero: ProjectHeroConfig;
  fallbackTitle: string;
  fallbackTagline?: string | null;
  fallbackEyebrow?: string | null;
  fallbackImage?: string | null;
  disableAnchorNavigation?: boolean;
}

const IMAGE_POSITION_CLASSES: Record<ProjectHeroConfig['imagePosition'], string> = {
  center: 'object-center',
  top: 'object-top',
  'center-40': 'object-[center_40%]',
};

export function ProjectHeroSection({
  hero,
  fallbackTitle,
  fallbackTagline,
  fallbackEyebrow,
  fallbackImage,
  disableAnchorNavigation = false,
}: ProjectHeroSectionProps) {
  const eyebrow = (hero.eyebrow || fallbackEyebrow || '').trim();
  const title = (hero.title || fallbackTitle || '').trim();
  const tagline = (hero.tagline || fallbackTagline || '').trim();
  const image = (hero.image || fallbackImage || '').trim();
  const posClass = IMAGE_POSITION_CLASSES[hero.imagePosition ?? 'center'] ?? 'object-center';
  const ctaLabel = hero.ctaLabel?.trim();
  const ctaHref = hero.ctaHref?.trim();

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (disableAnchorNavigation) {
      e.preventDefault();
      return;
    }
    if (ctaHref && ctaHref.startsWith('#')) {
      const target = document.getElementById(ctaHref.slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <section className="relative isolate flex items-center min-h-[440px] sm:min-h-[480px] text-white bg-slate-950 overflow-hidden">
      {image ? (
        <img
          src={image}
          alt={hero.imageAlt || title}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover ${posClass} -z-20`}
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#081528] via-[#081528]/85 to-[#081528]/30"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        {eyebrow ? (
          <span className="text-xs font-extrabold uppercase tracking-widest text-orange-300 block mb-3">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-4xl mb-4">
          {title}
        </h1>
        {tagline ? (
          <p className="text-slate-200 max-w-2xl text-sm sm:text-base leading-relaxed">
            &ldquo;{tagline.replace(/^["“”]+|["“”]+$/g, '')}&rdquo;
          </p>
        ) : null}
        {ctaLabel && ctaHref ? (
          <a
            href={ctaHref}
            onClick={handleCtaClick}
            className="inline-block mt-6 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-lg transition-colors shadow-sm"
          >
            {ctaLabel}
          </a>
        ) : null}
      </div>
    </section>
  );
}
