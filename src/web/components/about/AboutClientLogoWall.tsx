'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type { AboutClientLogoItem } from '@/shared/page-content/aboutClientsDefaults';

const INITIAL_VISIBLE_COUNT = 36;

export interface AboutClientLogoWallProps {
  logos: readonly AboutClientLogoItem[];
  isEn: boolean;
  motionEnabled: boolean;
  editMode?: boolean;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export const AboutClientLogoWall: React.FC<AboutClientLogoWallProps> = ({
  logos,
  isEn,
  motionEnabled,
  editMode = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = normalizeSearch(searchQuery);

  const filteredLogos = useMemo(() => {
    if (!normalizedQuery) return logos;
    return logos.filter((item) => normalizeSearch(item.name).includes(normalizedQuery));
  }, [logos, normalizedQuery]);

  const visibleLogos = isExpanded || normalizedQuery
    ? filteredLogos
    : filteredLogos.slice(0, INITIAL_VISIBLE_COUNT);

  const canExpand = logos.length > INITIAL_VISIBLE_COUNT;
  const hiddenCount = Math.max(0, logos.length - INITIAL_VISIBLE_COUNT);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] sm:p-5 lg:p-6">
      {isExpanded && (
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs font-semibold text-slate-600">
            {isEn ? (
              <>
                Showing <span className="font-bold text-slate-900">{filteredLogos.length}</span> /{' '}
                {logos.length} featured clients
              </>
            ) : (
              <>
                Đang hiển thị{' '}
                <span className="font-bold text-slate-900">{filteredLogos.length}</span> /{' '}
                {logos.length} khách hàng tiêu biểu
              </>
            )}
          </div>
          <div className="relative w-full sm:max-w-[260px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search client name...' : 'Tìm tên khách hàng...'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-8 text-xs text-slate-800 placeholder-slate-400 transition-colors focus:border-orange-500 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isEn ? 'Clear search' : 'Xóa tìm kiếm'}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {visibleLogos.length > 0 ? (
        <div
          data-page-collection="clients"
          className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6"
        >
          {visibleLogos.map((item, index) => (
            <div
              key={item.id || `client-${index}`}
              title={item.name}
              data-client-logo-card
              data-page-builder-media-path={
                editMode ? JSON.stringify(['clientLogos', index, 'logo']) : undefined
              }
              className={`group flex h-16 items-center justify-center rounded-xl border border-slate-100 bg-white p-2.5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] sm:h-[72px] ${
                motionEnabled
                  ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md'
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
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center text-xs text-slate-500">
          {isEn
            ? `No client logos match "${searchQuery}".`
            : `Không tìm thấy khách hàng phù hợp với “${searchQuery}”.`}
        </div>
      )}

      {canExpand && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setIsExpanded((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-orange-200 bg-orange-50/70 px-5 py-2.5 text-xs font-bold text-orange-700 transition-colors hover:bg-orange-600 hover:text-white"
          >
            {isExpanded ? (
              <>
                <span>{isEn ? 'Show fewer' : 'Thu gọn danh sách'}</span>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>
                  {isEn
                    ? `Show all ${logos.length} featured clients (+${hiddenCount})`
                    : `Xem thêm +${hiddenCount} khách hàng tiêu biểu (${logos.length})`}
                </span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
