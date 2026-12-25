'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import type { HomeHeroTickerItemModel } from '@shared/page-content/models';
import { useI18n } from '@/shared/i18n';
import { sanitizeHref } from '@/shared/lib/sanitize';
import { buildLocalizedStaticHref, buildPublicDetailHref } from '@/web/utils/publicLinks';

interface ResolvedTickerItem {
  key: string;
  title: string;
  resolvedHref: string | null;
}

export interface HomeHeroTickerProps {
  items: readonly HomeHeroTickerItemModel[];
  editMode?: boolean;
}

export const HomeHeroTicker: React.FC<HomeHeroTickerProps> = ({ items, editMode = false }) => {
  const { locale } = useI18n();

  const { trackItems, durationSec } = useMemo(() => {
    const cleaned: ResolvedTickerItem[] = [];
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      const title = String(item?.title ?? '').trim();
      if (!title) continue;

      let resolvedHref: string | null = null;
      const customHref = typeof item.href === 'string' ? item.href.trim() : '';
      if (customHref) {
        resolvedHref = sanitizeHref(customHref, '') || null;
      } else if (item.slug || item.id) {
        resolvedHref = buildPublicDetailHref(locale, 'news', item.slug || item.id);
      }

      cleaned.push({
        key: `${item.id ?? item.slug ?? idx}-${idx}`,
        title,
        resolvedHref,
      });
    }

    if (cleaned.length === 0) {
      return { trackItems: [] as ResolvedTickerItem[], durationSec: 28 };
    }

    // Repeat items inside one half-track until >= 180 chars so the 0% -> -50%
    // CSS marquee stays seamless across ultra-wide desktop screens without gaps.
    const singleTrack: ResolvedTickerItem[] = [...cleaned];
    let chars = singleTrack.reduce((sum, entry) => sum + entry.title.length + 6, 0);
    let repeats = 0;
    while (chars < 180 && repeats < 6) {
      singleTrack.push(...cleaned);
      chars = singleTrack.reduce((sum, entry) => sum + entry.title.length + 6, 0);
      repeats += 1;
    }

    const duration = Math.max(22, Math.min(60, Math.round(chars * 0.16)));
    return { trackItems: singleTrack, durationSec: duration };
  }, [items, locale]);

  if (trackItems.length === 0) return null;

  const newsListHref = buildLocalizedStaticHref(locale, '/news', '/en/news');

  return (
    <div className="absolute bottom-2 left-0 right-0 z-30 hidden md:block">
      <div className="max-w-7xl mx-auto px-6 h-12 flex items-center gap-4 relative overflow-hidden">
        <Link
          href={newsListHref}
          onClick={editMode ? (e) => e.preventDefault() : undefined}
          className="flex bg-orange-600 hover:bg-orange-500 transition-colors text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest shrink-0 gap-2 items-center z-10 shadow-xs cursor-pointer"
        >
          <div className="relative flex items-center justify-center shrink-0">
            <Bell size={13} className="animate-[bounce_1.2s_infinite] text-white shrink-0" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-yellow-400"></span>
            </span>
          </div>
          <span>HOT NEWS</span>
        </Link>
        <div className="flex-1 overflow-hidden relative h-full flex items-center [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]">
          <div
            className="animate-marquee flex items-center will-change-transform hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]"
            style={{
              animationDuration: `${durationSec}s`,
              animationPlayState: editMode ? 'paused' : undefined,
            }}
          >
            {[0, 1].map((copyIdx) => (
              <div
                key={copyIdx}
                aria-hidden={copyIdx === 1 || undefined}
                className="flex shrink-0 items-center whitespace-nowrap text-sm text-white font-semibold [text-shadow:0_1px_4px_rgba(0,0,0,0.75)]"
              >
                {trackItems.map((entry, itemIdx) => (
                  <span key={`${copyIdx}-${entry.key}-${itemIdx}`} className="inline-flex items-center">
                    {entry.resolvedHref ? (
                      <Link
                        href={entry.resolvedHref}
                        tabIndex={copyIdx === 1 ? -1 : undefined}
                        onClick={editMode ? (e) => e.preventDefault() : undefined}
                        className="cursor-pointer transition-colors hover:text-orange-400 focus-visible:outline-none focus-visible:text-orange-400"
                      >
                        {entry.title}
                      </Link>
                    ) : (
                      <span>{entry.title}</span>
                    )}
                    <span className="mx-5 text-orange-400" aria-hidden="true">
                      •
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
