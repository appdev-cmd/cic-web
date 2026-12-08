'use client';

/* eslint-disable @next/next/no-img-element -- Dynamic 16–28px option thumbnails preserve the existing picker layout and URL behavior. */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X, Check, ChevronDown, Plus } from 'lucide-react';

export interface SelectOption {
  id: string;
  name?: string;
  label?: string;
  code?: string;
  category?: string;
  subLabel?: string;
  image?: string;
}

interface SearchableSelectProps {
  id?: string;
  label?: string;
  options: SelectOption[];
  selectedId: string;
  onChange: (selectedId: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  allowCreate?: boolean;
  createLabel?: (value: string) => string;
  createHelperText?: string;
  clearable?: boolean;
  size?: 'sm' | 'md';
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  label,
  options,
  selectedId,
  onChange,
  placeholder = 'Chọn một mục...',
  searchPlaceholder = 'Gõ để tìm kiếm...',
  allowCreate = false,
  createLabel,
  createHelperText,
  clearable = false,
  size = 'sm',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    return (options || []).filter((opt) => {
      if (!opt || opt.id == null) return false;
      const strId = String(opt.id);
      if (seen.has(strId)) return false;
      seen.add(strId);
      return true;
    });
  }, [options]);

  const getOptionLabel = (opt: SelectOption) => opt.name || opt.label || '';

  const filteredOptions = uniqueOptions.filter((opt) => {
    const labelText = getOptionLabel(opt).toLowerCase();
    const query = searchQuery.toLowerCase();
    return (
      labelText.includes(query) ||
      (opt.code && opt.code.toLowerCase().includes(query)) ||
      (opt.subLabel && opt.subLabel.toLowerCase().includes(query)) ||
      (opt.category && opt.category.toLowerCase().includes(query))
    );
  });

  const displayOptions = [...filteredOptions].sort((a, b) => {
    const aSelected = a.id === selectedId;
    const bSelected = b.id === selectedId;
    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;
    return 0;
  });

  const trimmedQuery = searchQuery.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return false;
    const target = trimmedQuery.toLowerCase();
    return uniqueOptions.some((opt) => {
      const lbl = getOptionLabel(opt).trim().toLowerCase();
      return lbl === target || String(opt.id).trim().toLowerCase() === target;
    });
  }, [trimmedQuery, uniqueOptions]);

  const canCreate = Boolean(allowCreate && trimmedQuery && !hasExactMatch);
  const selectedOption = uniqueOptions.find(
    (opt) =>
      opt.id === selectedId ||
      getOptionLabel(opt).trim().toLowerCase() === selectedId.trim().toLowerCase()
  );
  const selectedLabel = selectedOption
    ? getOptionLabel(selectedOption)
    : allowCreate && selectedId.trim()
      ? selectedId.trim()
      : '';
  const isCustomValue = Boolean(allowCreate && selectedId.trim() && !selectedOption);

  return (
    <div className="space-y-1.5 relative" ref={dropdownRef}>
      {label && (
        <label htmlFor={id} className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {label}
        </label>
      )}

      <div className="relative">
        <button
          id={id}
          type="button"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 cursor-pointer hover:border-orange-500 transition-colors text-left ${
            size === 'md' ? 'px-3 py-2.5 text-sm' : 'px-3.5 py-2.5 text-xs font-semibold'
          } ${clearable && selectedLabel ? 'pr-14' : ''}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={`truncate ${
                selectedLabel
                  ? `text-slate-800 dark:text-slate-200 ${size === 'md' ? 'font-medium' : 'font-bold'}`
                  : 'text-slate-400'
              }`}
            >
              {selectedLabel || placeholder}
            </span>
            {isCustomValue && (
              <span className="shrink-0 rounded-md border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-300">
                Mới
              </span>
            )}
          </span>
          {!(clearable && selectedLabel) && (
            <ChevronDown
              className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          )}
        </button>

        {clearable && selectedLabel && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setSearchQuery('');
              }}
              aria-label="Xóa lựa chọn"
              title="Xóa lựa chọn"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <ChevronDown
              className={`w-4 h-4 pointer-events-none text-slate-400 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in duration-150">
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsOpen(false);
                  return;
                }
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (canCreate) {
                    onChange(trimmedQuery);
                    setIsOpen(false);
                    setSearchQuery('');
                  } else if (displayOptions.length === 1) {
                    onChange(displayOptions[0].id);
                    setIsOpen(false);
                    setSearchQuery('');
                  }
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none placeholder-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div role="listbox" className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {displayOptions.length === 0 && !canCreate ? (
              <div className="p-3 text-center text-xs text-slate-400">
                Không tìm thấy kết quả phù hợp
              </div>
            ) : (
              displayOptions.map((opt, idx) => {
                const isSelected =
                  opt.id === selectedId ||
                  getOptionLabel(opt).trim().toLowerCase() === selectedId.trim().toLowerCase();
                const isLastSelected =
                  isSelected &&
                  displayOptions[idx + 1] &&
                  displayOptions[idx + 1].id !== selectedId;
                const optLabel = getOptionLabel(opt);
                return (
                  <React.Fragment key={`${opt.id}-${idx}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.id);
                        setIsOpen(false);
                        setSearchQuery('');
                      }}
                      className={`w-full p-2 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-colors text-left ${
                        isSelected
                          ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-bold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {opt.image && (
                          <img src={opt.image} alt="" className="w-6 h-6 rounded object-cover shrink-0" />
                        )}
                        <span className="truncate">{optLabel}</span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                    </button>
                    {isLastSelected && (
                      <div className="my-1 border-b border-slate-100 dark:border-slate-800" />
                    )}
                  </React.Fragment>
                );
              })
            )}

            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  onChange(trimmedQuery);
                  setIsOpen(false);
                  setSearchQuery('');
                }}
                className="w-full p-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors text-left border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-950/60"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {createLabel ? createLabel(trimmedQuery) : `Tạo mới "${trimmedQuery}"`}
                </span>
              </button>
            )}
          </div>

          {allowCreate && !trimmedQuery && createHelperText && (
            <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              {createHelperText}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface SearchableMultiSelectProps {
  label?: string;
  options: SelectOption[];
  selectedIds: string[];
  onChange: (selectedIds: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
}

export const SearchableMultiSelect: React.FC<SearchableMultiSelectProps> = ({
  label,
  options,
  selectedIds,
  onChange,
  placeholder = 'Tìm kiếm và chọn...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    return (options || []).filter((opt) => {
      if (!opt || opt.id == null) return false;
      const strId = String(opt.id);
      if (seen.has(strId)) return false;
      seen.add(strId);
      return true;
    });
  }, [options]);

  const getOptionLabel = (opt: SelectOption) => opt.name || opt.label || '';

  const filteredOptions = uniqueOptions.filter((opt) => {
    const labelText = getOptionLabel(opt).toLowerCase();
    const query = searchQuery.toLowerCase();
    return (
      labelText.includes(query) ||
      (opt.code && opt.code.toLowerCase().includes(query)) ||
      (opt.subLabel && opt.subLabel.toLowerCase().includes(query)) ||
      (opt.category && opt.category.toLowerCase().includes(query))
    );
  });

  const displayOptions = [...filteredOptions].sort((a, b) => {
    const aSelected = selectedIds.includes(a.id);
    const bSelected = selectedIds.includes(b.id);
    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;
    return 0;
  });

  const toggleOption = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const removeOption = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedIds.filter((item) => item !== id));
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <div className="space-y-1.5" ref={dropdownRef}>
      {label && (
        <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
          <span>{label}</span>
          <span className="text-[11px] font-normal text-slate-400 font-mono">
            Đã chọn: {selectedIds.length}
          </span>
        </label>
      )}

      {/* Main Trigger Box */}
      <div className="relative">
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="min-h-[42px] p-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-wrap items-center gap-1.5 cursor-pointer hover:border-orange-500 transition-colors"
        >
          {selectedIds.length === 0 ? (
            <span className="text-xs text-slate-400 px-2">{placeholder}</span>
          ) : (
            selectedIds.map((id, sIdx) => {
              const item = uniqueOptions.find((opt) => opt.id === id);
              if (!item) return null;
              return (
                <span
                  key={`${id}-${sIdx}`}
                  className="px-2.5 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  {item.image && (
                    <img src={item.image} alt="" className="w-4 h-4 rounded object-cover" />
                  )}
                  <span className="truncate max-w-[150px]">{getOptionLabel(item)}</span>
                  <button
                    type="button"
                    onClick={(e) => removeOption(id, e)}
                    className="hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              );
            })
          )}

          <div className="ml-auto flex items-center gap-1 text-slate-400">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="p-1 hover:text-red-500 transition-colors text-xs font-bold"
                title="Bỏ chọn tất cả"
              >
                Bỏ chọn
              </button>
            )}
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </div>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in duration-150">
            {/* Search Input Box */}
            <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Gõ để tìm kiếm..."
                className="w-full bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 focus:outline-none placeholder-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Options List */}
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {displayOptions.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  Không tìm thấy kết quả nào phù hợp
                </div>
              ) : (
                displayOptions.map((opt, idx) => {
                  const isSelected = selectedIds.includes(opt.id);
                  const isLastSelected =
                    isSelected &&
                    displayOptions[idx + 1] &&
                    !selectedIds.includes(displayOptions[idx + 1].id);
                  return (
                    <React.Fragment key={`${opt.id}-${idx}`}>
                      <div
                        onClick={() => toggleOption(opt.id)}
                        className={`p-2 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 font-semibold'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate pr-2">
                          {opt.image && (
                            <img
                              src={opt.image}
                              alt=""
                              className="w-7 h-7 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          )}
                          <div className="truncate">
                            <p className="truncate font-medium">{getOptionLabel(opt)}</p>
                            {(opt.code || opt.category || opt.subLabel) && (
                              <p className="text-[10px] text-slate-400 truncate">
                                {opt.code ? `Mã: ${opt.code}` : ''} {opt.subLabel ? opt.subLabel : ''} {opt.category ? `• ${opt.category}` : ''}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-orange-600 border-orange-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                      {isLastSelected && (
                        <div className="my-1.5 border-b border-slate-100 dark:border-slate-800" />
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
