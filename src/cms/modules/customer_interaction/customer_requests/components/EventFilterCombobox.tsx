'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Search, X } from 'lucide-react';

export interface EventFilterComboboxOption {
  id: string;
  name: string;
  count?: number;
}

export interface EventFilterComboboxProps {
  workspaceLocale?: 'vi' | 'en';
  value?: string;
  highlighted?: boolean;
  options: EventFilterComboboxOption[];
  onChange: (eventId: string | undefined) => void;
}

export const EventFilterCombobox: React.FC<EventFilterComboboxProps> = ({
  workspaceLocale = 'vi',
  value,
  highlighted = false,
  options,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isEn = workspaceLocale === 'en';
  const allLabel = isEn ? 'All Events' : 'Tất cả Sự kiện';

  const selectedOption = useMemo(
    () => (value ? options.find((opt) => opt.id === value) : undefined),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.name.toLowerCase().includes(q));
  }, [options, search]);

  useEffect(() => {
    if (!isOpen) {
      setSearch('');
      return;
    }

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (eventId: string | undefined) => {
    onChange(eventId);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={isEn ? 'Filter by event' : 'Lọc theo sự kiện'}
          onClick={() => setIsOpen((prev) => !prev)}
          title={selectedOption ? selectedOption.name : allLabel}
          className={`flex w-full items-center justify-between gap-1.5 rounded-xl border py-1.5 pl-2.5 text-left text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:border-orange-500 ${
            selectedOption ? 'pr-12' : 'pr-7'
          } ${
            highlighted
              ? 'border-orange-300 bg-orange-50/40 text-slate-800 dark:border-orange-700/60 dark:bg-orange-950/20 dark:text-slate-100'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <span className="truncate">
            {selectedOption ? selectedOption.name : allLabel}
          </span>
        </button>

        {selectedOption && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSelect(undefined);
            }}
            aria-label={isEn ? 'Clear event filter' : 'Bỏ lọc sự kiện'}
            title={isEn ? 'Clear event filter' : 'Bỏ lọc sự kiện'}
            className="absolute right-6 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-orange-100 hover:text-orange-700 dark:hover:bg-orange-950/50 dark:hover:text-orange-300 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        )}

        <ChevronDown
          className={`pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-orange-600' : ''
          }`}
        />
      </div>

      {isOpen && (
        <div
          role="listbox"
          aria-label={isEn ? 'Event options' : 'Danh sách sự kiện'}
          className="absolute left-0 top-full z-40 mt-1.5 w-[340px] sm:w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {/* Search input inside popover */}
          <div className="border-b border-slate-100 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? 'Search events...' : 'Tìm nhanh sự kiện...'}
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={isEn ? 'Clear search' : 'Xóa từ khóa'}
                  className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable event list */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100/80 p-1 dark:divide-slate-800/80">
            {!search.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect(undefined)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  !value
                    ? 'bg-orange-50 font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                  <span>{allLabel}</span>
                </span>
                {!value && <Check className="h-3.5 w-3.5 shrink-0 text-orange-600" />}
              </button>
            )}

            {filteredOptions.length > 0 ? (
              filteredOptions.map((ev) => {
                const isSelected = value === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(ev.id)}
                    title={ev.name}
                    className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50 font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="line-clamp-2 flex-1 leading-snug">{ev.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      {typeof ev.count === 'number' && ev.count > 0 && (
                        <span className="rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                          {ev.count}
                        </span>
                      )}
                      {isSelected && <Check className="h-3.5 w-3.5 text-orange-600" />}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-5 text-center text-xs text-slate-400">
                {isEn ? 'No matching events found.' : 'Không tìm thấy sự kiện phù hợp.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
