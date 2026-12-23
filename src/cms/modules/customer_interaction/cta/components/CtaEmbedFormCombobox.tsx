import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search } from 'lucide-react';
import { extractEmbedFormKeyFromInput } from '@/shared/embedFormContract';

export interface KnownEmbedFormOption {
  key: string;
  ctaCount: number;
  workspaces: ('vi' | 'en')[];
  sampleName: string;
  sampleCode: string;
  latestUpdatedAt: string;
}

interface CtaEmbedFormComboboxProps {
  value: string;
  onChange: (nextKey: string) => void;
}

export const CtaEmbedFormCombobox: React.FC<CtaEmbedFormComboboxProps> = ({
  value,
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [catalogState, setCatalogState] = useState<{
    status: 'loading' | 'ok' | 'error';
    items: KnownEmbedFormOption[];
  }>({ status: 'loading', items: [] });

  useEffect(() => {
    let active = true;
    fetch('/api/cms/cta/embed-catalog')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('catalog-error'))))
      .then((json: { catalog?: KnownEmbedFormOption[] }) => {
        if (!active) return;
        setCatalogState({
          status: 'ok',
          items: Array.isArray(json.catalog) ? json.catalog : [],
        });
      })
      .catch(() => {
        if (active) setCatalogState({ status: 'error', items: [] });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const query = value.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!query) return catalogState.items;
    return catalogState.items.filter(
      (item) =>
        item.key.includes(query) ||
        item.sampleName.toLowerCase().includes(query) ||
        item.sampleCode.toLowerCase().includes(query),
    );
  }, [catalogState.items, query]);

  const handleSelect = (key: string) => {
    onChange(key);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(extractEmbedFormKeyFromInput(e.target.value));
            setOpen(true);
          }}
          placeholder="Chọn mã đã dùng hoặc dán thẻ div embed / link chat.cic.com.vn"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Mở danh sách mã form đã dùng"
          className="absolute right-2 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Mã form đã dùng trong CMS
          </div>

          {catalogState.status === 'loading' && (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
              <span>Đang tải danh sách mã...</span>
            </div>
          )}

          {catalogState.status === 'error' && (
            <div className="px-3 py-2.5 text-xs text-red-600">
              Chưa tải được danh sách gợi ý. Bạn vẫn có thể dán trực tiếp mã form hoặc thẻ embed.
            </div>
          )}

          {catalogState.status === 'ok' && filteredItems.length === 0 && (
            <div className="px-3 py-2.5 text-xs text-slate-500">
              {catalogState.items.length === 0
                ? 'Chưa có mã form nhúng nào được lưu. Dán mã hoặc thẻ div embed để tạo mới.'
                : 'Không khớp mã đã lưu — giữ nguyên giá trị đang nhập để dùng mã mới.'}
            </div>
          )}

          {catalogState.status === 'ok' &&
            filteredItems.map((item) => {
              const isSelected = value.trim().toLowerCase() === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(item.key)}
                  className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50 text-orange-900'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="truncate font-mono text-xs font-semibold text-orange-700">
                      {item.key}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {item.sampleName}
                      {item.sampleCode ? ` · ${item.sampleCode}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {item.workspaces.map((ws) => (
                      <span
                        key={ws}
                        className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-700"
                      >
                        {ws}
                      </span>
                    ))}
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {item.ctaCount} CTA
                    </span>
                  </div>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
};
