'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { resolveSafeImageLink } from '@/shared/lib/imageLink';

interface LinkedImageFrameProps {
  children: React.ReactNode;
  alt: string;
  href?: string | null;
  onZoom?: () => void;
  zoomLabel?: string;
  openLinkLabel?: string;
  className?: string;
  badgePosition?: 'top-right' | 'bottom-right';
  badgeVariant?: 'light' | 'dark';
}

/**
 * Composable image frame for Services & Projects (Option 1 UX):
 * - When `href` is valid: clicking the media navigates to the link (internal `<Link>`
 *   or external `<a target="_blank" rel="noopener noreferrer">`), while a sibling corner
 *   button still opens the Lightbox (valid semantic HTML, no nested button in anchor).
 * - When `href` is empty/unsafe: clicking the media opens the Lightbox directly.
 */
export function LinkedImageFrame({
  children,
  alt,
  href,
  onZoom,
  zoomLabel = 'Phóng to',
  openLinkLabel = 'Mở liên kết',
  className = '',
  badgePosition = 'bottom-right',
  badgeVariant = 'dark',
}: LinkedImageFrameProps) {
  const link = resolveSafeImageLink(href);
  const posClass = badgePosition === 'top-right' ? 'right-2.5 top-2.5' : 'right-2.5 bottom-2.5';
  const linkPosClass = badgePosition === 'top-right' ? 'left-2.5 top-2.5' : 'left-2.5 bottom-2.5';
  const badgeToneClass =
    badgeVariant === 'light'
      ? 'bg-white/90 text-slate-800 shadow-xs hover:bg-white'
      : 'bg-slate-900/80 text-white hover:bg-orange-600';

  if (!link) {
    return (
      <button
        type="button"
        onClick={onZoom}
        className={`group relative block w-full overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${className}`}
      >
        {children}
        {onZoom ? (
          <span
            className={`absolute ${posClass} inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-semibold opacity-0 transition-opacity group-hover:opacity-100 ${badgeToneClass}`}
          >
            <Maximize2 size={11} />
            <span>{zoomLabel}</span>
          </span>
        ) : null}
      </button>
    );
  }

  const anchorClassName = `group relative block w-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${className}`;
  const mediaContent = (
    <>
      {children}
      <span
        aria-hidden="true"
        className={`absolute ${linkPosClass} inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-semibold opacity-90 transition-opacity group-hover:opacity-100 ${badgeToneClass}`}
      >
        <ArrowUpRight size={12} />
        <span>{openLinkLabel}</span>
      </span>
    </>
  );

  return (
    <div className="relative w-full">
      {link.isExternal ? (
        <a
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={alt || openLinkLabel}
          className={anchorClassName}
        >
          {mediaContent}
        </a>
      ) : (
        <Link href={link.href} aria-label={alt || openLinkLabel} className={anchorClassName}>
          {mediaContent}
        </Link>
      )}
      {onZoom ? (
        <button
          type="button"
          onClick={onZoom}
          aria-label={zoomLabel}
          title={zoomLabel}
          className={`absolute ${posClass} z-10 inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${badgeToneClass}`}
        >
          <Maximize2 size={11} />
          <span className="hidden sm:inline">{zoomLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
