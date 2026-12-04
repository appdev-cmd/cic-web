import React from 'react';
import {
  ArrowUpDown,
  Check,
  Image as ImageIcon,
  Loader2,
  Scissors,
  Search,
  Upload,
} from 'lucide-react';
import type { MediaAsset } from '@/features/media/types';
import { formatMediaFileSize, type MediaSortBy } from './mediaPickerUtils';

interface MediaPickerAssetGridProps {
  assets: MediaAsset[];
  selectedId: string;
  query: string;
  sortBy: MediaSortBy;
  isLoading: boolean;
  isUploading: boolean;
  uploadError: string;
  activeFolderName: string | null;
  uploadFolderName?: string | null;
  onQueryChange: (value: string) => void;
  onSortChange: (value: MediaSortBy) => void;
  onUploadFile: (file: File) => void;
  onSelectAsset: (assetId: string) => void;
  onConfirmAsset: (asset: MediaAsset) => void;
}

export const MediaPickerAssetGrid: React.FC<MediaPickerAssetGridProps> = ({
  assets,
  selectedId,
  query,
  sortBy,
  isLoading,
  isUploading,
  uploadError,
  activeFolderName,
  uploadFolderName,
  onQueryChange,
  onSortChange,
  onUploadFile,
  onSelectAsset,
  onConfirmAsset,
}) => {
  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onUploadFile(file);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="border-b border-slate-200 p-3.5 dark:border-slate-800">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <label
            className={`flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-orange-500 ${
              isUploading
                ? 'bg-orange-500/80 cursor-not-allowed pointer-events-none'
                : 'bg-orange-600 hover:bg-orange-700'
            }`}
            title={
              (uploadFolderName ?? activeFolderName)
                ? `Tải ảnh trực tiếp vào thư mục "${uploadFolderName ?? activeFolderName}"`
                : 'Tải ảnh từ máy'
            }
          >
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span className="truncate max-w-[170px]">
              {isUploading
                ? 'Đang tải lên...'
                : (uploadFolderName ?? activeFolderName)
                ? `Tải vào "${uploadFolderName ?? activeFolderName}"`
                : 'Tải ảnh từ máy'}
            </span>
            <input
              type="file"
              accept="image/*,.ico"
              disabled={isUploading}
              onChange={handleFileInput}
              className="sr-only"
            />
          </label>

          <div className="relative flex flex-1 items-center">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Tìm tên ảnh, tên file hoặc Alt text..."
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="relative flex shrink-0 items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as MediaSortBy)}
              aria-label="Sắp xếp ảnh"
              className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-7 text-xs font-semibold text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="newest">Mới nhất</option>
              <option value="name">Tên A → Z</option>
              <option value="size">Dung lượng lớn</option>
            </select>
          </div>
        </div>

        {uploadError && (
          <p className="mt-2 text-xs font-semibold text-red-600" role="alert">
            {uploadError}
          </p>
        )}
      </div>

      {/* Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isLoading ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center py-16 text-slate-500 dark:text-slate-400">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-orange-600" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Đang tải thư viện ảnh...
            </p>
            <p className="mt-1 text-xs text-slate-400">Vui lòng chờ trong giây lát</p>
          </div>
        ) : assets.length === 0 ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
            <ImageIcon className="mb-2 h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {activeFolderName
                ? `Thư mục "${activeFolderName}" chưa có ảnh nào.`
                : 'Không tìm thấy ảnh phù hợp.'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              Bạn có thể tải ảnh mới trực tiếp vào thư mục này, đổi thư mục bên trái hoặc chuyển sang tab Dán link.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
            {assets.map((asset) => {
              const selected = selectedId === asset.id;
              const variantCount = asset.variants?.length ?? 0;

              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => onSelectAsset(asset.id)}
                  onDoubleClick={() => onConfirmAsset(asset)}
                  className={`group flex w-full cursor-pointer flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-all dark:bg-slate-900 ${
                    selected
                      ? 'border-orange-500 ring-2 ring-orange-100 dark:ring-orange-950/50'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <span className="relative block aspect-4/3 w-full shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={asset.thumbnail_url ?? asset.url}
                      alt={asset.alt_text || asset.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {selected && (
                      <span className="absolute right-2 top-2 rounded-full bg-orange-600 p-1 text-white shadow-sm">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {variantCount > 0 && (
                      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100">
                        <Scissors className="h-2.5 w-2.5" />
                        {variantCount}
                      </span>
                    )}
                  </span>
                  <span className="flex w-full shrink-0 flex-col p-2.5">
                    <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {asset.title}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        {asset.width && asset.height ? `${asset.width}×${asset.height}` : asset.filename}
                      </span>
                      <span className="shrink-0 font-mono">{formatMediaFileSize(asset.file_size_kb)}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
